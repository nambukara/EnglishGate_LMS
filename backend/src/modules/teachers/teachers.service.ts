import { teacherRepository } from './teachers.repository';
import { CreateTeacherDto } from './teachers.types';
import { ApiError } from '../../utils/apiError';

export class TeacherService {
  private teacherRepo = teacherRepository;

  public async getAllTeachers() {
    return this.teacherRepo.find();
  }

  public async getTeacherById(id: string) {
    const teacher = await this.teacherRepo.findById(id);
    if (!teacher) {
      throw ApiError.notFound('Teacher profile not found');
    }
    return teacher;
  }

  public async createTeacher(dto: CreateTeacherDto) {
    const existing = await this.teacherRepo.findByTeacherIdNumber(dto.teacherIdNumber);
    if (existing) {
      throw ApiError.conflict('Teacher with this ID number already exists');
    }
    return this.teacherRepo.create(dto as unknown as Parameters<typeof this.teacherRepo.create>[0]);
  }
}

export const teacherService = new TeacherService();

