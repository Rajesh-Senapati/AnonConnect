import { User } from '../models/User.js';

export interface ModerationResult {
  isToxic: boolean;
  score: number;
  flaggedCategories: string[];
}

const TOXIC_PATTERNS = [
  /\b(nigger|chink|kike|faggot|dyke|cunt|slut|whore)\b/i, // Hate speech / severe slurs
  /\b(kill yourself|kys|suicide|hang yourself)\b/i, // Harassment / self-harm encouragement
  /\b(fuck you|motherfucker|dickhead|asshole|bastard)\b/i, // Profanity / toxicity
];

const SPAM_SCAM_PATTERNS = [
  /\b(earn free money|get rich quick|click here to win|free bitcoin|cashapp hack)\b/i, // Scams
  /\b(bit\.ly|tinyurl\.com|ow\.ly|t\.co)\/\w+/i, // URL shorteners (frequently spam/scams)
  /(buy|sell|whatsapp|snapchat|telegram|kik me).{0,20}\+?\d{8,15}/i, // Contact scraping spam
];

export const scanText = async (text: string): Promise<ModerationResult> => {
  let score = 0;
  const flaggedCategories: string[] = [];

  // Check Toxicity / Hate speech
  for (const pattern of TOXIC_PATTERNS) {
    if (pattern.test(text)) {
      score += 0.4;
      if (!flaggedCategories.includes('toxicity')) {
        flaggedCategories.push('toxicity');
      }
    }
  }

  // Check Spam / Scams
  for (const pattern of SPAM_SCAM_PATTERNS) {
    if (pattern.test(text)) {
      score += 0.3;
      if (!flaggedCategories.includes('spam_scam')) {
        flaggedCategories.push('spam_scam');
      }
    }
  }

  // Double match increases score
  if (flaggedCategories.length > 1) {
    score += 0.2;
  }

  return {
    isToxic: score >= 0.4,
    score: Math.min(score, 1.0),
    flaggedCategories,
  };
};

export const handleUserReputationOnToxicity = async (
  userId: string,
  toxicityScore: number
): Promise<void> => {
  try {
    const user = await User.findById(userId);
    if (!user) return;

    // Adjust toxicity score and trust score
    // Every toxic block subtracts trust score
    user.toxicityScore = Math.min(100, user.toxicityScore + Math.round(toxicityScore * 10));
    user.trustScore = Math.max(0, user.trustScore - Math.round(toxicityScore * 15));

    // If trust score goes below 20, we mark user for review or auto-shadow ban
    if (user.trustScore <= 20) {
      user.shadowBanned = true;
    }

    await user.save();
  } catch (error) {
    console.error('Error handling user reputation metrics:', error);
  }
};
