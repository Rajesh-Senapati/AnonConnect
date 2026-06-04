import { Schema, model, Document } from 'mongoose';

export interface IUser extends Document {
  anonymousId: string;
  username: string;
  role: 'user';
  socketId: string | null;
  interests: string[];
  language: string;
  country: string;
  timezone: string;
  trustScore: number;
  positiveInteractions: number;
  toxicityScore: number;
  isBanned: boolean;
  shadowBanned: boolean;
  isOnline: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    anonymousId: { type: String, required: true, unique: true, index: true },
    username: { type: String, required: true, default: 'Stranger' },
    role: { type: String, enum: ['user'], default: 'user' },
    socketId: { type: String, default: null, index: true },
    interests: { type: [String], default: [], index: true },
    language: { type: String, default: 'en', index: true },
    country: { type: String, default: 'unknown' },
    timezone: { type: String, default: 'UTC' },
    trustScore: { type: Number, default: 100, min: 0, max: 100 },
    positiveInteractions: { type: Number, default: 0 },
    toxicityScore: { type: Number, default: 0 },
    isBanned: { type: Boolean, default: false, index: true },
    shadowBanned: { type: Boolean, default: false, index: true },
    isOnline: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const User = model<IUser>('User', userSchema);
