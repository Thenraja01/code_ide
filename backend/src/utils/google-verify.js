import axios from 'axios';

// ─── Verify a Google access token server-side using the TokenInfo endpoint ──
// This replaces the old approach of blindly trusting the access token.
// The TokenInfo endpoint validates the token and returns claims we can verify.
export async function verifyGoogleAccessToken(accessToken, expectedClientId) {
  const { data } = await axios.get(
    `https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${encodeURIComponent(accessToken)}`
  );

  if (!data || !data.sub || !data.email) {
    throw new Error('Invalid Google token: missing required claims');
  }

  if (data.aud !== expectedClientId) {
    throw new Error('Invalid Google token: audience mismatch');
  }

  if (data.iss !== 'https://accounts.google.com/' && data.iss !== 'https://accounts.google.com') {
    throw new Error('Invalid Google token: incorrect issuer');
  }

  if (data.email_verified !== true) {
    throw new Error('Google token: email not verified');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (data.exp && data.exp < nowSec) {
    throw new Error('Google token: expired');
  }

  return {
    sub: data.sub,
    email: data.email,
    email_verified: data.email_verified,
    name: data.name || '',
    picture: data.picture || '',
  };
}

// ─── Verify a Google ID token (JWT) server-side ─────────────────────────────
export async function verifyGoogleIdToken(idToken, expectedClientId) {
  const { data } = await axios.get(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
  );

  if (data.aud !== expectedClientId) {
    throw new Error('Invalid ID token audience');
  }

  if (!data.sub || !data.email) {
    throw new Error('ID token missing required claims');
  }

  if (data.email_verified !== true) {
    throw new Error('Email not verified');
  }

  if (data.exp * 1000 < Date.now()) {
    throw new Error('ID token expired');
  }

  return {
    sub: data.sub,
    email: data.email,
    email_verified: data.email_verified,
    name: data.name || '',
    picture: data.picture || '',
  };
}
