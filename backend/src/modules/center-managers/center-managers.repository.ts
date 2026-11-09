import { BaseRepository } from '../common/base.repository';
import { ICenterManagerDocument, CenterManagerModel } from './center-managers.model';

export class CenterManagerRepository extends BaseRepository<ICenterManagerDocument> {
  constructor() {
    super(CenterManagerModel);
  }

  public async findByBranchCode(branchCode: string): Promise<ICenterManagerDocument | null> {
    return this.findOne({ branchCode: branchCode.toUpperCase() });
  }

  public async findByUserId(userId: string): Promise<ICenterManagerDocument | null> {
    return this.findOne({ userId });
  }
}

export const centerManagerRepository = new CenterManagerRepository();

