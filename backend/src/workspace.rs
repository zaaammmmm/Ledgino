use axum::extract::{Path, Query, State};
use axum::http::StatusCode;
use axum::Json;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sqlx::FromRow;
use std::collections::HashMap;
use uuid::Uuid;

use crate::auth::AuthSession;
use crate::error::{mask_phone, AppError};
use crate::AppState;

#[derive(Serialize)]
pub struct KitchenStockDto {
    pub id: Uuid,
    pub sku_code: String,
    pub menu_name: String,
    pub category: String,
    pub po_slot: String,
    pub unit_price_idr: i64,
    pub quota_total: i32,
    pub quota_allocated: i32,
    pub quota_remaining: i32,
    pub updated_at: DateTime<Utc>,
}

#[derive(Deserialize)]
pub struct CreateStockRequest {
    pub sku_code: String,
    pub menu_name: String,
    pub category: Option<String>,
    pub po_slot: String,
    pub unit_price_idr: i64,
    pub quota_total: i32,
}

#[derive(FromRow)]
struct StockRow {
    id: Uuid,
    sku_code: String,
    menu_name: String,
    category: String,
    po_slot: String,
    unit_price_idr: i64,
    quota_total: i32,
    quota_allocated: i32,
    updated_at: DateTime<Utc>,
}

#[derive(Serialize, FromRow)]
pub struct BankMutationDto {
    pub id: Uuid,
    pub reference_code: String,
    pub sender_bank_name: String,
    pub sender_account_masked: String,
    pub amount_idr: i64,
    pub mutation_time: DateTime<Utc>,
    pub raw_description: String,
    pub claimed_by_chat_id: Option<Uuid>,
}

#[derive(FromRow)]
struct ChatSummaryRow {
    id: Uuid,
    source_channel: String,
    external_message_id: String,
    sender_phone: String,
    sender_display_name: String,
    message_text: String,
    has_receipt_image: bool,
    receipt_sha256: Option<String>,
    extracted_receipt_cache: Option<Value>,
    processing_status: String,
    received_at: DateTime<Utc>,
}

#[derive(Serialize)]
pub struct IncomingChatSummaryDto {
    pub id: Uuid,
    pub source_channel: String,
    pub external_message_id: String,
    pub sender_phone_masked: String,
    pub sender_display_name: String,
    pub message_text: String,
    pub has_receipt_image: bool,
    pub receipt_sha256: Option<String>,
    pub extracted_receipt_cache: Option<Value>,
    pub processing_status: String,
    pub received_at: DateTime<Utc>,
}

#[derive(FromRow)]
struct AgentRunRow {
    id: Uuid,
    goal_prompt: String,
    scenario_tag: Option<String>,
    run_status: String,
    steps_taken: i32,
    tool_calls_count: i32,
    prompt_tokens: i32,
    completion_tokens: i32,
    replan_triggered: bool,
    trace_events: Value,
    started_at: DateTime<Utc>,
    finished_at: Option<DateTime<Utc>>,
}

#[derive(Serialize)]
pub struct AgentRunSummaryDto {
    pub id: Uuid,
    pub goal_prompt: String,
    pub scenario_tag: Option<String>,
    pub run_status: String,
    pub steps_taken: i32,
    pub tool_calls_count: i32,
    pub prompt_tokens: i32,
    pub completion_tokens: i32,
    pub total_tokens: i32,
    pub replan_triggered: bool,
    pub trace_events: Value,
    pub started_at: DateTime<Utc>,
    pub finished_at: Option<DateTime<Utc>>,
}

#[derive(Serialize, FromRow)]
pub struct PendingApprovalDto {
    pub id: Uuid,
    pub agent_run_id: Uuid,
    pub chat_id: Uuid,
    pub matched_mutation_id: Option<Uuid>,
    pub target_stock_id: Option<Uuid>,
    pub risk_level: String,
    pub tool_name: String,
    pub agent_proposed_payload: Value,
    pub agent_reasoning: String,
    pub approval_status: String,
    pub created_at: DateTime<Utc>,
    pub decided_at: Option<DateTime<Utc>>,
}

