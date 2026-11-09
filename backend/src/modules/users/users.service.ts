import { userRepository } from './users.repository';
import { CreateUserDto, UpdateUserDto } from './users.types';
import { ApiError } from '../../utils/apiError';

export class UserService {
  private userRepo = userRepository;

  public async getAllUsers() {
    return this.userRepo.find();
  }

  public async getUserById(id: string) {
    const user = await this.userRepo.findById(id);
    if (!user) {
      throw ApiError.notFound(`User with id ${id} not found`);
    }
    return user;
  }

  public async createUser(data: CreateUserDto) {
    const existing = await this.userRepo.findByEmail(data.email);
    if (existing) {
      throw ApiError.conflict('A user with this email already exists');
    }
    // Password hashing to be implemented in auth/security phase
    return this.userRepo.create({
      ...data,
      passwordHash: 'dummy_hash_for_foundation',
    });
  }

  public async updateUser(id: string, data: UpdateUserDto) {
    const updated = await this.userRepo.update(id, data);
    if (!updated) {
      throw ApiError.notFound(`User with id ${id} not found`);
    }
    return updated;
  }

  public async deleteUser(id: string) {
    const deleted = await this.userRepo.delete(id);
    if (!deleted) {
      throw ApiError.notFound(`User with id ${id} not found`);
    }
    return { id, deleted: true };
  }
}

export const userService = new UserService();

