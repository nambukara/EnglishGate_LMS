import { BaseRepository } from '../common/base.repository';
import { IUserDocument, UserModel } from './users.model';

export class UserRepository extends BaseRepository<IUserDocument> {
  constructor() {
    super(UserModel);
  }

  public async findByEmail(email: string): Promise<IUserDocument | null> {
    return this.findOne({ email: email.toLowerCase() });
  }

  public async findActive(): Promise<IUserDocument[]> {
    return this.find({ isActive: true });
  }
}

export const userRepository = new UserRepository();

