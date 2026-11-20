import { attendanceService } from './attendance.service';
import { CourseModel, CourseAssignmentModel } from '../courses/courses.model';
import { StudentModel } from '../students/students.model';
import { UserModel } from '../users/users.model';
import { EnrollmentModel } from '../enrollments/enrollments.model';
import mongoose from 'mongoose';

describe('Attendance Module - Unit Tests', () => {
  const dummyCourseId = new mongoose.Types.ObjectId().toString();
  const dummyTeacherId = new mongoose.Types.ObjectId().toString();
  const dummyManagerId = new mongoose.Types.ObjectId().toString();
  const dummyStudentUserId = new mongoose.Types.ObjectId().toString();
  const dummyStudentId = new mongoose.Types.ObjectId().toString();

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should define attendanceService with all required methods', () => {
    expect(attendanceService).toBeDefined();
    expect(typeof attendanceService.validateCourseAccess).toBe('function');
    expect(typeof attendanceService.markCourseAttendance).toBe('function');
    expect(typeof attendanceService.quickScanAttendance).toBe('function');
    expect(typeof attendanceService.getCourseAttendanceSheet).toBe('function');
    expect(typeof attendanceService.getCourseAttendanceHistory).toBe('function');
    expect(typeof attendanceService.getStudentAttendance).toBe('function');
  });

  describe('validateCourseAccess', () => {
    it('should throw badRequest if courseId format is invalid', async () => {
      await expect(
        attendanceService.validateCourseAccess('invalid-id', {
          id: dummyTeacherId,
          role: 'TEACHER',
        } as any)
      ).rejects.toThrow('Invalid course ID format');
    });

    it('should throw notFound if course does not exist', async () => {
      jest.spyOn(CourseModel, 'findById').mockResolvedValue(null as any);

      await expect(
        attendanceService.validateCourseAccess(dummyCourseId, {
          id: dummyTeacherId,
          role: 'TEACHER',
        } as any)
      ).rejects.toThrow('Course not found');
    });

    it('should allow Center Manager and Admin access to any course', async () => {
      const mockCourse = { _id: dummyCourseId, title: 'English A1' };
      jest.spyOn(CourseModel, 'findById').mockResolvedValue(mockCourse as any);

      const course = await attendanceService.validateCourseAccess(dummyCourseId, {
        id: dummyManagerId,
        role: 'CENTER_MANAGER',
      } as any);

      expect(course).toBeDefined();
    });

    it('should throw forbidden if Teacher is not assigned to the course', async () => {
      const mockCourse = {
        _id: dummyCourseId,
        teacherId: new mongoose.Types.ObjectId(), // different teacher
      };
      jest.spyOn(CourseModel, 'findById').mockResolvedValue(mockCourse as any);
      jest.spyOn(CourseAssignmentModel, 'findOne').mockResolvedValue(null as any);

      await expect(
        attendanceService.validateCourseAccess(dummyCourseId, {
          id: dummyTeacherId,
          role: 'TEACHER',
        } as any)
      ).rejects.toThrow('You are not authorized to manage attendance for this course');
    });

    it('should allow Teacher access if directly assigned to the course', async () => {
      const mockCourse = {
        _id: dummyCourseId,
        teacherId: new mongoose.Types.ObjectId(dummyTeacherId),
      };
      jest.spyOn(CourseModel, 'findById').mockResolvedValue(mockCourse as any);

      const course = await attendanceService.validateCourseAccess(dummyCourseId, {
        id: dummyTeacherId,
        role: 'TEACHER',
      } as any);

      expect(course).toBeDefined();
    });
  });

  describe('quickScanAttendance', () => {
    it('should throw notFound if identifier does not match any student', async () => {
      const mockCourse = {
        _id: dummyCourseId,
        code: 'ENG-101',
        teacherId: new mongoose.Types.ObjectId(dummyTeacherId),
      };
      jest.spyOn(CourseModel, 'findById').mockResolvedValue(mockCourse as any);
      jest.spyOn(UserModel, 'findOne').mockResolvedValue(null as any);
      jest.spyOn(StudentModel, 'findOne').mockResolvedValue(null as any);
      jest.spyOn(StudentModel, 'findById').mockResolvedValue(null as any);
      jest.spyOn(UserModel, 'findById').mockResolvedValue(null as any);

      await expect(
        attendanceService.quickScanAttendance(
          {
            courseId: dummyCourseId,
            studentIdentifier: 'NONEXISTENT-ID',
          },
          { id: dummyTeacherId, role: 'TEACHER' } as any
        )
      ).rejects.toThrow('No student found matching identifier');
    });

    it('should throw badRequest if student is not actively enrolled in the course', async () => {
      const mockCourse = {
        _id: dummyCourseId,
        code: 'ENG-101',
        teacherId: new mongoose.Types.ObjectId(dummyTeacherId),
      };
      const mockUser = {
        _id: new mongoose.Types.ObjectId(dummyStudentUserId),
        firstName: 'Kasun',
        lastName: 'Perera',
        userCode: 'EG-STU-999',
      };
      const mockStudent = {
        _id: new mongoose.Types.ObjectId(dummyStudentId),
        userId: mockUser._id,
      };

      jest.spyOn(CourseModel, 'findById').mockResolvedValue(mockCourse as any);
      jest.spyOn(UserModel, 'findOne').mockResolvedValue(mockUser as any);
      jest.spyOn(StudentModel, 'findOne').mockResolvedValue(mockStudent as any);
      jest.spyOn(EnrollmentModel, 'findOne').mockResolvedValue(null as any); // Not enrolled

      await expect(
        attendanceService.quickScanAttendance(
          {
            courseId: dummyCourseId,
            studentIdentifier: 'EG-STU-999',
          },
          { id: dummyTeacherId, role: 'TEACHER' } as any
        )
      ).rejects.toThrow('is not actively enrolled in this course');
    });
  });
});
