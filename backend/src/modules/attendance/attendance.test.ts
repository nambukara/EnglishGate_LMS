import { describe, it, expect, jest, afterEach, beforeEach } from '@jest/globals';
import { attendanceService } from './attendance.service';
import { CourseModel, CourseAssignmentModel } from '../courses/courses.model';
import { StudentModel } from '../students/students.model';
import { UserModel } from '../users/users.model';
import { EnrollmentModel } from '../enrollments/enrollments.model';
import { AttendanceModel } from './attendance.model';
import { PaymentModel } from '../payments/payments.model';
import { SubscriptionModel } from '../subscriptions/subscriptions.model';
import { smsService } from '../../services/sms.service';
import mongoose, { Types } from 'mongoose';

describe('Attendance Module - Unit Tests', () => {
  const dummyCourseId = new mongoose.Types.ObjectId().toString();
  const dummyTeacherId = new mongoose.Types.ObjectId().toString();
  const dummyManagerId = new mongoose.Types.ObjectId().toString();
  const dummyStudentUserId = new mongoose.Types.ObjectId().toString();
  const dummyStudentId = new mongoose.Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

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

    it('should trigger parent SMS when student is under 18 and has parentPhone', async () => {
      const mockCourse = {
        _id: dummyCourseId,
        title: 'Beginner English',
        code: 'ENG-101',
        teacherId: new mongoose.Types.ObjectId(dummyTeacherId),
      };
      // Student born 10 years ago (minor, age 10 < 18)
      const minorBirthday = new Date();
      minorBirthday.setFullYear(minorBirthday.getFullYear() - 10);

      const mockUser = {
        _id: new mongoose.Types.ObjectId(dummyStudentUserId),
        firstName: 'Dineth',
        lastName: 'Perera',
        userCode: 'STU-260001',
        birthday: minorBirthday,
      };
      const mockStudent = {
        _id: new mongoose.Types.ObjectId(dummyStudentId),
        userId: mockUser._id,
        parentPhone: '0771234567',
        parentName: 'Gamini Perera',
      };
      const mockEnrollment = {
        _id: new mongoose.Types.ObjectId(),
        status: 'active',
      };
      const todayDate = new Date().toISOString().split('T')[0];
      const mockAttendanceRecord = {
        _id: new mongoose.Types.ObjectId(),
        date: todayDate,
        status: 'PRESENT',
        sessionType: 'PHYSICAL',
        notes: '',
        updatedAt: new Date(),
      };

      jest.spyOn(CourseModel, 'findById').mockResolvedValue(mockCourse as any);
      jest.spyOn(UserModel, 'findOne').mockResolvedValue(mockUser as any);
      jest.spyOn(StudentModel, 'findOne').mockResolvedValue(mockStudent as any);
      jest.spyOn(EnrollmentModel, 'findOne').mockResolvedValue(mockEnrollment as any);
      jest.spyOn(AttendanceModel, 'findOne').mockResolvedValue(null as any);
      jest.spyOn(AttendanceModel, 'findOneAndUpdate').mockResolvedValue(mockAttendanceRecord as any);

      const smsSpy = jest.spyOn(smsService, 'sendParentAttendanceSms').mockResolvedValue({ success: true, mock: true });

      const result = await attendanceService.quickScanAttendance(
        {
          courseId: dummyCourseId,
          studentIdentifier: 'STU-260001',
          date: todayDate,
          status: 'PRESENT',
        },
        { id: dummyTeacherId, role: 'TEACHER' } as any
      );

      // Allow background microtasks to complete
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(result).toBeDefined();
      expect(result.attendance.status).toBe('PRESENT');
      expect(smsSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          recipientPhone: '0771234567',
          studentName: 'Dineth Perera',
          status: 'PRESENT',
        })
      );
    });

    it('should NOT trigger parent SMS when student is 18 or older', async () => {
      const mockCourse = {
        _id: dummyCourseId,
        title: 'Beginner English',
        code: 'ENG-101',
        teacherId: new mongoose.Types.ObjectId(dummyTeacherId),
      };
      // Student born 25 years ago (adult >= 18)
      const adultBirthday = new Date();
      adultBirthday.setFullYear(adultBirthday.getFullYear() - 25);

      const mockUser = {
        _id: new mongoose.Types.ObjectId(dummyStudentUserId),
        firstName: 'Nalaka',
        lastName: 'Silva',
        userCode: 'STU-260002',
        birthday: adultBirthday,
      };
      const mockStudent = {
        _id: new mongoose.Types.ObjectId(dummyStudentId),
        userId: mockUser._id,
        parentPhone: '0771234567',
      };
      const mockEnrollment = {
        _id: new mongoose.Types.ObjectId(),
        status: 'active',
      };
      const todayDate = new Date().toISOString().split('T')[0];
      const mockAttendanceRecord = {
        _id: new mongoose.Types.ObjectId(),
        date: todayDate,
        status: 'PRESENT',
        sessionType: 'PHYSICAL',
        notes: '',
        updatedAt: new Date(),
      };

      jest.spyOn(CourseModel, 'findById').mockResolvedValue(mockCourse as any);
      jest.spyOn(UserModel, 'findOne').mockResolvedValue(mockUser as any);
      jest.spyOn(StudentModel, 'findOne').mockResolvedValue(mockStudent as any);
      jest.spyOn(EnrollmentModel, 'findOne').mockResolvedValue(mockEnrollment as any);
      jest.spyOn(AttendanceModel, 'findOne').mockResolvedValue(null as any);
      jest.spyOn(AttendanceModel, 'findOneAndUpdate').mockResolvedValue(mockAttendanceRecord as any);

      const smsSpy = jest.spyOn(smsService, 'sendParentAttendanceSms').mockResolvedValue({ success: true, mock: true });

      await attendanceService.quickScanAttendance(
        {
          courseId: dummyCourseId,
          studentIdentifier: 'STU-260002',
          date: todayDate,
          status: 'PRESENT',
        },
        { id: dummyTeacherId, role: 'TEACHER' } as any
      );

      // Allow background microtasks to complete
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(smsSpy).not.toHaveBeenCalled();
    });
  });

  describe('markCourseAttendance', () => {
    it('should validate access and record bulk attendance operations', async () => {
      const mockCourse = {
        _id: new Types.ObjectId(dummyCourseId),
        title: 'Intermediate English',
        code: 'ENG-201',
        teacherId: new Types.ObjectId(dummyTeacherId),
        deliveryMode: 'PHYSICAL',
      };
      const mockStudentDoc = {
        _id: new Types.ObjectId(dummyStudentId),
        userId: new Types.ObjectId(dummyStudentUserId),
        studentIdNumber: 'STU-260003',
      };

      jest.spyOn(CourseModel, 'findById').mockResolvedValue(mockCourse as any);
      jest.spyOn(StudentModel, 'findById').mockResolvedValue(mockStudentDoc as any);
      jest.spyOn(UserModel, 'findById').mockResolvedValue(null as any);
      jest.spyOn(AttendanceModel, 'bulkWrite').mockResolvedValue({} as any);

      const todayDate = new Date().toISOString().split('T')[0];
      // Mock getCourseAttendanceSheet called by markCourseAttendance
      const sheetSpy = jest.spyOn(attendanceService, 'getCourseAttendanceSheet').mockResolvedValue({
        course: {
          id: dummyCourseId,
          title: 'Intermediate English',
          code: 'ENG-201',
          deliveryMode: 'PHYSICAL',
        },
        date: todayDate,
        sessionType: 'PHYSICAL',
        stats: {
          totalEnrolled: 1,
          totalMarked: 1,
          presentCount: 1,
          absentCount: 0,
          lateCount: 0,
          excusedCount: 0,
          attendanceRate: 100,
          paidCount: 1,
          unpaidCount: 0,
        },
        students: [],
      } as any);

      const result = await attendanceService.markCourseAttendance(
        {
          courseId: dummyCourseId,
          date: todayDate,
          sessionType: 'PHYSICAL',
          records: [
            {
              studentId: dummyStudentId,
              status: 'PRESENT',
              notes: 'Punctual arrival',
            },
          ],
        },
        { id: dummyTeacherId, role: 'TEACHER' } as any
      );

      // Allow background microtasks to complete
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(sheetSpy).toHaveBeenCalledWith(dummyCourseId, todayDate, expect.anything());
      expect(result).toBeDefined();
      expect(result.stats.presentCount).toBe(1);
    });
  });

  describe('getCourseAttendanceHistory', () => {
    it('should throw forbidden if Teacher attempts to access historical attendance summary', async () => {
      await expect(
        attendanceService.getCourseAttendanceHistory(dummyCourseId, {
          id: dummyTeacherId,
          role: 'TEACHER',
        } as any)
      ).rejects.toThrow('Only Admin and Center Manager can view past attendance history');
    });

    it('should allow Admin to retrieve aggregated historical attendance sessions', async () => {
      const mockCourse = {
        _id: new Types.ObjectId(dummyCourseId),
        title: 'English A1',
      };
      jest.spyOn(CourseModel, 'findById').mockResolvedValue(mockCourse as any);

      const mockEnrollmentRepo = (attendanceService as any).enrollmentRepo;
      jest.spyOn(mockEnrollmentRepo, 'findByCourse').mockResolvedValue([
        { status: 'active' },
        { status: 'active' },
      ]);

      const mockAggregate = [
        {
          _id: '2026-11-28',
          sessionType: 'PHYSICAL',
          presentCount: 2,
          absentCount: 0,
          lateCount: 0,
          excusedCount: 0,
          totalMarked: 2,
          lastMarkedBy: null,
          lastMarkedAt: new Date(),
        },
      ];
      jest.spyOn(AttendanceModel, 'aggregate').mockResolvedValue(mockAggregate as any);
      jest.spyOn(UserModel, 'find').mockReturnValue({
        select: jest.fn<any>().mockResolvedValue([]),
      } as any);

      const history = await attendanceService.getCourseAttendanceHistory(dummyCourseId, {
        id: dummyManagerId,
        role: 'ADMIN',
      } as any);

      expect(Array.isArray(history)).toBe(true);
      expect(history.length).toBe(1);
      expect(history[0].date).toBe('2026-11-28');
      expect(history[0].attendanceRate).toBe(100);
    });
  });

  describe('getStudentAttendance', () => {
    it('should throw badRequest if student user ID format is invalid', async () => {
      await expect(attendanceService.getStudentAttendance('invalid-mongo-id')).rejects.toThrow(
        'Invalid student user ID'
      );
    });

    it('should return attendance records and calculated attendance rate for valid student', async () => {
      const mockCourseId = new Types.ObjectId();
      const mockRecords = [
        {
          _id: new Types.ObjectId(),
          courseId: {
            _id: mockCourseId,
            title: 'English A1',
            code: 'ENG-101',
            deliveryMode: 'PHYSICAL',
          },
          status: 'PRESENT',
          date: '2026-11-28',
          sessionType: 'PHYSICAL',
          notes: 'Good',
          updatedAt: new Date(),
        },
        {
          _id: new Types.ObjectId(),
          courseId: {
            _id: mockCourseId,
            title: 'English A1',
            code: 'ENG-101',
            deliveryMode: 'PHYSICAL',
          },
          status: 'PRESENT',
          date: '2026-11-27',
          sessionType: 'PHYSICAL',
          notes: '',
          updatedAt: new Date(),
        },
        {
          _id: new Types.ObjectId(),
          courseId: {
            _id: mockCourseId,
            title: 'English A1',
            code: 'ENG-101',
            deliveryMode: 'PHYSICAL',
          },
          status: 'LATE',
          date: '2026-11-26',
          sessionType: 'PHYSICAL',
          notes: 'Late 10m',
          updatedAt: new Date(),
        },
        {
          _id: new Types.ObjectId(),
          courseId: {
            _id: mockCourseId,
            title: 'English A1',
            code: 'ENG-101',
            deliveryMode: 'PHYSICAL',
          },
          status: 'ABSENT',
          date: '2026-11-25',
          sessionType: 'PHYSICAL',
          notes: 'Sick',
          updatedAt: new Date(),
        },
      ];

      jest.spyOn(AttendanceModel, 'find').mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        exec: jest.fn<any>().mockResolvedValue(mockRecords),
      } as any);

      const result = await attendanceService.getStudentAttendance(dummyStudentUserId);

      expect(result).toBeDefined();
      expect(result.summary.totalSessions).toBe(4);
      expect(result.summary.presentCount).toBe(2);
      expect(result.summary.lateCount).toBe(1);
      expect(result.summary.absentCount).toBe(1);
      // (2 present + 1 late) / 4 = 75%
      expect(result.summary.attendanceRate).toBe(75);
      expect(result.records.length).toBe(4);
      expect(result.records[0].courseTitle).toBe('English A1');
    });
  });
});
