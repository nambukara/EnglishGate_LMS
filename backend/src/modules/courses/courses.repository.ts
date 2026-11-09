import { BaseRepository } from '../common/base.repository';
import { ICourseDocument, CourseModel } from './courses.model';

export class CourseRepository extends BaseRepository<ICourseDocument> {
  constructor() {
    super(CourseModel);
  }

  public async findByCode(code: string): Promise<ICourseDocument | null> {
    return this.findOne({ code: code.toUpperCase() });
  }

  public async findActive(): Promise<ICourseDocument[]> {
    return this.find({ isActive: true });
  }
}

export const courseRepository = new CourseRepository();

