import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import { hashPassword, comparePassword } from '../utils/hash.js';
import { verifyGoogleAccessToken } from '../utils/google-verify.js';
import { generateCodeChallenge, generateCodeVerifier } from '../utils/pkce.js';
import { storeState, consumeState } from '../utils/oauth-state.js';
import axios from 'axios';
import crypto from 'crypto';

// ─── Helpers ─────────────────────────────────────────────────────────────────
const publicUser = (user) => ({
  id: user._id.toString(),
  name: user.name || null,
  email: user.email,
  avatar: user.avatar || null,
  bio: user.bio || '',
  emailVerified: user.emailVerified || false,
  linkedProviders: user.linkedProviders || [],
  githubUsername: user.githubUsername || null,
  settings: user.settings || {
    fontSize: 14,
    tabSize: 2,
    wordWrap: true,
    minimap: false,
    dailyGoal: 2,
    theme: 'dark',
  },
  createdAt: user.createdAt?.toISOString?.() || null,
});

const buildUserResponse = (user) => ({
  token: generateToken(user),
  user: publicUser(user),
});

// GET /auth/me — current authenticated user
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.uid);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(publicUser(user));
  } catch (error) {
    console.error('Get Me Error:', error.message);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

// POST /auth/register — register with email & password
export const register = async (req, res) => {
  try {
    const { email, password, name } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const hashed = await hashPassword(password);
    const user = await User.create({
      email: email.toLowerCase(),
      name: name || email.split('@')[0],
      password: hashed,
      emailVerified: false,
      linkedProviders: ['password'],
    });

    res.status(201).json(buildUserResponse(user));
  } catch (error) {
    console.error('Register Error:', error.message);
    res.status(500).json({ error: error.message || 'Failed to register' });
  }
};

// POST /auth/login — login with email & password
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !user.password) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const match = await comparePassword(password, user.password);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    res.json(buildUserResponse(user));
  } catch (error) {
    console.error('Login Error:', error.message);
    res.status(500).json({ error: 'Failed to login' });
  }
};

// POST /auth/google — Google OAuth (Authorization Code Flow with PKCE + server-side verified access_token)
export const googleAuth = async (req, res) => {
  try {
    let { code, state, codeVerifier, accessToken } = req.body;

    const expectedClientId = process.env.GOOGLE_CLIENT_ID;
    if (!expectedClientId) {
      return res.status(500).json({ error: 'Google OAuth is not configured on the server' });
    }

    if (code) {
      if (!state) {
        return res.status(401).json({ error: 'State parameters mismatch — possible CSRF attack' });
      }

      const stored = consumeState(state);
      if (!stored) {
        return res.status(401).json({ error: 'Invalid or expired state parameter' });
      }

      const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5000/auth/google/callback';

      const requestBody = {
        client_id: expectedClientId,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        code,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      };

      if (codeVerifier) {
        requestBody.code_verifier = codeVerifier;
      }

      const tokenRes = await axios.post('https://oauth2.googleapis.com/token', requestBody);
      accessToken = tokenRes.data.access_token;

      if (!accessToken) return res.status(401).json({ error: 'Invalid Google code' });
    } else if (!accessToken) {
      return res.status(400).json({ error: 'code or accessToken is required' });
    }

    let payload;
    try {
      payload = await verifyGoogleAccessToken(accessToken, expectedClientId);
    } catch (verifyErr) {
      console.error('Google Token Verification Error:', verifyErr.message);
      return res.status(401).json({ error: 'Invalid Google token' });
    }

    let user = await User.findOne({ googleId: payload.sub });
    if (!user) {
      user = await User.findOne({ email: (payload.email || '').toLowerCase() });
    }

    if (user) {
      user.googleId = payload.sub;
      user.name = user.name || payload.name;
      user.avatar = user.avatar || payload.picture;
      if (!user.linkedProviders.includes('google.com')) user.linkedProviders.push('google.com');
      user.emailVerified = user.emailVerified || payload.email_verified === true;
      await user.save();
    } else {
      user = await User.create({
        email: (payload.email || `${payload.sub}@google.com`).toLowerCase(),
        name: payload.name || null,
        avatar: payload.picture || null,
        googleId: payload.sub,
        emailVerified: payload.email_verified === true,
        linkedProviders: ['google.com'],
      });
    }

    res.json(buildUserResponse(user));
  } catch (err) {
    console.error('Google Auth Error:', err.message);
    res.status(401).json({ error: 'Google authentication failed' });
  }
};

// POST /auth/github — GitHub OAuth (accepts `code` + `state` + `codeVerifier`, or `accessToken`)
export const githubAuth = async (req, res) => {
  try {
    let { code, state, codeVerifier, accessToken } = req.body;

    if (code && process.env.GITHUB_CLIENT_ID) {
      if (!state) {
        return res.status(401).json({ error: 'State parameters mismatch — possible CSRF attack' });
      }

      const stored = consumeState(state);
      if (!stored) {
        return res.status(401).json({ error: 'Invalid or expired state parameter' });
      }

      const requestBody = {
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
      };

      if (codeVerifier) {
        requestBody.code_verifier = codeVerifier;
      }

      const tokenRes = await axios.post(
        'https://github.com/login/oauth/access_token',
        requestBody,
        { headers: { Accept: 'application/json' } }
      );

      accessToken = tokenRes.data.access_token;
      if (!accessToken) return res.status(401).json({ error: 'Invalid GitHub code' });
    } else if (!accessToken) {
      return res.status(400).json({ error: 'code or accessToken is required' });
    }

    const { data } = await axios.get('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/vnd.github+json' },
    });

    if (!data?.id) return res.status(401).json({ error: 'Invalid GitHub token' });

    let user = await User.findOne({ githubId: String(data.id) });
    if (!user) {
      user = await User.findOne({ email: (data.email || '').toLowerCase() });
    }

    if (user) {
      user.githubId = String(data.id);
      user.githubUsername = data.login;
      user.githubAccessToken = accessToken;
      user.name = user.name || data.name;
      user.avatar = user.avatar || data.avatar_url;
      if (!user.linkedProviders.includes('github.com')) user.linkedProviders.push('github.com');
      await user.save();
    } else {
      user = await User.create({
        email: (data.email || `${data.login}@github.com`).toLowerCase(),
        name: data.name || data.login,
        avatar: data.avatar_url || null,
        githubId: String(data.id),
        githubUsername: data.login,
        githubAccessToken: accessToken,
        emailVerified: true,
        linkedProviders: ['github.com'],
      });
    }

    res.json(buildUserResponse(user));
  } catch (err) {
    console.error('GitHub Auth Error:', err.message);
    res.status(401).json({ error: 'GitHub authentication failed' });
  }
};

