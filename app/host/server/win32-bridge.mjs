/**
 * Loopback client for the Tauri desktop shell's native Win32 bridge (`app/desktop/src-tauri/src/win32_bridge.rs`).
 * Returns null gracefully when running outside the packaged desktop shell (browser mode, tests, non-Windows).
 */


const LOOPBACK = /^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/?$/i;

export function win32BridgeConfig(env = process.env) {
  const url = String(env?.STRATA_SHELL_BRIDGE ?? '').trim().replace(/\/+$/, '');
  const token = String(env?.STRATA_SHELL_TOKEN ?? '').trim();
  if (!url || !token || !LOOPBACK.test(url)) return null;
  return { url, token };
}

export function hasWin32Bridge(env = process.env) {
  return win32BridgeConfig(env) !== null;
}

/**
 * Call a `/shell/*` Win32 bridge route asynchronously. Resolves parsed JSON or null when unavailable.
 */
export async function win32BridgeRequest(path, { method = 'GET', body, timeoutMs = 15_000, env = process.env, fetcher = fetch, onTimeout } = {}) {
  const cfg = win32BridgeConfig(env);
  if (!cfg) return null;
  const controller = typeof AbortController === 'function' && timeoutMs > 0 ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  timer?.unref?.();
  try {
    const headers = { authorization: `Bearer ${cfg.token}` };
    const init = { method, headers, ...(controller ? { signal: controller.signal } : {}) };
    if (body !== undefined) {
      headers['content-type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    const res = await fetcher(`${cfg.url}${path}`, init);
    if (!res?.ok) return null;
    return await res.json();
  } catch (err) {
    if (controller?.signal.aborted || err?.name === 'AbortError') onTimeout?.();
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
