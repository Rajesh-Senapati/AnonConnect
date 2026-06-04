import { Schema, model, Document, Types } from 'mongoose';

export interface IChatSnippet {
  senderAnonymousId: string;
  text: string;
  timestamp: Date;
}

export interface IReport extends Document {
  reporter: Types.ObjectId;
  reported: Types.ObjectId;
  room: Types.ObjectId;
  reason: 'inappropriate' | 'spam' | 'harassment' | 'other';
  details: string;
  chatSnippet: IChatSnippet[];
  status: 'pending' | 'reviewed' | 'resolved';
  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new Schema<IReport>(
  {
    reporter: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reported: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    reason: {
      type: String,
      enum: ['inappropriate', 'spam', 'harassment', 'other'],
      required: true,
      index: true,
    },
    details: { type: String, default: '' },
    chatSnippet: [
      {
        senderAnonymousId: { type: String, required: true },
        text: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    status: {
      type: String,
      enum: ['pending', 'reviewed', 'resolved'],
      default: 'pending',
      index: true,
    },
  },
  { timestamps: true }
);

export const Report = model<IReport>('Report', reportSchema);
