# Multi-stage Rust release build for Railway always-on container
FROM rust:1-bookworm AS builder

WORKDIR /app

# Cache dependency compilation layer
COPY Cargo.toml Cargo.lock ./
RUN mkdir -p src && echo "fn main() {}" > src/main.rs \
    && cargo build --release --locked \
    && rm -rf src target/release/ledgino-backend target/release/deps/ledgino_backend*

# Build actual backend binary
COPY src ./src
RUN touch src/main.rs && cargo build --release --locked

FROM debian:bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 10001 --no-create-home appuser

COPY --from=builder /app/target/release/ledgino-backend /usr/local/bin/ledgino-backend

USER appuser
ENV PORT=8080
ENV RUST_LOG=ledgino_backend=info,tower_http=info
EXPOSE 8080

CMD ["ledgino-backend"]
