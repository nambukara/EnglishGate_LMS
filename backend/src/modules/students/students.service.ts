import { studentRepository } from './students.repository';
import { CreateStudentDto } from './students.types';
import { ApiError } from '../../utils/apiError';

export class StudentService {
  private studentRepo = studentRepository;

  public async getAllStudents() {
    return this.studentRepo.find();
  }

  public async getStudentById(id: string) {
    const student = await this.studentRepo.findById(id);
    if (!student) {
      throw ApiError.notFound('Student profile not found');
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

