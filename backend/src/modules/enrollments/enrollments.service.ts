import { enrollmentRepository } from './enrollments.repository';
import { CreateEnrollmentDto } from './enrollments.types';
import { ApiError } from '../../utils/apiError';

export class EnrollmentService {
  private enrollmentRepo = enrollmentRepository;

  public async getAllEnrollments() {
    return this.enrollmentRepo.find();
  }

  public async getEnrollmentById(id: string) {
    const enrollment = await this.enrollmentRepo.findById(id);
    if (!enrollment) {
      throw ApiError.notFound('Enrollment not found');
    }
    return enrollment;
  }

  public async createEnrollment(dto: CreateEnrollmentDto) {
    return this.enrollmentRepo.create(dto as unknown as Parameters<typeof this.enrollmentRepo.create>[0]);
  }
}

export const enrollmentService = new EnrollmentService();

