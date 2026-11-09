import { centerManagerRepository } from './center-managers.repository';
import { CreateCenterManagerDto } from './center-managers.types';
import { ApiError } from '../../utils/apiError';

export class CenterManagerService {
  private centerManagerRepo = centerManagerRepository;

  public async getAllCenterManagers() {
    return this.centerManagerRepo.find();
  }

  public async getCenterManagerById(id: string) {
    const manager = await this.centerManagerRepo.findById(id);
    if (!manager) {
      throw ApiError.notFound('Center manager profile not found');
    }
    return manager;
  }

  public async createCenterManager(dto: CreateCenterManagerDto) {
    const existing = await this.centerManagerRepo.findByBranchCode(dto.branchCode);
    if (existing) {
      throw ApiError.conflict('A manager for this branch code already exists');
    }
    return this.centerManagerRepo.create(dto as unknown as Parameters<typeof this.centerManagerRepo.create>[0]);
  }
}

export const centerManagerService = new CenterManagerService();

