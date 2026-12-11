import { teacherService, generateSlug } from './teachers.service';
import { TeacherModel } from './teachers.model';
import { UserModel } from '../users/users.model';
import { CourseModel, CourseAssignmentModel } from '../courses/courses.model';
import { Types } from 'mongoose';

describe('Teachers Module - Public & Admin Profile Tests', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('generateSlug', () => {
    it('should generate lowercase alphanumeric hyphens slug', () => {
      expect(generateSlug('Sarah Perera')).toBe('sarah-perera');
      expect(generateSlug('Dr. John Silva, Ph.D.')).toBe('dr-john-silva-phd');
      expect(generateSlug('  Multiple   Spaces & Special Characters!  ')).toBe('multiple-spaces-special-characters');
    });
  });

  describe('getPublicTeachers', () => {
    it('should return only active and publicly visible teachers with safe DTO', async () => {
      const mockTeacherId = new Types.ObjectId();
      const mockUserId = new Types.ObjectId();

      const mockTeacherDoc = {
        _id: mockTeacherId,
        id: mockTeacherId.toString(),
        userId: {
          _id: mockUserId,
          id: mockUserId.toString(),
          firstName: 'Sarah',
          lastName: 'Perera',
          email: 'sarah@englishgate.lk',
          phoneNumber: '+94771234567',
          userCode: 'TCH-001',
          status: 'ACTIVE',
          profileImage: '/images/sarah.jpg',
        },
        specialization: ['IELTS Preparation', 'Spoken English'],
        bio: 'Senior English Lecturer with 10 years experience.',
        qualifications: ['BA in English', 'CELTA'],
        experienceYears: 10,
        slug: 'sarah-perera',
        isPublic: true,
        isFeatured: true,
        showContactNumber: false, // Must not expose phone!
        socialLinks: { linkedin: 'https://linkedin.com/in/sarah' },
      };

      jest.spyOn(TeacherModel, 'find').mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([mockTeacherDoc]),
      } as any);

      jest.spyOn(CourseModel, 'find').mockReturnValue({
        distinct: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([new Types.ObjectId()]),
        }),
      } as any);

      jest.spyOn(CourseAssignmentModel, 'find').mockReturnValue({
        distinct: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([]),
        }),
      } as any);

      const result = await teacherService.getPublicTeachers({ page: 1, limit: 10 });

      expect(result.teachers).toHaveLength(1);
      const teacher = result.teachers[0];
      expect(teacher.name).toBe('Sarah Perera');
      expect(teacher.slug).toBe('sarah-perera');
      expect(teacher.isFeatured).toBe(true);
      expect(teacher.specialization).toContain('IELTS Preparation');
      // Verify security: Phone number MUST NOT be exposed when showContactNumber is false
      expect(teacher.showContactNumber).toBe(false);
      expect(teacher.phoneNumber).toBeUndefined();
    });

    it('should expose phone number ONLY when showContactNumber is true', async () => {
      const mockTeacherDoc = {
        _id: new Types.ObjectId(),
        userId: {
          _id: new Types.ObjectId(),
          firstName: 'Kasun',
          lastName: 'Dias',
          phoneNumber: '+94779998888',
          status: 'ACTIVE',
        },
        specialization: ['Grammar'],
        bio: 'Grammar specialist',
        slug: 'kasun-dias',
        isPublic: true,
        showContactNumber: true,
        publicContactNumber: '+94770001111',
      };

      jest.spyOn(TeacherModel, 'find').mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([mockTeacherDoc]),
      } as any);

      jest.spyOn(CourseModel, 'find').mockReturnValue({
        distinct: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([]),
        }),
      } as any);
      jest.spyOn(CourseAssignmentModel, 'find').mockReturnValue({
        distinct: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([]),
        }),
      } as any);

      const result = await teacherService.getPublicTeachers({ page: 1, limit: 10 });
      expect(result.teachers[0].showContactNumber).toBe(true);
      expect(result.teachers[0].phoneNumber).toBe('+94770001111');
    });
  });

  describe('getPublicTeacherBySlug', () => {
    it('should throw 404 when teacher profile is not public', async () => {
      const mockTeacher = {
        _id: new Types.ObjectId(),
        userId: new Types.ObjectId(),
        isPublic: false, // Unpublished!
        slug: 'private-teacher',
      };
      const mockUser = {
        _id: mockTeacher.userId,
        status: 'ACTIVE',
        role: 'TEACHER',
      };

      jest.spyOn(teacherService, 'resolveTeacherAndUser').mockResolvedValue({
        teacher: mockTeacher as any,
        user: mockUser as any,
      });

      await expect(teacherService.getPublicTeacherBySlug('private-teacher')).rejects.toThrow(
        /not publicly available/i
      );
    });

    it('should retrieve public teacher along with active assigned courses', async () => {
      const mockTeacherId = new Types.ObjectId();
      const mockUserId = new Types.ObjectId();
      const mockCourseId = new Types.ObjectId();

      const mockTeacher = {
        _id: mockTeacherId,
        id: mockTeacherId.toString(),
        userId: mockUserId,
        slug: 'sarah-perera',
        isPublic: true,
        isFeatured: true,
        specialization: ['IELTS'],
        bio: 'Expert IELTS mentor',
        qualifications: ['MA TESL'],
        experienceYears: 8,
        socialLinks: {},
      };

      const mockUser = {
        _id: mockUserId,
        id: mockUserId.toString(),
        firstName: 'Sarah',
        lastName: 'Perera',
        userCode: 'TCH-001',
        status: 'ACTIVE',
        role: 'TEACHER',
      };

      jest.spyOn(teacherService, 'resolveTeacherAndUser').mockResolvedValue({
        teacher: mockTeacher as any,
        user: mockUser as any,
      });

      // Mock assigned active courses
      const mockCourse = {
        _id: mockCourseId,
        id: mockCourseId.toString(),
        title: 'IELTS Band 8+ Intensive Workshop',
        code: 'EG-IELTS-01',
        description: 'Comprehensive preparation for academic IELTS.',
        category: 'IELTS Preparation',
        deliveryMode: 'ONLINE',
        feeLKR: 12500,
        status: 'ACTIVE',
        isActive: true,
      };

      jest.spyOn(CourseModel, 'find').mockReturnValue({
        select: jest.fn().mockReturnThis(),
        lean: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([mockCourse]),
      } as any);

      jest.spyOn(CourseAssignmentModel, 'find').mockReturnValue({
        distinct: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([]),
        }),
      } as any);

      jest.spyOn(TeacherModel, 'find').mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([]),
      } as any);

      const result = await teacherService.getPublicTeacherBySlug('sarah-perera');

      expect(result.teacher.name).toBe('Sarah Perera');
      expect(result.courses).toHaveLength(1);
      expect(result.courses[0].title).toBe('IELTS Band 8+ Intensive Workshop');
      expect(result.courses[0].deliveryMode).toBe('ONLINE');
    });
  });

  describe('updateTeacherProfile (Admin)', () => {
    it('should update profile fields and sync profileImage to UserModel', async () => {
      const mockTeacherId = new Types.ObjectId();
      const mockUserId = new Types.ObjectId();

      const mockTeacher = {
        _id: mockTeacherId,
        userId: mockUserId,
        slug: 'sarah-perera',
      };

      const mockUser = {
        _id: mockUserId,
        firstName: 'Sarah',
        lastName: 'Perera',
        userCode: 'TCH-001',
        role: 'TEACHER',
      };

      jest.spyOn(teacherService, 'resolveTeacherAndUser').mockResolvedValue({
        teacher: mockTeacher as any,
        user: mockUser as any,
      });

      jest.spyOn(TeacherModel, 'findByIdAndUpdate').mockReturnValue({
        exec: jest.fn().mockResolvedValue({ ...mockTeacher, isPublic: true, isFeatured: true }),
      } as any);

      const userUpdateSpy = jest.spyOn(UserModel, 'findByIdAndUpdate').mockReturnValue({
        exec: jest.fn().mockResolvedValue({}),
      } as any);

      jest.spyOn(teacherService, 'getTeacherProfileForAdmin').mockResolvedValue({
        id: mockTeacherId.toString(),
        userId: mockUserId.toString(),
        fullName: 'Sarah Perera',
        isPublic: true,
        isFeatured: true,
        profileImage: 'data:image/png;base64,...',
      } as any);

      const updated = await teacherService.updateTeacherProfile(mockTeacherId.toString(), {
        isPublic: true,
        isFeatured: true,
        profileImage: 'data:image/png;base64,...',
      });

      expect(updated.isPublic).toBe(true);
      expect(updated.isFeatured).toBe(true);
      expect(userUpdateSpy).toHaveBeenCalledWith(
        mockUserId,
        expect.objectContaining({ profileImage: 'data:image/png;base64,...' })
      );
    });
  });

  describe('toggleTeacherVisibility & toggleTeacherFeatured', () => {
    it('should toggle visibility', async () => {
      const mockTeacher = {
        id: 'tch-1',
        isPublic: false,
        save: jest.fn().mockResolvedValue(true),
      };

      jest.spyOn(teacherService, 'resolveTeacherAndUser').mockResolvedValue({
        teacher: mockTeacher as any,
        user: {} as any,
      });

      const res = await teacherService.toggleTeacherVisibility('tch-1', true);
      expect(res.isPublic).toBe(true);
      expect(mockTeacher.save).toHaveBeenCalled();
    });

    it('should toggle featured status', async () => {
      const mockTeacher = {
        id: 'tch-1',
        isFeatured: false,
        save: jest.fn().mockResolvedValue(true),
      };

      jest.spyOn(teacherService, 'resolveTeacherAndUser').mockResolvedValue({
        teacher: mockTeacher as any,
        user: {} as any,
      });

      const res = await teacherService.toggleTeacherFeatured('tch-1', true);
      expect(res.isFeatured).toBe(true);
      expect(mockTeacher.save).toHaveBeenCalled();
    });
  });
});
