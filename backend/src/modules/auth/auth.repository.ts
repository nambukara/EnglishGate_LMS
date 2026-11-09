import { BaseRepository } from '../common/base.repository';
import { IRefreshTokenDocument, RefreshTokenModel } from './auth.model';

export class AuthRepository extends BaseRepository<IRefreshTokenDocument> {
  constructor() {
    super(RefreshTokenModel);
  }

  public async findByToken(token: string): Promise<IRefreshTokenDocument | null> {
    return this.findOne({ token, revoked: false });
  }

  public async revokeToken(token: string): Promise<IRefreshTokenDocument | null> {
    return this.model.findOneAndUpdate({ token }, { revoked: true }, { new: true }).exec();
  }
}

export const authRepository = new AuthRepository();

