// 只為本店固定的建單請求簽名。簽名憑據只由 Pages 的伺服器端機密提供。
const encoder = new TextEncoder();
const algorithm = 'RSASSA-PKCS1-v1_5';
const base64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
export const checkoutPath = '/v1/actions/checkout/create-session';

export async function merchantCredentials(env) {
  const merchant = env.BODY_WAFFO_MERCHANT_ID;
  const value = env.BODY_WAFFO_PRIVATE_KEY;
  if (!/^MER_[A-Za-z0-9]{4,100}$/.test(merchant || '') || !value || typeof value !== 'string') return null;
  const der = value
    .replace(/\\r\\n|\\n/g, '\n')
    .trim()
    .replace(/^-----BEGIN PRIVATE KEY-----/, '')
    .replace(/-----END PRIVATE KEY-----$/, '')
    .replace(/\s/g, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(der)) return null;
  try {
    const key = await crypto.subtle.importKey(
      'pkcs8',
      Uint8Array.from(atob(der), (c) => c.charCodeAt(0)),
      { name: algorithm, hash: 'SHA-256' },
      false,
      ['sign'],
    );
    return { merchant, key };
  } catch {
    return null;
  }
}

export async function checkoutHeaders(credentials, body) {
  if (!credentials) throw Error('unavailable');
  const timestamp = String(Math.floor(Date.now() / 1000));
  const sum = base64(await crypto.subtle.digest('SHA-256', encoder.encode(body)));
  const canonical = ['POST', checkoutPath, timestamp, sum].join('\n');
  const signature = await crypto.subtle.sign(algorithm, credentials.key, encoder.encode(canonical));
  return {
    'X-Merchant-Id': credentials.merchant,
    'X-Timestamp': timestamp,
    'X-Signature': base64(signature),
  };
}
