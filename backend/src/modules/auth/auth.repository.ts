import { BaseRepository } from '../common/base.repository';
import { IRefreshTokenDocument, RefreshTokenModel } from './auth.model';

export class AuthRepository extends BaseRepository<IRefreshTokenDocument> {
  constructor() {
    super(RefreshTokenModel);
  }

  public async findValidToken(token: string): Promise<IRefreshTokenDocument | null> {
    return this.findOne({
      token,
      revoked: false,
      expiresAt: { $gt: new Date() },
    });
  }

  public async revokeToken(token: string): Promise<IRefreshTokenDocument | null> {
    return this.model.findOneAndUpdate({ token }, { revoked: true }, { new: true }).exec();
  }

  public async revokeAllUserTokens(userId: string): Promise<void> {
    await this.model.updateMany({ userId, revoked: false }, { revoked: true }).exec();
  }
}

export const authRepository = new AuthRepository();
