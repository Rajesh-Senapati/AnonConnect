import { Schema, model, Document, Types } from 'mongoose';

export interface IReaction {
  user: Types.ObjectId;
  emoji: string;
}

export interface IMessage extends Document {
  room: Types.ObjectId;
  sender: Types.ObjectId;
  senderAnonymousId: string;
  text: string;
  translatedText: Map<string, string>; // Language Code -> Translated Text
  reactions: IReaction[];
  toxicityFlag: boolean;
  toxicityDetails: string;
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    senderAnonymousId: { type: String, required: true },
    text: { type: String, required: true },
    translatedText: { type: Map, of: String, default: {} },
    reactions: [
      {
        user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        emoji: { type: String, required: true },
      },
    ],
    toxicityFlag: { type: Boolean, default: false, index: true },
    toxicityDetails: { type: String, default: '' },
  },
  { timestamps: true }
);

// We can add a TTL index for messages to auto-expire them after 24 hours for user privacy,
// EXCEPT when the room has been flagged or reported. However, since the database is small,
// we can also run programmatic cleanup or simple TTL. Let's make it 1 day TTL.
// For production, privacy is critical, so we auto-delete message docs after 24 hours.
messageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 86400 });

export const Message = model<IMessage>('Message', messageSchema);
