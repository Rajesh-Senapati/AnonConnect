import { Schema, model, Document, Types } from 'mongoose';

export interface IBan extends Document {
  ipAddress: string;
  deviceFingerprint: string;
  reason: string;
  expiresAt: Date;
  bannedBy: Types.ObjectId | null; // Null if auto-banned by AI system
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const banSchema = new Schema<IBan>(
  {
    ipAddress: { type: String, index: true },
    deviceFingerprint: { type: String, index: true },
    reason: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: true },
    bannedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const Ban = model<IBan>('Ban', banSchema);
