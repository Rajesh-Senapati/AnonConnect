import { Response, NextFunction, Request } from 'express';
import { verifyToken, IDecodedToken } from '../utils/jwt.js';

export interface AuthRequest extends Request {
  user?: IDecodedToken & { id: string };
}

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication token missing or invalid format' });
    return;
  }

  const token = authHeader.split(' ')[1];
  const decoded = verifyToken(token);

  if (!decoded) {
    res.status(401).json({ error: 'Session expired or invalid token' });
    return;
  }

  req.user = {
    ...decoded,
    id: decoded.userId,
  };
  next();
};
