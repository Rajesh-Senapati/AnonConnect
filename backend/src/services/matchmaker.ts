import { Room } from '../models/Room.js';
import { User } from '../models/User.js';

export interface QueueUser {
  userId: string;
  socketId: string;
  interests: string[];
  language: string;
  country: string;
  type: 'text' | 'video';
  blockedUsers: string[]; // List of user IDs this user blocked
  joinedAt: Date;
}

class MatchmakerService {
  private queue: Map<string, QueueUser> = new Map(); // socketId -> QueueUser

  /**
   * Adds a user to the matchmaking queue and checks for a match.
   */
  public async joinQueue(
    user: {
      id: string;
      socketId: string;
      interests: string[];
      language: string;
      country: string;
      type: 'text' | 'video';
    },
    blockedUsers: string[]
  ): Promise<QueueUser | null> {
    // Remove if already in queue
    this.leaveQueue(user.socketId);

    const queueItem: QueueUser = {
      userId: user.id,
      socketId: user.socketId,
      interests: user.interests,
      language: user.language,
      country: user.country,
      type: user.type,
      blockedUsers,
      joinedAt: new Date(),
    };

    // Find match before adding to queue
    const match = await this.findMatchFor(queueItem);

    if (match) {
      // Remove match from queue
      this.queue.delete(match.socketId);
      return match;
    }

    // No match found, add to queue
    this.queue.set(user.socketId, queueItem);
    return null;
  }

  /**
   * Removes a user from the matchmaking queue.
   */
  public leaveQueue(socketId: string): void {
    this.queue.delete(socketId);
  }

  /**
   * Gets the active queue size.
   */
  public getQueueSize(): number {
    return this.queue.size;
  }

  /**
   * Searches the queue for a suitable match for the current user.
   */
  private async findMatchFor(user: QueueUser): Promise<QueueUser | null> {
    let bestMatch: QueueUser | null = null;
    let highestScore = -1;

    for (const [socketId, candidate] of this.queue.entries()) {
      // Skip self
      if (candidate.userId === user.userId || candidate.socketId === user.socketId) {
        continue;
      }

      // Must be same room type (text vs video)
      if (candidate.type !== user.type) {
        continue;
      }

      // Check if blocked by candidate or vice versa
      if (
        user.blockedUsers.includes(candidate.userId) ||
        candidate.blockedUsers.includes(user.userId)
      ) {
        continue;
      }

      // Calculate matching score
      const score = this.calculateMatchScore(user, candidate);

      // We prefer the highest score. If scores are equal, we prefer the one who has been in the queue longer.
      if (score > highestScore) {
        highestScore = score;
        bestMatch = candidate;
      } else if (score === highestScore && bestMatch) {
        if (candidate.joinedAt.getTime() < bestMatch.joinedAt.getTime()) {
          bestMatch = candidate;
        }
      }
    }

    return bestMatch;
  }

  /**
   * Match scoring algorithm:
   * - +15 for each shared interest tag
   * - +5 if they speak the same language
   * - +2 if they are from the same country
   */
  private calculateMatchScore(u1: QueueUser, u2: QueueUser): number {
    let score = 0;

    // Common interests
    const commonInterests = u1.interests.filter((interest) =>
      u2.interests.includes(interest)
    );
    score += commonInterests.length * 15;

    // Same language
    if (u1.language === u2.language) {
      score += 5;
    }

    // Same country
    if (u1.country === u2.country) {
      score += 2;
    }

    return score;
  }
}

export const matchmaker = new MatchmakerService();
