import { verifyToken } from '../utils/generateToken.js';
import User from '../models/User.js';

/**
 * JWT Auth Middleware
 */
export default async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  const token = authHeader.split('Bearer ')[1];

  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({ error: 'Unauthorized: User no longer exists' });
    }

    req.user = {
      uid: user._id.toString(),
      id: user._id.toString(),
      email: user.email,
      name: user.name || null,
      picture: user.avatar || null,
    };
    next();
  } catch (error) {
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};
