import { BaseRepository } from '../common/base.repository';
import { IStudentDocument, StudentModel } from './students.model';

export class StudentRepository extends BaseRepository<IStudentDocument> {
  constructor() {
    super(StudentModel);
  }

  public async findByStudentIdNumber(studentIdNumber: string): Promise<IStudentDocument | null> {
    return this.findOne({ studentIdNumber });
  }

  public async findByUserId(userId: string): Promise<IStudentDocument | null> {
    return this.findOne({ userId });
  }
}

export const studentRepository = new StudentRepository();

