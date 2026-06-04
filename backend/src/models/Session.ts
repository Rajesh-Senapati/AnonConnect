import { Schema, model, Document, Types } from 'mongoose';

export interface ISession extends Document {
  token: string;
  deviceFingerprint: string;
  user: Types.ObjectId;
  ipAddress: string;
  userAgent: string;
  expiresAt: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const sessionSchema = new Schema<ISession>(
  {
    token: { type: String, required: true, unique: true, index: true },
    deviceFingerprint: { type: String, required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ipAddress: { type: String, required: true },
    userAgent: { type: String, default: '' },
    expiresAt: { type: Date, required: true, index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

// Auto-delete expired sessions from DB using TTL index
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Session = model<ISession>('Session', sessionSchema);
