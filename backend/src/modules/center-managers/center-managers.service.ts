import { centerManagerRepository } from './center-managers.repository';
import { CreateCenterManagerDto } from './center-managers.types';
import { ApiError } from '../../utils/apiError';
import { AuthenticatedUser } from '../../types';

export class CenterManagerService {
  private centerManagerRepo = centerManagerRepository;

  public async getAllCenterManagers(options?: { page?: number; limit?: number }) {
    const limit = Math.min(Math.max(options?.limit || 100, 1), 200);
    const page = Math.max(options?.page || 1, 1);
    return this.centerManagerRepo.find({}, { limit, skip: (page - 1) * limit, sort: { createdAt: -1 } });
  }

  public async getCenterManagerById(id: string, actor?: AuthenticatedUser) {
    const manager = await this.centerManagerRepo.findById(id);
    if (!manager) {
      throw ApiError.notFound('Center manager profile not found');
    }
    if (actor && actor.role === 'CENTER_MANAGER' && manager.userId.toString() !== actor.id) {
      throw ApiError.forbidden('You can only access your own center manager profile.');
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

