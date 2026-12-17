const unavailable = () => new Error('Home Assistant notification delivery is temporarily unavailable.');

export function createPersistentNotificationDelivery({ origin, token, fetchImpl = fetch, timeoutMs = 10000 } = {}) {
  if (!origin || !token) return { configured: false };
  let url;
  try { url = new URL(origin); } catch { throw new TypeError('A valid HTTPS Home Assistant origin is required.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
      typeof token !== 'string' || !token.trim() || /[\r\n]/.test(token) || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30000) {
    throw new TypeError('A valid HTTPS Home Assistant origin and private delivery credential are required.');
  }
  const endpoint = `${url.origin}/api/services/persistent_notification/create`;
  return { configured: true, async send(notification) {
    try {
      const response = await fetchImpl(endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(timeoutMs),
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(notification) });
      await response.body?.cancel().catch(() => {});
      if (!response.ok) throw unavailable();
    } catch { throw unavailable(); }
  } };
}
