import mongoose, { Schema, Document } from 'mongoose';
import { AuditAction } from './audit-logs.types';

export interface IAuditLogDocument extends Document {
  actorId?: mongoose.Types.ObjectId;
  action: AuditAction;
  targetUserId?: mongoose.Types.ObjectId;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
}

const auditLogSchema = new Schema<IAuditLogDocument>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    action: {
      type: String,
      required: true,
      index: true,
    },
    targetUserId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    metadata: { type: Schema.Types.Mixed },
    ipAddress: { type: String },
    userAgent: { type: String },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  {
    timestamps: false,
    toJSON: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound indexes for searching audit trail
auditLogSchema.index({ action: 1, timestamp: -1 });
auditLogSchema.index({ targetUserId: 1, timestamp: -1 });

export const AuditLogModel = mongoose.model<IAuditLogDocument>('AuditLog', auditLogSchema);
