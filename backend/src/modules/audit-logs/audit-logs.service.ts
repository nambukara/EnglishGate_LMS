import mongoose from 'mongoose';
import { AuditLogModel } from './audit-logs.model';
import { CreateAuditLogParams } from './audit-logs.types';

export class AuditLogService {
  /**
   * Log an audit event asynchronously. Never throws or breaks main flow.
   * Strips out any sensitive fields (passwords, tokens).
   */
  public async log(params: CreateAuditLogParams): Promise<void> {
    try {
      if (AuditLogModel.db.readyState !== 1) {
        return; // Skip logging if MongoDB is offline or in disconnected unit test
      }
      const sanitizedMeta = params.metadata ? { ...params.metadata } : {};
      const sensitiveKeys = [
        'password',
        'passwordHash',
        'token',
        'refreshToken',
        'resetToken',
        'mfaToken',
        'otp',
        'secret',
        'apiKey',
        'clientSecret',
        'passcode',
      ];
      for (const key of sensitiveKeys) {
        delete sanitizedMeta[key];
      }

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
    return AuditLogModel.find()
      .sort({ timestamp: -1 })
      .limit(limit)
      .populate('actorId', 'firstName lastName email role')
      .populate('targetUserId', 'firstName lastName email role')
      .exec();
  }
}

export const auditLogService = new AuditLogService();
