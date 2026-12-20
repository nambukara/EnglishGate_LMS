import mongoose from 'mongoose';
import { AuditLogModel } from './audit-logs.model';
import { CreateAuditLogParams } from './audit-logs.types';

const SENSITIVE_KEY_PATTERNS = [
  'password',
  'token',
  'otp',
  'secret',
  'apikey',
  'passcode',
  'authorization',
  'cookie',
];

function redactMetadata(value: unknown, depth = 0): unknown {
  if (depth > 5 || value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactMetadata(item, depth + 1));
  }
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    const lowerKey = key.toLowerCase();
    if (SENSITIVE_KEY_PATTERNS.some((pattern) => lowerKey.includes(pattern))) {
      continue;
    }
    clean[key] = redactMetadata(val, depth + 1);
  }
  return clean;
}

export class AuditLogService {
  /**
   * Log an audit event asynchronously. Never throws or breaks main flow.
   * Recursively strips out any sensitive fields (passwords, tokens, OTPs, secrets).
   */
  public async log(params: CreateAuditLogParams): Promise<void> {
    try {
      if (AuditLogModel.db.readyState !== 1) {
        return; // Skip logging if MongoDB is offline or in disconnected unit test
      }
      const sanitizedMeta = params.metadata
        ? (redactMetadata(params.metadata) as Record<string, unknown>)
        : {};

      await AuditLogModel.create({
        actorId: params.actorId ? new mongoose.Types.ObjectId(params.actorId) : undefined,
        action: params.action,
        targetUserId: params.targetUserId ? new mongoose.Types.ObjectId(params.targetUserId) : undefined,
        metadata: sanitizedMeta,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
        timestamp: new Date(),
      });
    } catch (err) {
      console.error('⚠️ Failed to write audit log:', err);
    }
  }

  public async getRecentLogs(limit = 50) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    return AuditLogModel.find()
      .sort({ timestamp: -1 })
      .limit(safeLimit)
      .populate('actorId', 'firstName lastName email role')
      .populate('targetUserId', 'firstName lastName email role')
      .exec();
  }
}

export const auditLogService = new AuditLogService();
