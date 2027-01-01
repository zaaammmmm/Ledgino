import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { createServer } from 'vite'

function createMemoryStorage() {
  const store = new Map()
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null
    },
    setItem(key, value) {
      store.set(key, String(value))
    },
    removeItem(key) {
      store.delete(key)
    },
    clear() {
      store.clear()
    },
  }
}

let vite
let authMod
let httpMod
let sseMod
let onboardingMod
let traceHookMod

before(async () => {
  globalThis.sessionStorage = createMemoryStorage()
  globalThis.localStorage = createMemoryStorage()
  globalThis.window = {
    dispatchEvent() {},
    setTimeout,
    clearTimeout,
  }
  globalThis.CustomEvent = class CustomEvent {
    constructor(type, init) {
      this.type = type
      this.detail = init?.detail
    }
  }

  vite = await createServer({
    root: process.cwd(),
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  })

  authMod = await vite.ssrLoadModule('/src/lib/auth.ts')
  httpMod = await vite.ssrLoadModule('/src/lib/http.ts')
  sseMod = await vite.ssrLoadModule('/src/lib/sse.ts')
  onboardingMod = await vite.ssrLoadModule('/src/lib/onboardingSubmit.ts')
  traceHookMod = await vite.ssrLoadModule('/src/hooks/useAgentTraceStream.ts')
})

after(async () => {
  await vite?.close()
})

