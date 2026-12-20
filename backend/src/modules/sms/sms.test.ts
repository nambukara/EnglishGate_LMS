import { smsController } from './sms.controller';
import { smsService } from '../../services/sms.service';
import { UserModel } from '../users/users.model';
import { CourseModel, CourseAssignmentModel } from '../courses/courses.model';
import { EnrollmentModel } from '../enrollments/enrollments.model';
import { AuditLogModel } from '../audit-logs/audit-logs.model';

describe('SMS Controller - Unit Tests', () => {
  let mockReq: any;
  let mockRes: any;
  let mockNext: any;

  beforeEach(() => {
    mockReq = {
      body: {},
      params: {},
      query: {},
      user: { id: 'admin1', role: 'ADMIN', firstName: 'Admin', lastName: 'User' },
    };
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    mockNext = jest.fn();
  });

  describe('getStatus', () => {
    it('should return gateway status', async () => {
      await smsController.getStatus(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.any(Object),
        })
      );
    });
  });

  describe('getAudienceCount', () => {
    it('should count target users with valid phones', async () => {
      jest.spyOn(UserModel, 'find').mockReturnValueOnce({
        select: jest.fn().mockReturnValueOnce({
          lean: jest.fn().mockReturnValueOnce({
            exec: jest.fn().mockResolvedValueOnce([
              { phoneNumber: '0771234567', role: 'STUDENT' },
              { phoneNumber: '0771234567', role: 'STUDENT' }, // Duplicate
              { phoneNumber: '0719876543', role: 'STUDENT' },
            ]),
          }),
        }),
      } as any);

      mockReq.query = { role: 'STUDENT' };
      await smsController.getAudienceCount(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            totalUsers: 3,
            validPhonesCount: 2,
            role: 'STUDENT',
          }),
        })
      );
    });
  });

  describe('broadcastToUsers', () => {
    it('should throw badRequest if message is empty', async () => {
      mockReq.body = { message: '', targetRole: 'ALL' };
      await smsController.broadcastToUsers(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.stringContaining('SMS message content is required') })
      );
    });

    it('should broadcast SMS to users', async () => {
      mockReq.body = { message: 'Important notice to all users', targetRole: 'ALL' };

      jest.spyOn(UserModel, 'find').mockReturnValueOnce({
        select: jest.fn().mockReturnValueOnce({
          lean: jest.fn().mockReturnValueOnce({
            exec: jest.fn().mockResolvedValueOnce([
              { firstName: 'Alice', lastName: 'Smith', phoneNumber: '0771234567' },
              { firstName: 'Bob', lastName: 'Jones', phoneNumber: '0719876543' },
            ]),
          }),
        }),
      } as any);

      const sendSmsSpy = jest.spyOn(smsService, 'sendSms').mockResolvedValue({
        success: true,
        mock: true,
      });

      await smsController.broadcastToUsers(mockReq, mockRes, mockNext);

      expect(sendSmsSpy).toHaveBeenCalledTimes(2);
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            totalTargeted: 2,
            sentCount: 2,
            failedCount: 0,
          }),
        })
      );
    });
  });

  describe('broadcastToCourseStudents', () => {
    it('should throw notFound if course does not exist', async () => {
      mockReq.params = { courseId: '659999999999999999999999' };
      mockReq.body = { message: 'Lecture rescheduled' };

      jest.spyOn(CourseModel, 'findById').mockResolvedValueOnce(null as any);

      await smsController.broadcastToCourseStudents(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Course not found' })
      );
    });

    it('should broadcast SMS only to active enrolled students of the course', async () => {
      mockReq.params = { courseId: '659999999999999999999991' };
      mockReq.body = { message: 'Tomorrow class starts at 10 AM' };

      jest.spyOn(CourseModel, 'findById').mockResolvedValueOnce({
        _id: '659999999999999999999991',
        title: 'English A1',
        code: 'ENG-A1',
      } as any);

      jest.spyOn(EnrollmentModel, 'find').mockReturnValueOnce({
        populate: jest.fn().mockReturnValueOnce({
          lean: jest.fn().mockReturnValueOnce({
            exec: jest.fn().mockResolvedValueOnce([
              {
                studentId: {
                  _id: 'stu1',
                  userId: 'user1',
                },
              },
            ]),
          }),
        }),
      } as any);

      jest.spyOn(UserModel, 'find').mockReturnValueOnce({
        select: jest.fn().mockReturnValueOnce({
          lean: jest.fn().mockReturnValueOnce({
            exec: jest.fn().mockResolvedValueOnce([
              {
                _id: 'user1',
                firstName: 'Student1',
                lastName: 'Test',
                phoneNumber: '0771234567',
              },
            ]),
          }),
        }),
      } as any);

      const sendSmsSpy = jest.spyOn(smsService, 'sendSms').mockResolvedValue({
        success: true,
        mock: true,
      });

      await smsController.broadcastToCourseStudents(mockReq, mockRes, mockNext);

      expect(sendSmsSpy).toHaveBeenCalledTimes(1);
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            courseTitle: 'English A1',
            totalTargeted: 1,
            sentCount: 1,
          }),
        })
      );
    });
  });
});
