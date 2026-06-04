import { Schema, model, Document } from 'mongoose';

export interface IAnalytics extends Document {
  timestamp: Date;
  activeUsers: number;
  activeRooms: number;
  queueSize: number;
  matchSuccessRate: number;
  averageSessionDuration: number;
  reportsCount: number;
  bansCount: number;
}

const analyticsSchema = new Schema<IAnalytics>(
  {
    timestamp: { type: Date, required: true, default: Date.now, index: true },
    activeUsers: { type: Number, default: 0 },
    activeRooms: { type: Number, default: 0 },
    queueSize: { type: Number, default: 0 },
    matchSuccessRate: { type: Number, default: 0 },
    averageSessionDuration: { type: Number, default: 0 },
    reportsCount: { type: Number, default: 0 },
    bansCount: { type: Number, default: 0 },
  },
  { timestamps: false }
);

export const Analytics = model<IAnalytics>('Analytics', analyticsSchema);