describe('[BYU] Security, Reliability & Validation Fixes', () => {
  test('SEC-04: computeAuthGuardBypassed fails closed in production', () => {
    assert.equal(authMod.computeAuthGuardBypassed(false, undefined), false)
    assert.equal(authMod.computeAuthGuardBypassed(false, 'false'), false)
    assert.equal(authMod.computeAuthGuardBypassed(false, 'true'), false)
    assert.equal(authMod.computeAuthGuardBypassed(true, undefined), true)
    assert.equal(authMod.computeAuthGuardBypassed(true, 'true'), false)
  })

  test('SEC-08: buildSseUrl is removed from http.ts', () => {
    assert.equal('buildSseUrl' in httpMod, false)
  })

  test('SEC-11: resolveApiBaseUrl fails fast in production when unset', () => {
    assert.throws(
      () => httpMod.resolveApiBaseUrl(undefined, true),
      /VITE_API_BASE_URL/,
    )
    assert.throws(() => httpMod.resolveApiBaseUrl('   ', true), /VITE_API_BASE_URL/)
    assert.equal(
      httpMod.resolveApiBaseUrl(undefined, false),
      'http://localhost:8080',
    )
    assert.equal(
      httpMod.resolveApiBaseUrl('https://api.ledgino.test///', true),
      'https://api.ledgino.test',
    )
  })

  test('SEC-14: sanitizeRedirectPath rejects external/protocol-relative redirects', () => {
    assert.equal(authMod.sanitizeRedirectPath('/persetujuan'), '/persetujuan')
    assert.equal(authMod.sanitizeRedirectPath('/login'), '/dashboard')
    assert.equal(authMod.sanitizeRedirectPath('//evil.example/phish'), '/dashboard')
    assert.equal(
      authMod.sanitizeRedirectPath('https://evil.example'),
      '/dashboard',
    )
    assert.equal(authMod.sanitizeRedirectPath(undefined), '/dashboard')
  })

  test('COMP-01: sessionStorage wrappers never throw under SecurityError', () => {
    const prevStorage = globalThis.sessionStorage
    const blocked = {
      getItem() {
        throw new Error('SecurityError')
      },
      setItem() {
        throw new Error('QuotaExceededError')
      },
      removeItem() {
        throw new Error('SecurityError')
      },
    }
    globalThis.sessionStorage = blocked
    try {
      assert.equal(authMod.getToken(), null)
      assert.equal(authMod.getJudgeCode(), null)
      assert.doesNotThrow(() => authMod.setToken('tok.123'))
      assert.doesNotThrow(() => authMod.setJudgeCode('JURI-1'))
      assert.doesNotThrow(() => authMod.clearToken())
      assert.doesNotThrow(() => authMod.clearJudgeCode())
    } finally {
      globalThis.sessionStorage = prevStorage
    }
  })

  test('SEC-09: logoutSession revokes backend session and clears all client state', async () => {
    globalThis.sessionStorage.clear()
    globalThis.localStorage.clear()
    authMod.setToken('abc.def')
    authMod.setJudgeCode('JURI-CODE')
    globalThis.sessionStorage.setItem('ledgino_onboarding_pending_v1', '1')
    globalThis.localStorage.setItem(
      'ledgino_umkm_profile_v1',
      JSON.stringify({ businessName: 'Dapur Sari' }),
    )

    const calls = []
    const origFetch = globalThis.fetch
    globalThis.fetch = async (url, init) => {
      calls.push({ url: String(url), method: init?.method })
      return new Response(JSON.stringify({ logged_out: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    try {
      await authMod.logoutSession()
    } finally {
      globalThis.fetch = origFetch
    }

    assert.equal(calls.length, 1)
    assert.match(calls[0].url, /\/api\/auth\/logout$/)
    assert.equal(calls[0].method, 'POST')
    assert.equal(authMod.getToken(), null)
    assert.equal(authMod.getJudgeCode(), null)
    assert.equal(
      globalThis.sessionStorage.getItem('ledgino_onboarding_pending_v1'),
      null,
    )
    assert.equal(
      globalThis.localStorage.getItem('ledgino_umkm_profile_v1'),
      null,
    )
  })

  test('COMP-02: parseContentDispositionFilename supports RFC 5987 and strips traversal', () => {
    assert.equal(
      httpMod.parseContentDispositionFilename(
        "attachment; filename*=UTF-8''bukti%20iasc%2001.pdf",
      ),
      'bukti iasc 01.pdf',
    )
    assert.equal(
      httpMod.parseContentDispositionFilename(
        'attachment; filename="../../etc/passwd.pdf"',
      ),
      'etc_passwd.pdf',
    )
    assert.equal(
      httpMod.parseContentDispositionFilename(
        'attachment; filename="iasc-bundle-123.pdf"',
      ),
      'iasc-bundle-123.pdf',
    )
  })

  test('REL-02: isNonRetryableStreamError blocks retry on 401/403/404/429 only', () => {
    assert.equal(
      traceHookMod.isNonRetryableStreamError(
        new httpMod.ApiError(401, 'UNAUTHORIZED', 'expired'),
      ),
      true,
    )
    assert.equal(
      traceHookMod.isNonRetryableStreamError(
        new httpMod.ApiError(404, 'NOT_FOUND', 'missing'),
      ),
      true,
    )
    assert.equal(
      traceHookMod.isNonRetryableStreamError(
        new httpMod.ApiError(429, 'RATE_LIMITED', 'slow down'),
      ),
      true,
    )
    assert.equal(
      traceHookMod.isNonRetryableStreamError(
        new httpMod.ApiError(503, 'INTERNAL', 'temp'),
      ),
      false,
    )
    assert.equal(
      traceHookMod.isNonRetryableStreamError(new Error('network reset')),
      false,
    )
  })

  test('REL-08: streamAgentTrace flushes final SSE frame without trailing blank line on EOF', async () => {
    const payload = JSON.stringify({
      seq: 3,
      timestamp: '2027-01-01T00:00:00Z',
      event_type: 'RUN_FINISHED',
      step: 3,
      summary: 'Selesai verifikasi mutasi',
    })
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(`id: 3\ndata: ${payload}`))
        controller.close()
      },
    })

    const origFetch = globalThis.fetch
    globalThis.fetch = async () =>
      new Response(stream, {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' },
      })

    const received = []
    try {
      await sseMod.streamAgentTrace({
        runId: 'run-eof-1',
        signal: new AbortController().signal,
        onEvent: (ev, id) => received.push({ ev, id }),
      })
    } finally {
      globalThis.fetch = origFetch
    }

    assert.equal(received.length, 1)
    assert.equal(received[0].id, '3')
    assert.equal(received[0].ev.event_type, 'RUN_FINISHED')
  })

  test('REL-04: persistOnboardingData surfaces 429/500 ApiError instead of swallowing', async () => {
    const origFetch = globalThis.fetch
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          error: { code: 'RATE_LIMITED', message: 'Terlalu banyak permintaan.' },
        }),
        { status: 429, headers: { 'Content-Type': 'application/json' } },
      )

    let result
    try {
      result = await onboardingMod.persistOnboardingData(
        {
          businessName: 'Dapur Uji',
          category: 'F&B / Kuliner',
          whatsappNumber: '08123456789',
          ewalletProvider: 'GoPay',
          ewalletNumber: '08123456789',
        },
        [],
      )
    } finally {
      globalThis.fetch = origFetch
    }

    assert.equal(result.error, 'Terlalu banyak permintaan.')
    assert.equal(result.wasInitialOnboarding, false)
  })
})
