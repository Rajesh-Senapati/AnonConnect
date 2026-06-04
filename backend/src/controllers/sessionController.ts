import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { Session } from '../models/Session.js';
import { Ban } from '../models/Ban.js';
import { generateToken } from '../utils/jwt.js';

export const initSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { fingerprint, interests, language, country, timezone } = req.body;

    if (!fingerprint) {
      res.status(400).json({ error: 'Device fingerprint is required' });
      return;
    }

    const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'] || '';

    // Check IP or fingerprint bans
    const activeBan = await Ban.findOne({
      $or: [{ ipAddress }, { deviceFingerprint: fingerprint }],
      isActive: true,
      expiresAt: { $gt: new Date() },
    });

    if (activeBan) {
      res.status(403).json({
        error: 'Forbidden: This device or IP address has been banned.',
        reason: activeBan.reason,
        expiresAt: activeBan.expiresAt,
      });
      return;
    }

    // Prepare tags
    const interestTags = Array.isArray(interests)
      ? interests.map((t: string) => t.trim().toLowerCase()).filter((t) => t.length > 0)
      : [];

    // Check for existing active session for this fingerprint to avoid duplicate documents
    const existingSession = await Session.findOne({
      deviceFingerprint: fingerprint,
      isActive: true,
      expiresAt: { $gt: new Date() },
    }).populate<{ user: any }>('user');

    if (existingSession && existingSession.user && !existingSession.user.isBanned) {
      // Refresh user fields if updated
      const user = existingSession.user;
      user.interests = interestTags.length > 0 ? interestTags : user.interests;
      user.language = language || user.language;
      user.country = country || user.country;
      user.timezone = timezone || user.timezone;
      user.isOnline = true;
      await user.save();

      res.status(200).json({
        token: existingSession.token,
        user: {
          id: user._id,
          anonymousId: user.anonymousId,
          username: user.username,
          role: user.role,
          interests: user.interests,
          language: user.language,
          country: user.country,
          trustScore: user.trustScore,
        },
      });
      return;
    }

    // Create a new User
    const anonymousId = `stranger_${crypto.randomBytes(4).toString('hex')}`;
    const user = new User({
      anonymousId,
      username: 'Stranger',
      role: 'user',
      interests: interestTags,
      language: language || 'en',
      country: country || 'unknown',
      timezone: timezone || 'UTC',
      isOnline: true,
    });
    await user.save();

    // Create JWT
    const token = generateToken({
      userId: user._id.toString() as string,
      anonymousId,
      role: 'user',
    });

    // Save Session
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24); // Session active for 24h

    const session = new Session({
      token,
      deviceFingerprint: fingerprint,
      user: user._id,
      ipAddress,
      userAgent,
      expiresAt,
      isActive: true,
    });
    await session.save();

    res.status(201).json({
      token,
      user: {
        id: user._id,
        anonymousId,
        username: user.username,
        role: user.role,
        interests: user.interests,
        language: user.language,
        country: user.country,
        trustScore: user.trustScore,
      },
    });
  } catch (error) {
    next(error);
  }
};