// POST /auth/github/info — exchange a GitHub OAuth code for profile info
// (used for linking a GitHub account to an already logged-in user)
export const githubInfo = async (req, res) => {
  try {
    const { code, state, codeVerifier } = req.body;
    if (!code) return res.status(400).json({ error: 'code is required' });
    if (!state) return res.status(401).json({ error: 'State parameter is required' });
    if (!process.env.GITHUB_CLIENT_ID) {
      return res.status(500).json({ error: 'GitHub OAuth is not configured on the server' });
    }

    const stored = consumeState(state);
    if (!stored) {
      return res.status(401).json({ error: 'Invalid or expired state parameter' });
    }

    const requestBody = {
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
    };

    if (codeVerifier) {
      requestBody.code_verifier = codeVerifier;
    }

    const tokenRes = await axios.post(
      'https://github.com/login/oauth/access_token',
      requestBody,
      { headers: { Accept: 'application/json' } }
    );

    const accessToken = tokenRes.data.access_token;
    if (!accessToken) return res.status(401).json({ error: 'Invalid GitHub code' });

    const { data } = await axios.get('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/vnd.github+json' },
    });

    res.json({
      accessToken,
      githubId: String(data.id),
      githubUsername: data.login,
      name: data.name || data.login,
      avatar: data.avatar_url || null,
    });
  } catch (err) {
    console.error('GitHub Info Error:', err.message);
    res.status(401).json({ error: 'GitHub authentication failed' });
  }
};

// POST /auth/github/init — generate state + PKCE for the frontend to build the auth URL
export const githubInit = async (req, res) => {
  try {
    if (!process.env.GITHUB_CLIENT_ID) {
      return res.status(500).json({ error: 'GitHub OAuth is not configured on the server' });
    }

    const state = crypto.randomBytes(32).toString('hex');
    const codeVerifier = generateCodeVerifier();
    const codeChallenge = generateCodeChallenge(codeVerifier);

    storeState(state, { provider: 'github', codeVerifier });

    res.json({ state, codeVerifier, codeChallenge });
  } catch (err) {
    console.error('GitHub Init Error:', err.message);
    res.status(500).json({ error: 'Failed to initialize GitHub OAuth' });
  }
};

// POST /auth/google/init — generate state + PKCE for the frontend to build the auth URL
export const googleInit = async (req, res) => {
  try {
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(500).json({ error: 'Google OAuth is not configured on the server' });
    }

    const state = crypto.randomBytes(32).toString('hex');
    const codeVerifier = generateCodeVerifier();
    const codeChallenge = generateCodeChallenge(codeVerifier);

    storeState(state, { provider: 'google', codeVerifier });

    res.json({ state, codeVerifier, codeChallenge });
  } catch (err) {
    console.error('Google Init Error:', err.message);
    res.status(500).json({ error: 'Failed to initialize Google OAuth' });
  }
};

// POST /auth/google/info — exchange a Google OAuth code for profile info
// (used for linking a Google account to an already logged-in user)
export const googleInfo = async (req, res) => {
  try {
    const { code, state, codeVerifier } = req.body;
    if (!code) return res.status(400).json({ error: 'code is required' });
    if (!state) return res.status(401).json({ error: 'State parameter is required' });
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(500).json({ error: 'Google OAuth is not configured on the server' });
    }

    const stored = consumeState(state);
    if (!stored) {
      return res.status(401).json({ error: 'Invalid or expired state parameter' });
    }

    const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5000/auth/google/callback';

    const requestBody = {
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      code,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code'
    };

    if (codeVerifier) {
      requestBody.code_verifier = codeVerifier;
    }

    const tokenRes = await axios.post('https://oauth2.googleapis.com/token', requestBody);
    const accessToken = tokenRes.data.access_token;
    if (!accessToken) return res.status(401).json({ error: 'Invalid Google code' });

    const payload = await verifyGoogleAccessToken(accessToken, process.env.GOOGLE_CLIENT_ID);

    res.json({
      googleId: payload.sub,
      email: payload.email,
      name: payload.name,
      avatar: payload.picture,
    });
  } catch (err) {
    console.error('Google Info Error:', err.message);
    res.status(401).json({ error: 'Google authentication failed' });
  }
};

// GET /auth/users — minimal user directory (protected)
export const getUsers = async (req, res) => {
  try {
    const users = await User.find().limit(100).select('name email avatar githubUsername');
    res.json(users.map((u) => ({ id: u._id.toString(), name: u.name, email: u.email, avatar: u.avatar })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export default { login, register, googleAuth, googleInit, googleInfo, githubAuth, githubInit, githubInfo, getMe, getUsers };
