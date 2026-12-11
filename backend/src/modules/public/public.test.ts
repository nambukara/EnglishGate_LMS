import { publicService } from './public.service';
import { CourseModel } from '../courses/courses.model';
import { UserModel } from '../users/users.model';
import { CenterManagerModel } from '../center-managers/center-managers.model';
import { ContactInquiryModel } from './public.model';

describe('Public Module - Service & Endpoints', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('getPublicCourses', () => {
    it('should query only ACTIVE courses', async () => {
      const mockFind = {
        select: jest.fn().mockReturnThis(),
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([
          {
            _id: '65f1a1111111111111111111',
            title: 'Spoken English Mastery',
            code: 'EG-SPK-01',
            status: 'ACTIVE',
            feeLKR: 7500,
          },
        ]),
      };

      jest.spyOn(CourseModel, 'find').mockReturnValue(mockFind as any);
      jest.spyOn(CourseModel, 'countDocuments').mockResolvedValue(1 as any);

      const result = await publicService.getPublicCourses({ page: 1, limit: 10 });

      expect(CourseModel.find).toHaveBeenCalledWith(expect.objectContaining({ status: 'ACTIVE' }));
      expect(result.courses).toHaveLength(1);
      expect(result.courses[0].id).toBe('65f1a1111111111111111111');
      expect(result.pagination.total).toBe(1);
    });
  });

  describe('getPublicCourseById', () => {
    it('should throw not found when course is not ACTIVE or does not exist', async () => {
      const mockFindOne = {
        select: jest.fn().mockReturnThis(),
        populate: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(null),
      };

      jest.spyOn(CourseModel, 'findOne').mockReturnValue(mockFindOne as any);

      await expect(publicService.getPublicCourseById('non-existent-id')).rejects.toThrow(
        'Course not found or is currently not active'
      );
    });

    it('should return safe public fields when active course exists', async () => {
      const mockFindOne = {
        select: jest.fn().mockReturnThis(),
        populate: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue({
          _id: '65f1a2222222222222222222',
          title: 'IELTS Academic Preparation',
          code: 'EG-IEL-01',
          status: 'ACTIVE',
          feeLKR: 12000,
        }),
      };

      jest.spyOn(CourseModel, 'findOne').mockReturnValue(mockFindOne as any);

      const course = await publicService.getPublicCourseById('65f1a2222222222222222222');
      expect(course.title).toBe('IELTS Academic Preparation');
      expect(course.id).toBe('65f1a2222222222222222222');
    });
  });

  describe('getInstituteInfo', () => {
    it('should return real active course, teacher, and branch counts', async () => {
      jest.spyOn(CourseModel, 'countDocuments').mockResolvedValue(5 as any);
      jest.spyOn(UserModel, 'countDocuments').mockResolvedValue(8 as any);
      jest.spyOn(CenterManagerModel, 'distinct').mockResolvedValue(['COL', 'KDY', 'GMP'] as any);
      jest.spyOn(CenterManagerModel, 'countDocuments').mockResolvedValue(3 as any);

      const info = await publicService.getInstituteInfo();
      expect(info.activeCourses).toBe(5);
      expect(info.activeTeachers).toBe(8);
      expect(info.branchesCount).toBe(3);
    });
  });

  describe('submitContactInquiry', () => {
    it('should save inquiry and return success confirmation', async () => {
      jest.spyOn(ContactInquiryModel, 'create').mockResolvedValue({
        id: 'inq-12345',
        _id: 'inq-12345',
      } as any);

      const result = await publicService.submitContactInquiry({
        fullName: 'Nimal Silva',
        email: 'nimal@gmail.com',
        phoneNumber: '+94771234567',
        subject: 'Course admission inquiry',
        message: 'I would like to inquire about the weekend spoken English batch.',
      });

      expect(ContactInquiryModel.create).toHaveBeenCalled();
      expect(result.id).toBe('inq-12345');
      expect(result.message).toContain('Thank you for reaching out');
    });
  });
});

