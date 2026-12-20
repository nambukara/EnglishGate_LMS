import { studentRepository } from './students.repository';
import { CreateStudentDto } from './students.types';
import { ApiError } from '../../utils/apiError';
import { AuthenticatedUser } from '../../types';

export class StudentService {
  private studentRepo = studentRepository;

  public async getAllStudents(options?: { page?: number; limit?: number }) {
    const limit = Math.min(Math.max(options?.limit || 100, 1), 200);
    const page = Math.max(options?.page || 1, 1);
    return this.studentRepo.find({}, { limit, skip: (page - 1) * limit, sort: { createdAt: -1 } });
  }

  public async getStudentById(id: string, actor?: AuthenticatedUser) {
    const student = await this.studentRepo.findById(id);
    if (!student) {
      throw ApiError.notFound('Student profile not found');
    }
    if (actor && actor.role === 'STUDENT' && student.userId.toString() !== actor.id) {
      throw ApiError.forbidden('You can only access your own student profile.');
    }
    return student;
  }

  public async createStudent(dto: CreateStudentDto) {
    const existing = await this.studentRepo.findByStudentIdNumber(dto.studentIdNumber);
    if (existing) {
      throw ApiError.conflict('Student with this ID number already exists');
    }
    return this.studentRepo.create(dto as unknown as Parameters<typeof this.studentRepo.create>[0]);
  }
}

export const studentService = new StudentService();