#[derive(Serialize, FromRow)]
pub struct ExecutedOrderAuditDto {
    pub id: Uuid,
    pub approval_id: Uuid,
    pub agent_run_id: Uuid,
    pub chat_id: Uuid,
    pub decision_type: String,
    pub agent_original_payload: Value,
    pub human_final_payload: Value,
    pub human_edit_diff: Value,
    pub outbound_channel: String,
    pub outbound_delivery_status: String,
    pub outbound_payload_log: Value,
    pub iasc_pdf_ready: bool,
    pub executed_at: DateTime<Utc>,
}

#[derive(Serialize)]
pub struct KitchenTicketOrderDto {
    pub chat_id: Uuid,
    pub sender_display_name: String,
    pub sender_phone_masked: String,
    pub allocated_qty: i32,
    pub kitchen_note: String,
    pub executed_at: DateTime<Utc>,
}

#[derive(Serialize)]
pub struct KitchenTicketDto {
    pub stock_id: Uuid,
    pub sku_code: String,
    pub menu_name: String,
    pub po_slot: String,
    pub confirmed_qty: i32,
    pub quota_total: i32,
    pub orders: Vec<KitchenTicketOrderDto>,
}

#[derive(Serialize)]
pub struct WorkspaceStateResponse {
    pub is_demo: bool,
    pub auto_run_enabled: bool,
    pub active_scenario: Option<String>,
    pub latest_run: Option<AgentRunSummaryDto>,
    pub chats: Vec<IncomingChatSummaryDto>,
    pub mutations: Vec<BankMutationDto>,
    pub stocks: Vec<KitchenStockDto>,
    pub pending_approvals: Vec<PendingApprovalDto>,
    pub kitchen_tickets: Vec<KitchenTicketDto>,
    pub audit_logs: Vec<ExecutedOrderAuditDto>,
}

#[derive(Deserialize)]
pub struct UpdateAutoRunRequest {
    pub enabled: bool,
}

#[derive(Serialize)]
pub struct AutoRunResponse {
    pub auto_run_enabled: bool,
}

#[derive(Serialize)]
pub struct ChatReceiptResponse {
    pub chat_id: Uuid,
    pub receipt_image_data: String,
    pub receipt_sha256: Option<String>,
    pub extracted_receipt_cache: Option<Value>,
}

#[derive(FromRow)]
struct ChatReceiptRow {
    id: Uuid,
    receipt_image_data: Option<String>,
    receipt_sha256: Option<String>,
    extracted_receipt_cache: Option<Value>,
}

#[derive(Deserialize, Default)]
pub struct WorkspaceStateQuery {
    pub include: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
struct WorkspaceIncludes {
    chats: bool,
    mutations: bool,
    stocks: bool,
    run: bool,
    approvals: bool,
    tickets: bool,
    audits: bool,
}

impl WorkspaceIncludes {
    fn all() -> Self {
        Self {
            chats: true,
            mutations: true,
            stocks: true,
            run: true,
            approvals: true,
            tickets: true,
            audits: true,
        }
    }

