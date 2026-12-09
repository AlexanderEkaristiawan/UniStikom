export function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  })
}

export function ok(data = {}, status = 200) {
  return json(status, { ok: true, ...data })
}

export function httpError(status, code, message, extra = {}) {
  const err = new Error(message)
  err.status = status
  err.code = code
  err.extra = extra
  return err
}

export async function parseBody(req) {
  if (req.method !== 'POST') {
    throw httpError(405, 'METHOD_NOT_ALLOWED', 'Only POST requests are supported.')
  }
  try {
    return await req.json()
  } catch {
    throw httpError(400, 'VALIDATION_ERROR', 'Invalid JSON request body.')
  }
}

export function withErrors(fnName, handler) {
  return async (req) => {
    try {
      return await handler(req)
    } catch (err) {
      if (err?.status && err?.code) {
        console.warn(`[${fnName}] ${err.code}`)
        return json(err.status, {
          ok: false,
          error: {
            code: err.code,
            message: err.message,
            ...(err.extra || {})
          }
        })
      }
      console.error(`[${fnName}] INTERNAL`, err?.message || 'Unknown error')
      return json(500, {
        ok: false,
        error: {
          code: 'INTERNAL',
          message: 'Something went wrong. Please try again.'
        }
      })
    }
  }
}
