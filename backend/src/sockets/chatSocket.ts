import { Server, Socket } from 'socket.io';
import { verifyToken } from '../utils/jwt.js';
import { User } from '../models/User.js';
import { Room } from '../models/Room.js';
import { Message } from '../models/Message.js';
import { Report } from '../models/Report.js';
import { matchmaker } from '../services/matchmaker.js';
import { scanText, handleUserReputationOnToxicity } from '../services/moderationService.js';
import { translateText } from '../services/translationService.js';
import crypto from 'crypto';

interface SocketUser {
  userId: string;
  anonymousId: string;
  role: 'user';
}

export const setupChatSocket = (io: Server): void => {
  // Socket.IO authentication middleware
  io.use(async (socket: Socket, next) => {
    try {
      const authHeader = socket.handshake.auth?.token || socket.handshake.headers?.authorization;
      if (!authHeader) {
        return next(new Error('Authentication token missing'));
      }

      // Handle raw tokens or Bearer format
      const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader;
      const decoded = verifyToken(token);
      if (!decoded) {
        return next(new Error('Invalid token'));
      }

      // Verify user in DB
      const user = await User.findById(decoded.userId);
      if (!user) {
        return next(new Error('User not found'));
      }

      if (user.isBanned) {
        return next(new Error('This account has been banned'));
      }

      // Attach data to socket
      socket.data.user = {
        userId: user._id.toString(),
        anonymousId: user.anonymousId,
        role: user.role,
      } as SocketUser;

      next();
    } catch (error) {
      next(new Error('Socket authentication failed'));
    }
  });

  io.on('connection', async (socket: Socket) => {
    const sessionUser = socket.data.user as SocketUser;
    console.log(`Socket connected: ${socket.id} (User: ${sessionUser.anonymousId})`);

    // Mark user online & set socket ID
    try {
      await User.findByIdAndUpdate(sessionUser.userId, {
        isOnline: true,
        socketId: socket.id,
      });
    } catch (err) {
      console.error('Error updating user socket info:', err);
    }

    // --- MATCHMAKING EVENTS ---

    socket.on('join_queue', async (data: { type: 'text' | 'video' }) => {
      try {
        const type = data.type || 'text';
        const user = await User.findById(sessionUser.userId);
        if (!user) return;

        // Fetch blocklist
        const reports = await Report.find({ reporter: user._id });
        const blockedUsers = reports.map((r) => r.reported.toString());

        // Join queue
        const match = await matchmaker.joinQueue(
          {
            id: user._id.toString() as string,
            socketId: socket.id,
            interests: user.interests,
            language: user.language,
            country: user.country,
            type,
          },
          blockedUsers
        );

        if (match) {
          // Match found! Create a room
          const roomId = `room_${crypto.randomBytes(8).toString('hex')}`;
          const newRoom = new Room({
            roomId,
            type,
            participants: [user._id, match.userId],
            status: 'active',
          });
          await newRoom.save();

          // Connect both sockets to room
          socket.join(roomId);
          const partnerSocket = io.sockets.sockets.get(match.socketId);
          if (partnerSocket) {
            partnerSocket.join(roomId);
          }

          // Fetch partner details
          const partnerUser = await User.findById(match.userId);
          if (!partnerUser) return;

          // Notify user
          socket.emit('match_found', {
            roomId,
            partner: {
              id: partnerUser._id.toString(),
              anonymousId: partnerUser.anonymousId,
              interests: partnerUser.interests,
              language: partnerUser.language,
              country: partnerUser.country,
              trustScore: partnerUser.trustScore,
            },
          });

          // Notify partner
          io.to(match.socketId).emit('match_found', {
            roomId,
            partner: {
              id: user._id.toString(),
              anonymousId: user.anonymousId,
              interests: user.interests,
              language: user.language,
              country: user.country,
              trustScore: user.trustScore,
            },
          });

          console.log(`Match created: Room ${roomId} with ${user.anonymousId} and ${partnerUser.anonymousId}`);
        } else {
          // No match, user in queue
          socket.emit('waiting_in_queue');
        }
      } catch (err) {
        console.error('Error joining matchmaking queue:', err);
        socket.emit('error', 'Matchmaking failed. Try again.');
      }
    });

    socket.on('leave_queue', () => {
      matchmaker.leaveQueue(socket.id);
      socket.emit('left_queue');
    });

    // --- TEXT CHAT EVENTS ---

    socket.on('message', async (data: { roomId: string; text: string; translateTo?: string }) => {
      try {
        const { roomId, text, translateTo } = data;
        if (!roomId || !text) return;

        // Verify room is active and socket user is participant
        const room = await Room.findOne({ roomId, status: 'active' });
        if (!room) {
          socket.emit('error', 'Chat room is no longer active.');
          return;
        }

        const isParticipant = room.participants.some(
          (p) => p.toString() === sessionUser.userId
        );
        if (!isParticipant) {
          socket.emit('error', 'Unauthorized to message in this room.');
          return;
        }

        // Run moderation scan
        const modResult = await scanText(text);
        if (modResult.isToxic) {
          await handleUserReputationOnToxicity(sessionUser.userId, modResult.score);
        }

        // Translation
        const translations: Record<string, string> = {};
        if (translateTo) {
          const transResult = await translateText(text, translateTo);
          translations[translateTo.toLowerCase()] = transResult.translatedText;
        }

        // Create Message
        const message = new Message({
          room: room._id,
          sender: sessionUser.userId,
          senderAnonymousId: sessionUser.anonymousId,
          text,
          translatedText: translations,
          toxicityFlag: modResult.isToxic,
          toxicityDetails: modResult.flaggedCategories.join(','),
        });
        await message.save();

        // Increment count in room
        room.messagesCount += 1;
        await room.save();

        // Broadcast message to room
        io.to(roomId).emit('message', {
          id: message._id,
          senderAnonymousId: sessionUser.anonymousId,
          text,
          translatedText: translations,
          toxicityFlag: message.toxicityFlag,
          createdAt: message.createdAt,
        });
      } catch (err) {
        console.error('Error processing message:', err);
      }
    });

    socket.on('typing', (data: { roomId: string }) => {
      socket.to(data.roomId).emit('typing', { senderAnonymousId: sessionUser.anonymousId });
    });

    socket.on('stop_typing', (data: { roomId: string }) => {
      socket.to(data.roomId).emit('stop_typing', { senderAnonymousId: sessionUser.anonymousId });
    });

    // --- NEXT STRANGER / SKIP EVENTS ---

    socket.on('next_stranger', async (data: { roomId: string }) => {
      try {
        const { roomId } = data;
        const room = await Room.findOne({ roomId, status: 'active' });

        if (room) {
          // Close room
          room.status = 'closed';
          room.endedAt = new Date();
          room.duration = Math.round((room.endedAt.getTime() - room.startedAt.getTime()) / 1000);
          await room.save();

          // Notify partner
          socket.to(roomId).emit('partner_disconnected', { reason: 'skipped' });

          // Make both sockets leave room
          socket.leave(roomId);
          const partnerId = room.participants.find(p => p.toString() !== sessionUser.userId);
          if (partnerId) {
            const partner = await User.findById(partnerId);
            if (partner && partner.socketId) {
              const partnerSocket = io.sockets.sockets.get(partner.socketId);
              if (partnerSocket) {
                partnerSocket.leave(roomId);
              }
            }
          }
        }
      } catch (err) {
        console.error('Error processing next stranger request:', err);
      }
    });

    // --- WEBRTC SIGNALING EVENTS ---

    socket.on('voice_offer', (data: { roomId: string; offer: any }) => {
      socket.to(data.roomId).emit('voice_offer', { offer: data.offer });
    });

    socket.on('voice_answer', (data: { roomId: string; answer: any }) => {
      socket.to(data.roomId).emit('voice_answer', { answer: data.answer });
    });

    socket.on('video_offer', (data: { roomId: string; offer: any }) => {
      socket.to(data.roomId).emit('video_offer', { offer: data.offer });
    });

    socket.on('video_answer', (data: { roomId: string; answer: any }) => {
      socket.to(data.roomId).emit('video_answer', { answer: data.answer });
    });

    socket.on('ice_candidate', (data: { roomId: string; candidate: any }) => {
      socket.to(data.roomId).emit('ice_candidate', { candidate: data.candidate });
    });

    socket.on('screen_share_start', (data: { roomId: string }) => {
      socket.to(data.roomId).emit('screen_share_start');
    });

    socket.on('screen_share_stop', (data: { roomId: string }) => {
      socket.to(data.roomId).emit('screen_share_stop');
    });

    // --- DISCONNECT ---

    socket.on('disconnect', async () => {
      console.log(`Socket disconnected: ${socket.id} (User: ${sessionUser.anonymousId})`);

      // Remove from matchmaking queue
      matchmaker.leaveQueue(socket.id);

      // Handle active rooms
      try {
        const activeRooms = await Room.find({
          participants: sessionUser.userId,
          status: 'active',
        });

        for (const room of activeRooms) {
          room.status = 'closed';
          room.endedAt = new Date();
          room.duration = Math.round((room.endedAt.getTime() - room.startedAt.getTime()) / 1000);
          await room.save();

          // Notify other participant
          socket.to(room.roomId).emit('partner_disconnected', { reason: 'disconnected' });
          socket.leave(room.roomId);
        }

        // Mark user offline
        await User.findByIdAndUpdate(sessionUser.userId, {
          isOnline: false,
          socketId: null,
        });
      } catch (err) {
        console.error('Error handling user disconnect cleanups:', err);
      }
    });
  });
};
