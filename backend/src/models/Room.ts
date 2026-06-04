import { Schema, model, Document, Types } from 'mongoose';

export interface IRoom extends Document {
  roomId: string;
  type: 'text' | 'video';
  status: 'active' | 'closed';
  participants: Types.ObjectId[];
  startedAt: Date;
  endedAt: Date | null;
  duration: number; // in seconds
  messagesCount: number;
  isReported: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const roomSchema = new Schema<IRoom>(
  {
    roomId: { type: String, required: true, unique: true, index: true },
    type: { type: String, enum: ['text', 'video'], required: true },
    status: { type: String, enum: ['active', 'closed'], default: 'active', index: true },
    participants: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date, default: null },
    duration: { type: Number, default: 0 },
    messagesCount: { type: Number, default: 0 },
    isReported: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const Room = model<IRoom>('Room', roomSchema);
