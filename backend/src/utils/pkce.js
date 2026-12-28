import crypto from 'crypto';

export function generateCodeVerifier() {
  const array = new Uint8Array(32);
  crypto.randomFillSync(array);
  return base64UrlEncode(array);
}

export function generateCodeChallenge(verifier) {
  const hash = crypto.createHash('sha256').update(verifier).digest();
  return base64UrlEncode(hash);
}

function base64UrlEncode(buffer) {
  return buffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}
