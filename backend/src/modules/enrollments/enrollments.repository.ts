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
    return this.model
      .find({ courseId })
      .populate({
        path: 'studentId',
        populate: {
          path: 'userId',
          select: 'firstName lastName email phoneNumber userCode profileImage status',
        },
      })
      .populate('userId', 'firstName lastName email phoneNumber userCode profileImage status')
      .populate('enrolledBy', 'firstName lastName userCode')
      .sort({ createdAt: -1 })
      .exec();
  }

  public async findByUser(userId: string): Promise<IEnrollmentDocument[]> {
    return this.model
      .find({ userId, status: 'active' })
      .populate({
        path: 'courseId',
        populate: {
          path: 'teacherId',
          select: 'firstName lastName email profileImage userCode',
        },
      })
      .sort({ createdAt: -1 })
      .exec();
  }

  public async findByStudentIdActive(studentId: string): Promise<IEnrollmentDocument[]> {
    return this.model
      .find({ studentId, status: 'active' })
      .populate({
        path: 'courseId',
        populate: {
          path: 'teacherId',
          select: 'firstName lastName email profileImage userCode',
        },
      })
      .sort({ createdAt: -1 })
      .exec();
  }

  public async findExisting(courseId: string, studentId: string): Promise<IEnrollmentDocument | null> {
    return this.model.findOne({ courseId, studentId }).exec();
  }
}

export const enrollmentRepository = new EnrollmentRepository();