    fn parse(raw: Option<&str>) -> Self {
        let Some(raw) = raw.map(str::trim).filter(|s| !s.is_empty()) else {
            return Self::all();
        };
        let mut inc = Self {
            chats: false,
            mutations: false,
            stocks: false,
            run: false,
            approvals: false,
            tickets: false,
            audits: false,
        };
        let mut matched_any = false;
        for part in raw.split(',').map(|s| s.trim().to_ascii_lowercase()) {
            match part.as_str() {
                "chats" => {
                    inc.chats = true;
                    matched_any = true;
                }
                "mutations" => {
                    inc.mutations = true;
                    matched_any = true;
                }
                "stocks" => {
                    inc.stocks = true;
                    matched_any = true;
                }
                "run" | "latest_run" => {
                    inc.run = true;
                    matched_any = true;
                }
                "approvals" | "pending_approvals" => {
                    inc.approvals = true;
                    matched_any = true;
                }
                "tickets" | "kitchen_tickets" => {
                    inc.tickets = true;
                    matched_any = true;
                }
                "audits" | "audit_logs" => {
                    inc.audits = true;
                    matched_any = true;
                }
                _ => {}
            }
        }
        if matched_any {
            inc
        } else {
            Self::all()
        }
    }
}

const WORKSPACE_LIST_LIMIT: i64 = 200;

pub async fn get_state(
    session: AuthSession,
    State(state): State<AppState>,
    Query(query): Query<WorkspaceStateQuery>,
) -> Result<Json<WorkspaceStateResponse>, AppError> {
    let owner_email = session.owner_email();
    let is_demo = session.is_demo(&state.config);
    let inc = WorkspaceIncludes::parse(query.include.as_deref());

    let need_chats = inc.chats || inc.tickets;
    let need_stocks = inc.stocks || inc.tickets;
    let need_approvals = inc.approvals || inc.tickets;
    let need_audits = inc.audits || inc.tickets;

    // Run only the requested independent workspace queries concurrently with bounded LIMITs.
    // Explicitly exclude receipt_image_data (base64) to keep workspace payload lightweight.
    let chats_fut = async {
        if !need_chats {
            return Ok(Vec::new());
        }
        sqlx::query_as::<_, ChatSummaryRow>(
            "SELECT id, source_channel, external_message_id, sender_phone, sender_display_name,
                    message_text, (receipt_image_data IS NOT NULL) AS has_receipt_image,
                    receipt_sha256, extracted_receipt_cache, processing_status, received_at
             FROM incoming_chats
             WHERE owner_email = $1
             ORDER BY received_at DESC
             LIMIT $2",
        )
        .persistent(false)
        .bind(&owner_email)
        .bind(WORKSPACE_LIST_LIMIT)
        .fetch_all(&state.db)
        .await
        .map_err(|err| {
            tracing::error!(error = %err, "failed to query incoming_chats");
            AppError::internal("gagal mengambil daftar incoming_chats")
        })
    };

    let mutations_fut = async {
        if !inc.mutations {
            return Ok(Vec::new());
        }
        sqlx::query_as::<_, BankMutationDto>(
            "SELECT id, reference_code, sender_bank_name, sender_account_masked,
                    amount_idr, mutation_time, raw_description, claimed_by_chat_id
             FROM bank_mutations
             WHERE owner_email = $1
             ORDER BY mutation_time DESC
             LIMIT $2",
        )
        .persistent(false)
        .bind(&owner_email)
        .bind(WORKSPACE_LIST_LIMIT)
        .fetch_all(&state.db)
        .await
        .map_err(|err| {
            tracing::error!(error = %err, "failed to query bank_mutations");
            AppError::internal("gagal mengambil daftar bank_mutations")
        })
    };

    let stocks_fut = async {
        if !need_stocks {
            return Ok(Vec::new());
        }
        sqlx::query_as::<_, StockRow>(
            "SELECT id, sku_code, menu_name, category, po_slot, unit_price_idr, quota_total, quota_allocated, updated_at
             FROM kitchen_stocks
             WHERE owner_email = $1
             ORDER BY po_slot ASC, sku_code ASC",
        )
        .persistent(false)
        .bind(&owner_email)
        .fetch_all(&state.db)
        .await
        .map_err(|err| {
            tracing::error!(error = %err, "failed to query kitchen_stocks");
            AppError::internal("gagal mengambil daftar kitchen_stocks")
        })
    };

    let latest_run_fut = async {
        if !inc.run {
            return Ok(None);
        }
        sqlx::query_as::<_, AgentRunRow>(
            "SELECT id, goal_prompt, scenario_tag, run_status, steps_taken, tool_calls_count,
                    prompt_tokens, completion_tokens, replan_triggered, trace_events, started_at, finished_at
             FROM agent_runs
             WHERE owner_email = $1
             ORDER BY started_at DESC
             LIMIT 1",
        )
        .persistent(false)
        .bind(&owner_email)
        .fetch_optional(&state.db)
        .await
        .map_err(|err| {
            tracing::error!(error = %err, "failed to query agent_runs");
            AppError::internal("gagal mengambil agent_runs terbaru")
        })
    };

    let approvals_fut = async {
        if !need_approvals {
            return Ok(Vec::new());
        }
        sqlx::query_as::<_, PendingApprovalDto>(
            "SELECT id, agent_run_id, chat_id, matched_mutation_id, target_stock_id,
                    risk_level, tool_name, agent_proposed_payload, agent_reasoning,
                    approval_status, created_at, decided_at
             FROM pending_approvals
             WHERE owner_email = $1
             ORDER BY created_at ASC",
        )
        .persistent(false)
        .bind(&owner_email)
        .fetch_all(&state.db)
        .await
        .map_err(|err| {
            tracing::error!(error = %err, "failed to query pending_approvals");
            AppError::internal("gagal mengambil pending_approvals")
        })
    };

    let audits_fut = async {
        if !need_audits {
            return Ok(Vec::new());
        }
        sqlx::query_as::<_, ExecutedOrderAuditDto>(
            "SELECT id, approval_id, agent_run_id, chat_id, decision_type,
                    agent_original_payload, human_final_payload, human_edit_diff,
                    outbound_channel, outbound_delivery_status, outbound_payload_log,
                    iasc_pdf_ready, executed_at
             FROM executed_orders_audit
             WHERE owner_email = $1
             ORDER BY executed_at DESC
             LIMIT $2",
        )
        .persistent(false)
        .bind(&owner_email)
        .bind(WORKSPACE_LIST_LIMIT)
        .fetch_all(&state.db)
        .await
        .map_err(|err| {
            tracing::error!(error = %err, "failed to query executed_orders_audit");
            AppError::internal("gagal mengambil executed_orders_audit")
        })
    };

    let auto_run_fut = async {
        let enabled: bool = sqlx::query_scalar(
            "SELECT auto_run_enabled FROM owner_accounts WHERE LOWER(email) = $1",
        )
        .persistent(false)
        .bind(&owner_email)
        .fetch_optional(&state.db)
        .await
        .ok()
        .flatten()
        .unwrap_or(false);
        Ok::<bool, AppError>(enabled)
    };

    let (
        mut chat_rows,
        mutations,
        stock_rows,
        latest_run_row,
        pending_approvals,
        audit_logs,
        auto_run_enabled,
    ) = tokio::try_join!(
        chats_fut,
        mutations_fut,
        stocks_fut,
        latest_run_fut,
        approvals_fut,
        audits_fut,
        auto_run_fut
    )?;

    // Preserve chronological ASC order expected by the inbox UI.
    chat_rows.reverse();

    let chats: Vec<IncomingChatSummaryDto> = chat_rows
        .into_iter()
        .map(|r| IncomingChatSummaryDto {
            id: r.id,
            source_channel: r.source_channel,
            external_message_id: r.external_message_id,
            sender_phone_masked: mask_phone(&r.sender_phone),
            sender_display_name: r.sender_display_name,
            message_text: r.message_text,
            has_receipt_image: r.has_receipt_image,
            receipt_sha256: r.receipt_sha256,
            extracted_receipt_cache: r.extracted_receipt_cache,
            processing_status: r.processing_status,
            received_at: r.received_at,
        })
        .collect();

    let stocks: Vec<KitchenStockDto> = stock_rows
        .into_iter()
        .map(|s| KitchenStockDto {
            id: s.id,
            sku_code: s.sku_code,
            menu_name: s.menu_name,
            category: s.category,
            po_slot: s.po_slot,
            unit_price_idr: s.unit_price_idr,
            quota_total: s.quota_total,
            quota_allocated: s.quota_allocated,
            quota_remaining: (s.quota_total - s.quota_allocated).max(0),
            updated_at: s.updated_at,
        })
        .collect();

    let latest_run = latest_run_row.map(|r| AgentRunSummaryDto {
        id: r.id,
        goal_prompt: r.goal_prompt,
        scenario_tag: r.scenario_tag,
        run_status: r.run_status,
        steps_taken: r.steps_taken,
        tool_calls_count: r.tool_calls_count,
        prompt_tokens: r.prompt_tokens,
        completion_tokens: r.completion_tokens,
        total_tokens: r.prompt_tokens + r.completion_tokens,
        replan_triggered: r.replan_triggered,
        trace_events: r.trace_events,
        started_at: r.started_at,
        finished_at: r.finished_at,
    });

    let kitchen_tickets = if inc.tickets {
        build_kitchen_tickets(&stocks, &chats, &pending_approvals, &audit_logs)
    } else {
        Vec::new()
    };
    let active_scenario = if is_demo {
        latest_run
            .as_ref()
            .and_then(|r| r.scenario_tag.clone())
            .or_else(|| infer_scenario(&chats))
    } else {
        None
    };

    Ok(Json(WorkspaceStateResponse {
        is_demo,
        auto_run_enabled,
        active_scenario,
        latest_run: if inc.run { latest_run } else { None },
        chats: if inc.chats { chats } else { Vec::new() },
        mutations: if inc.mutations { mutations } else { Vec::new() },
        stocks: if inc.stocks { stocks } else { Vec::new() },
        pending_approvals: if inc.approvals {
            pending_approvals
        } else {
            Vec::new()
        },
        kitchen_tickets,
        audit_logs: if inc.audits { audit_logs } else { Vec::new() },
    }))
}

/// PUT /api/workspace/auto-run
pub async fn update_auto_run(
    session: AuthSession,
    State(state): State<AppState>,
    Json(req): Json<UpdateAutoRunRequest>,
) -> Result<Json<AutoRunResponse>, AppError> {
    let owner_email = session.owner_email();
    let display = if session.is_demo(&state.config) {
        "Dapur Kebuli Ibu Sari"
    } else {
        owner_email.as_str()
    };

    let enabled: bool = sqlx::query_scalar(
        "INSERT INTO owner_accounts (email, full_name, password_hash, auto_run_enabled, updated_at)
         VALUES ($1, $2, 'demo-env-managed', $3, NOW())
         ON CONFLICT (email) DO UPDATE SET
            auto_run_enabled = EXCLUDED.auto_run_enabled,
            updated_at = NOW()
         RETURNING auto_run_enabled",
    )
    .persistent(false)
    .bind(&owner_email)
    .bind(display)
    .bind(req.enabled)
    .fetch_one(&state.db)
    .await
    .map_err(|err| {
        tracing::error!(error = %err, "failed to update auto_run_enabled");
        AppError::internal("gagal menyimpan pengaturan mode otomatis")
    })?;

    Ok(Json(AutoRunResponse {
        auto_run_enabled: enabled,
    }))
}

fn infer_scenario(chats: &[IncomingChatSummaryDto]) -> Option<String> {
    if chats.iter().any(|c| c.external_message_id == "wamid.demo.c1") {
        return Some("SCENARIO_C".to_string());
    }
    let first_id = chats.first()?.external_message_id.as_str();
    if first_id.starts_with("wamid.demo.a") || first_id.starts_with("sim.demo.a") {
        Some("SCENARIO_A".to_string())
    } else if first_id.starts_with("wamid.demo.b") || first_id.starts_with("sim.demo.b") {
        Some("SCENARIO_B".to_string())
    } else {
        None
    }
}

fn build_kitchen_tickets(
    stocks: &[KitchenStockDto],
    chats: &[IncomingChatSummaryDto],
    approvals: &[PendingApprovalDto],
    audits: &[ExecutedOrderAuditDto],
) -> Vec<KitchenTicketDto> {
    let chat_map: HashMap<Uuid, &IncomingChatSummaryDto> =
        chats.iter().map(|c| (c.id, c)).collect();
    let approval_map: HashMap<Uuid, &PendingApprovalDto> =
        approvals.iter().map(|a| (a.id, a)).collect();

    let mut orders_by_stock: HashMap<Uuid, Vec<KitchenTicketOrderDto>> = HashMap::new();

    for audit in audits {
        if audit.decision_type == "REJECTED_BY_HUMAN" {
            continue;
        }
        let Some(approval) = approval_map.get(&audit.approval_id) else {
            continue;
        };
        if approval.tool_name == "propose_fraud_hold_and_report" {
            continue;
        }
        let stock_id = audit
            .human_final_payload
            .get("target_stock_id")
            .and_then(|v| v.as_str())
            .and_then(|s| Uuid::parse_str(s).ok())
            .or(approval.target_stock_id);
        let Some(stock_id) = stock_id else {
            continue;
        };

        let qty = audit
            .human_final_payload
            .get("allocated_qty")
            .or_else(|| audit.human_final_payload.get("offered_qty"))
            .and_then(|v| v.as_i64())
            .unwrap_or(0) as i32;
        if qty <= 0 {
            continue;
        }

        let note = audit
            .human_final_payload
            .get("kitchen_note")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();

        let (sender_name, sender_phone_masked) = chat_map
            .get(&audit.chat_id)
            .map(|c| (c.sender_display_name.clone(), c.sender_phone_masked.clone()))
            .unwrap_or_else(|| ("Pelanggan [DATA SINTETIS DEMO]".to_string(), "****".to_string()));

        orders_by_stock
            .entry(stock_id)
            .or_default()
            .push(KitchenTicketOrderDto {
                chat_id: audit.chat_id,
                sender_display_name: sender_name,
                sender_phone_masked,
                allocated_qty: qty,
                kitchen_note: note,
                executed_at: audit.executed_at,
            });
    }

    stocks
        .iter()
        .map(|s| {
            let orders = orders_by_stock.remove(&s.id).unwrap_or_default();
            let confirmed_qty = orders.iter().map(|o| o.allocated_qty).sum();
            KitchenTicketDto {
                stock_id: s.id,
                sku_code: s.sku_code.clone(),
                menu_name: s.menu_name.clone(),
                po_slot: s.po_slot.clone(),
                confirmed_qty,
                quota_total: s.quota_total,
                orders,
            }
        })
        .collect()
}

/// POST /api/stocks
pub async fn create_stock(
    session: AuthSession,
    State(state): State<AppState>,
    Json(req): Json<CreateStockRequest>,
) -> Result<(StatusCode, Json<KitchenStockDto>), AppError> {
    let owner_email = session.owner_email();
    let sku_code = req.sku_code.trim();
    if sku_code.is_empty() || sku_code.len() > 40 {
        return Err(AppError::validation(
            "sku_code wajib diisi (maks 40 karakter).",
        ));
    }
    let menu_name = req.menu_name.trim();
    if menu_name.is_empty() || menu_name.len() > 120 {
        return Err(AppError::validation(
            "menu_name wajib diisi (maks 120 karakter).",
        ));
    }
    let po_slot = req.po_slot.trim();
    if po_slot.is_empty() || po_slot.len() > 60 {
        return Err(AppError::validation(
            "po_slot wajib diisi (maks 60 karakter).",
        ));
    }
    let category = req
        .category
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("Produk Utama");
    if category.len() > 80 {
        return Err(AppError::validation("category maksimal 80 karakter."));
    }
    if req.unit_price_idr <= 0 {
        return Err(AppError::validation("unit_price_idr wajib lebih dari 0."));
    }
    if req.quota_total <= 0 {
        return Err(AppError::validation("quota_total wajib lebih dari 0."));
    }

    let insert_res: Result<StockRow, sqlx::Error> = sqlx::query_as(
        "INSERT INTO kitchen_stocks (owner_email, sku_code, menu_name, category, po_slot, unit_price_idr, quota_total, quota_allocated)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 0)
         RETURNING id, sku_code, menu_name, category, po_slot, unit_price_idr, quota_total, quota_allocated, updated_at",
    )
    .persistent(false)
    .bind(&owner_email)
    .bind(sku_code)
    .bind(menu_name)
    .bind(category)
    .bind(po_slot)
    .bind(req.unit_price_idr)
    .bind(req.quota_total)
    .fetch_one(&state.db)
    .await;

    match insert_res {
        Ok(s) => Ok((
            StatusCode::CREATED,
            Json(KitchenStockDto {
                id: s.id,
                sku_code: s.sku_code,
                menu_name: s.menu_name,
                category: s.category,
                po_slot: s.po_slot,
                unit_price_idr: s.unit_price_idr,
                quota_total: s.quota_total,
                quota_allocated: s.quota_allocated,
                quota_remaining: (s.quota_total - s.quota_allocated).max(0),
                updated_at: s.updated_at,
            }),
        )),
        Err(sqlx::Error::Database(db_err)) if db_err.code().as_deref() == Some("23505") => {
            Err(AppError::conflict(
                "Stok dengan sku_code dan po_slot tersebut sudah terdaftar.",
            ))
        }
        Err(err) => {
            tracing::error!(error = %err, "failed to insert kitchen_stocks");
            Err(AppError::internal("gagal menambahkan stok baru"))
        }
    }
}

pub async fn get_chat_receipt(
    session: AuthSession,
    State(state): State<AppState>,
    Path(chat_id): Path<Uuid>,
) -> Result<Json<ChatReceiptResponse>, AppError> {
    let owner_email = session.owner_email();
    let row: Option<ChatReceiptRow> = sqlx::query_as(
        "SELECT id, receipt_image_data, receipt_sha256, extracted_receipt_cache
         FROM incoming_chats
         WHERE id = $1 AND owner_email = $2",
    )
    .persistent(false)
    .bind(chat_id)
    .bind(&owner_email)
    .fetch_optional(&state.db)
    .await
    .map_err(|err| {
        tracing::error!(error = %err, "failed to query chat receipt");
        AppError::internal("gagal mengambil gambar struk")
    })?;

    let row = row.ok_or_else(|| AppError::not_found("Pesan tidak ditemukan."))?;
    let receipt_image_data = row
        .receipt_image_data
        .ok_or_else(|| AppError::not_found("Pesan ini tidak memiliki lampiran gambar struk."))?;

    Ok(Json(ChatReceiptResponse {
        chat_id: row.id,
        receipt_image_data,
        receipt_sha256: row.receipt_sha256,
        extracted_receipt_cache: row.extracted_receipt_cache,
    }))
}

/// Public read-only showcase for `/preview` (QR Code Poster without login).
pub async fn preview_showcase() -> Json<Value> {
    Json(json!({
        "label": "[DATA SINTETIS DEMO]",
        "scenario_title": "Skenario A: PO Sabtu Pagi — Defisit Semu 25 vs 18 Box & Penyaringan Struk Tidak Cocok",
        "summary": "4 pesan masuk meminta total 25 box Nasi Kebuli Ayam saat sisa stok dapur hanya 18 box. Agen menunda pemangkasan kuota, memverifikasi mutasi bank seluruh struk, menahan 1 pesanan 8 box yang mutasinya nihil di gerbang risiko tinggi, dan mengalokasikan 17 box valid tanpa mengorbankan pelanggan asli.",
        "replan_highlight": "Permintaan awal 25 box melebihi stok 18 box. Agen menunda penawaran reschedule dan memverifikasi mutasi seluruh struk terlebih dahulu; setelah 8 box tidak cocok ditahan, total pesanan valid menjadi 17 box (sisa 1 box).",
        "metrics": {
            "steps_taken": 3,
            "max_steps": 6,
            "total_tokens": 2840,
            "quota_total": 18,
            "quota_allocated": 17,
            "held_orders": 1
        },
        "sample_trace": [
            {
                "seq": 1,
                "timestamp": "2027-01-03T08:15:01Z",
                "event_type": "TOOL_CALL",
                "step": 1,
                "tool_name": "get_pending_chats",
                "summary": "Membaca 4 pesan UNPROCESSED (total permintaan 25 box Nasi Kebuli Ayam SABTU_PAGI)."
            },
            {
                "seq": 2,
                "timestamp": "2027-01-03T08:15:02Z",
                "event_type": "REPLAN",
                "step": 2,
                "summary": "Deteksi defisit 7 box (25 vs 18). Menunda pemangkasan kuota untuk memverifikasi mutasi bank tiap struk terlebih dahulu."
            },
            {
                "seq": 3,
                "timestamp": "2027-01-03T08:15:05Z",
                "event_type": "PROPOSAL_QUEUED",
                "step": 3,
                "tool_name": "propose_fraud_hold_and_report",
                "summary": "1 pesanan 8 box (62812****0101, GPY-2027-FAKE01) masuk High-Risk Gate; 3 pesanan valid (17 box) masuk Medium-Risk Batch Gate."
            }
        ],
        "sample_fraud_comparison": {
            "sender_display_name": "Budi Santoso [SINTETIS]",
            "sender_phone_masked": "62812****0101",
            "claimed_amount_idr": 350000,
            "claimed_reference_code": "GPY-2027-FAKE01",
            "mutation_match_status": "UNVERIFIED_MUTATION",
            "discrepancy_evidence": "Nominal Rp 350.000 dan referensi GPY-2027-FAKE01 tidak ditemukan pada mutasi masuk e-wallet 48 jam terakhir."
        },
        "sample_audit_diff": {
            "decision_type": "APPROVED_WITH_EDIT",
            "agent_original_payload": {
                "allocated_qty": 7,
                "kitchen_note": "Kloter Sabtu Pagi standar"
            },
            "human_final_payload": {
                "allocated_qty": 6,
                "kitchen_note": "Kloter Sabtu Pagi, sambal dipisah"
            },
            "human_edit_diff": {
                "allocated_qty": "7 -> 6",
                "kitchen_note": "ditambahkan catatan sambal dipisah"
            }
        }
    }))
}

#[cfg(test)]
mod tests {
    use super::WorkspaceIncludes;

    #[test]
    fn parses_include_slices_and_defaults_to_all() {
        assert_eq!(WorkspaceIncludes::parse(None), WorkspaceIncludes::all());
        assert_eq!(WorkspaceIncludes::parse(Some("  ")), WorkspaceIncludes::all());
        assert_eq!(
            WorkspaceIncludes::parse(Some("unknown_only")),
            WorkspaceIncludes::all()
        );

        let dash = WorkspaceIncludes::parse(Some("stocks,chats,approvals,run"));
        assert!(dash.stocks && dash.chats && dash.approvals && dash.run);
        assert!(!dash.mutations && !dash.tickets && !dash.audits);

        let prof = WorkspaceIncludes::parse(Some("stocks, mutations"));
        assert!(prof.stocks && prof.mutations);
        assert!(!prof.chats && !prof.approvals && !prof.run && !prof.tickets && !prof.audits);
    }
}
