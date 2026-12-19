// Waffo Pancake 公開驗章金鑰，與官方 @waffo/pancake-ts 隨附金鑰一致。絕不載入商戶私鑰。
const TEST_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAxnmRY6yMMA3lVqmAU6ZG
b1sjL/+r/z6E+ZjkXaDAKiqOhk9rpazni0bNsGXwmftTPk9jy2wn+j6JHODD/WH/
SCnSfvKkLIjy4Hk7BuCgB174C0ydan7J+KgXLkOwgCAxxB68t2tezldwo74ZpXgn
F49opzMvQ9prEwIAWOE+kV9iK6gx/AckSMtHIHpUesoPDkldpmFHlB2qpf1vsFTZ
5kD6DmGl+2GIVK01aChy2lk8pLv0yUMu18v44sLkO5M44TkGPJD9qG09wrvVG2wp
OTVCn1n5pP8P+HRLcgzbUB3OlZVfdFurn6EZwtyL4ZD9kdkQ4EZE/9inKcp3c1h4
xwIDAQAB
-----END PUBLIC KEY-----`;
const PROD_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAz+xApdTIb4ua+DgZKQ54
iBsD82ybyhGCLRETONW4Jgbb3A8DUM1LqBk6r/CmTOCHqLalTQHNigvP3R5zkDNX
iRJz6gA4MJ/+8K0+mnEE2RISQzN+Qu65TNd6svb+INm/kMaftY4uIXr6y6kchtTJ
dwnQhcKdAL2v7h7IFnkVelQsKxDdb2PqX8xX/qwd01iXvMcpCCaXovUwZsxH2QN5
ZKBTseJivbhUeyJCco4fdUyxOMHe2ybCVhyvim2uxAl1nkvL5L8RCWMCAV55LLo0
9OhmLahz/DYNu13YLVP6dvIT09ZFBYU6Owj1NxdinTynlJCFS9VYwBgmftosSE1U
dwIDAQAB
-----END PUBLIC KEY-----`;

const encoder = new TextEncoder();
const decode = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const keyCache = new Map();
function importKey(mode) {
  if (!keyCache.has(mode)) {
    const pem = mode === 'prod' ? PROD_PUBLIC_KEY : TEST_PUBLIC_KEY;
    const bytes = decode(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''));
    keyCache.set(
      mode,
      crypto.subtle.importKey('spki', bytes, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']),
    );
  }
  return keyCache.get(mode);
}
// 先限定環境，只使用該環境的公開金鑰。不可同時接受正式與測試簽章。
export async function parseNotice(text, header, mode, now = Date.now(), loadKey = importKey) {
  if (!['test', 'prod'].includes(mode) || typeof header !== 'string' || header.length > 1200) return null;
  const fields = header.split(',').map((x) => x.trim());
  const times = fields.filter((s) => s.startsWith('t='));
  const signatures = fields.filter((s) => s.startsWith('v1='));
  if (times.length !== 1 || signatures.length !== 1) return null;
  const time = times[0].slice(2);
  if (!/^\d{13}$/.test(time) || Math.abs(now - Number(time)) > 300000) return null;
  try {
    const key = await loadKey(mode);
    const ok = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      decode(signatures[0].slice(3)),
      encoder.encode(time + '.' + text),
    );
    if (!ok) return null;
    const event = JSON.parse(text);
    return event?.mode === mode ? event : null;
  } catch {
    return null;
  }
}
