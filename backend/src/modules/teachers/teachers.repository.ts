import { BaseRepository } from '../common/base.repository';
import { ITeacherDocument, TeacherModel } from './teachers.model';

export class TeacherRepository extends BaseRepository<ITeacherDocument> {
  constructor() {
    super(TeacherModel);
  }

  public async findByTeacherIdNumber(teacherIdNumber: string): Promise<ITeacherDocument | null> {
    return this.findOne({ teacherIdNumber });
  }

  public async findByUserId(userId: string): Promise<ITeacherDocument | null> {
    return this.findOne({ userId });
  }
}

export const teacherRepository = new TeacherRepository();

