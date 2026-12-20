import { BaseRepository } from '../common/base.repository';
import { IRefreshTokenDocument, RefreshTokenModel } from './auth.model';
import { hashToken } from '../../utils/crypto';

export class AuthRepository extends BaseRepository<IRefreshTokenDocument> {
  constructor() {
    super(RefreshTokenModel);
  }

  public async findValidToken(rawToken: string): Promise<IRefreshTokenDocument | null> {
    const hashed = hashToken(rawToken);
    return this.findOne({
      token: { $in: [hashed, rawToken] },
      revoked: false,
      expiresAt: { $gt: new Date() },
    });
  }

  /**
   * Atomically find and revoke a valid refresh token to prevent concurrent rotation race conditions.
   */
  public async consumeValidToken(rawToken: string): Promise<IRefreshTokenDocument | null> {
    const hashed = hashToken(rawToken);
    return this.model
      .findOneAndUpdate(
        {
          token: { $in: [hashed, rawToken] },
          revoked: false,
          expiresAt: { $gt: new Date() },
        },
        { $set: { revoked: true } },
        { new: false }
      )
      .exec();
  }

  public async findAnyByRawToken(rawToken: string): Promise<IRefreshTokenDocument | null> {
    const hashed = hashToken(rawToken);
    return this.findOne({ token: { $in: [hashed, rawToken] } });
  }

  public async revokeToken(rawToken: string): Promise<IRefreshTokenDocument | null> {
    const hashed = hashToken(rawToken);
    return this.model
      .findOneAndUpdate({ token: { $in: [hashed, rawToken] } }, { revoked: true }, { new: true })
      .exec();
  }

  public async revokeAllUserTokens(userId: string): Promise<void> {
    await this.model.updateMany({ userId, revoked: false }, { revoked: true }).exec();
  }
}

export const authRepository = new AuthRepository();
