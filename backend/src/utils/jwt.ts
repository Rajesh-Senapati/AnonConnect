import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'anonconnect_super_secret_key_1234';

export interface IDecodedToken {
  userId: string;
  anonymousId: string;
  role: 'user';
}

export const generateToken = (payload: IDecodedToken, expiresIn: string = '24h'): string => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: expiresIn as any });
};

export const verifyToken = (token: string): IDecodedToken | null => {
  try {
    return jwt.verify(token, JWT_SECRET) as IDecodedToken;
  } catch (error) {
    return null;
  }
};
