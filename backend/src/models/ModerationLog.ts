import { Schema, model, Document, Types } from 'mongoose';

export interface IModerationLog extends Document {
  admin: Types.ObjectId | null; // Null if automated system action
  action: 'ban' | 'shadow_ban' | 'unban' | 'dismiss_report' | 'resolve_report';
  targetUser: Types.ObjectId | null;
  reason: string;
  details: string;
  createdAt: Date;
}

const moderationLogSchema = new Schema<IModerationLog>(
  {
    admin: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    action: {
      type: String,
      enum: ['ban', 'shadow_ban', 'unban', 'dismiss_report', 'resolve_report'],
      required: true,
      index: true,
    },
    targetUser: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    reason: { type: String, required: true },
    details: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false } // We don't need updatedAt, just timestamps at creation.
);

export const ModerationLog = model<IModerationLog>('ModerationLog', moderationLogSchema);
