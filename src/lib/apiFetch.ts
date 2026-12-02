'use client'

/**
 * fetch wrapper for mutations (POST/PUT/PATCH/DELETE).
 *
 * - Checks res.ok; on failure reads the JSON `{ error }` body the API returns
 *   and surfaces the REAL server message to the user via alert(),
 *   instead of silently faking success.
 * - Logs to the browser console for debugging.
 * - Returns the Response so callers can still read the body (e.g. created.id).
 */
export async function apiFetch(
  url: string,
  init: RequestInit,
  context = 'Ø¹Ùâ¦ÙÙØ© Ø§ÙØ­ÙØ¸',
): Promise<Response> {
  let res: Response
  try {
    res = await fetch(url, init)
  } catch (err) {
    console.error('[APIFETCH]', context, err)
    alert(`ÙØ´Ù Ø§ÙØ§ØªØµØ§Ù Ø¨Ø§ÙØ®Ø§Ø¯Ùâ¦ Ø£Ø«ÙØ§Ø¡: ${context}`)
    throw err
  }
  if (!res.ok) {
    let message = `HTTP ${res.status}`
    try {
      const data = await res.clone().json()
      if (data?.error) message = data.error
    } catch {
      // body not JSON ââ keep HTTP status
    }
    console.error('[APIFETCH]', context, res.status, message)
    alert(`ÙØ´Ù: ${context}\n${message}`)
  }
  return res
}
