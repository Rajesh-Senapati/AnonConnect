import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { Report } from '../models/Report.js';
import { User } from '../models/User.js';
import { Room } from '../models/Room.js';
import { Message } from '../models/Message.js';

export const createReport = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { reportedId, roomId, reason, details } = req.body;
    const reporterId = req.user?.userId;

    if (!reportedId || !roomId || !reason) {
      res.status(400).json({ error: 'Missing required parameters: reportedId, roomId, reason' });
      return;
    }

    if (!reporterId) {
      res.status(401).json({ error: 'Reporter not authenticated' });
      return;
    }

    if (reporterId === reportedId) {
      res.status(400).json({ error: 'You cannot report yourself' });
      return;
    }

    // Verify room exists
    const room = await Room.findOne({ roomId });
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    // Capture recent chat logs as snippet evidence (up to 15 messages)
    const messages = await Message.find({ room: room._id })
      .sort({ createdAt: -1 })
      .limit(15);

    const chatSnippet = messages
      .reverse()
      .map((msg) => ({
        senderAnonymousId: msg.senderAnonymousId,
        text: msg.text,
        timestamp: msg.createdAt,
      }));

    // Create Report log
    const report = new Report({
      reporter: reporterId,
      reported: reportedId,
      room: room._id,
      reason,
      details: details || '',
      chatSnippet,
      status: 'pending',
    });
    await report.save();

    // Mark room as reported
    room.isReported = true;
    await room.save();

    // Adjust reported user metrics: subtract trust score
    const reportedUser = await User.findById(reportedId);
    if (reportedUser) {
      reportedUser.trustScore = Math.max(0, reportedUser.trustScore - 10); // Deduct 10 trust points
      if (reportedUser.trustScore <= 20) {
        reportedUser.shadowBanned = true;
      }
      await reportedUser.save();
    }

    res.status(201).json({
      message: 'Report submitted successfully.',
      reportId: report._id,
    });
  } catch (error) {
    next(error);
  }
};

export const createBlock = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { blockedId } = req.body;
    const userId = req.user?.userId;

    if (!blockedId) {
      res.status(400).json({ error: 'Missing required parameter: blockedId' });
      return;
    }

    if (!userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    if (userId === blockedId) {
      res.status(400).json({ error: 'You cannot block yourself' });
      return;
    }

    // Check if block already exists as a report (or simple validation)
    // For matchmaking, we treat any report as a mutual block.
    // Creating a block can be represented in DB as a report with reason 'other' / details 'manual block'.
    // This allows us to reuse the Report schema to enforce matchmaking separation.
    const existingBlock = await Report.findOne({
      reporter: userId,
      reported: blockedId,
      reason: 'other',
      details: 'Manual Block',
    });

    if (existingBlock) {
      res.status(200).json({ message: 'User is already blocked' });
      return;
    }

    const reportBlock = new Report({
      reporter: userId,
      reported: blockedId,
      room: new Room()._id, // Dummy Room ref
      reason: 'other',
      details: 'Manual Block',
      status: 'resolved',
    });
    await reportBlock.save();

    res.status(201).json({
      message: 'User blocked successfully. You will not be matched again.',
    });
  } catch (error) {
    next(error);
  }
};
