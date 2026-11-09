import { BaseRepository } from '../common/base.repository';
import { IEnrollmentDocument, EnrollmentModel } from './enrollments.model';

export class EnrollmentRepository extends BaseRepository<IEnrollmentDocument> {
  constructor() {
    super(EnrollmentModel);
  }

  public async findByStudent(studentId: string): Promise<IEnrollmentDocument[]> {
    return this.find({ studentId });
  }

  public async findByCourse(courseId: string): Promise<IEnrollmentDocument[]> {
    return this.find({ courseId });
  }
}

export const enrollmentRepository = new EnrollmentRepository();

