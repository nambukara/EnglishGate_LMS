import { courseService } from './courses.service';
import { courseRepository, courseAssignmentRepository } from './courses.repository';
import { ApiError } from '../../utils/apiError';
import { AuthenticatedUser } from '../../types';

describe('Course Management & Teacher Assignment - Unit & Domain Tests', () => {
  const mockAdminUser: AuthenticatedUser = {
    id: '65f1a1111111111111111111',
    email: 'admin@englishgate.lk',
    role: 'ADMIN',
    status: 'ACTIVE',
    firstName: 'Admin',
    lastName: 'System',
    phoneNumber: '+94771234567',
  };

  const mockTeacherUser: AuthenticatedUser = {
    id: '65f1a2222222222222222222',
    email: 'kamal.perera@englishgate.lk',
    role: 'TEACHER',
    status: 'ACTIVE',
    firstName: 'Kamal',
    lastName: 'Perera',
    phoneNumber: '+94772345678',
  };

  const mockStudentUser: AuthenticatedUser = {
    id: '65f1a3333333333333333333',
    email: 'nimal@student.englishgate.lk',
    role: 'STUDENT',
    status: 'ACTIVE',
    firstName: 'Nimal',
    lastName: 'Silva',
    phoneNumber: '+94773456789',
  };

  const mockCenterManagerUser: AuthenticatedUser = {
    id: '65f1a4444444444444444444',
    email: 'manager.colombo@englishgate.lk',
    role: 'CENTER_MANAGER',
    status: 'ACTIVE',
    firstName: 'Saman',
    lastName: 'Bandara',
    phoneNumber: '+94774567890',
  };

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Course Creation & Validation', () => {
    it('should create a course with valid payload and default status DRAFT', async () => {
      const courseDto = {
        title: 'Spoken English Mastery',
        code: 'EG-SPK-01',
        description: 'Comprehensive spoken English for professionals and school leavers',
        category: 'Spoken English',
        duration: '12 Weeks',
        durationWeeks: 12,
        level: 'BEGINNER' as const,
        deliveryMode: 'HYBRID' as const,
        feeLKR: 15000,
      };

      const mockCreated = {
        ...courseDto,
        id: '65f1b0000000000000000001',
        status: 'DRAFT',
        isActive: false,
        createdBy: mockAdminUser.id,
        toJSON: () => ({
          ...courseDto,
          id: '65f1b0000000000000000001',
          status: 'DRAFT',
          isActive: false,
        }),
      };

      jest.spyOn(courseRepository, 'findByCode').mockResolvedValue(null);
      jest.spyOn(courseRepository, 'create').mockResolvedValue(mockCreated as any);

      const result = await courseService.createCourse(courseDto, mockAdminUser.id);

      expect(result).toBeDefined();
      expect(result.code).toBe('EG-SPK-01');
      expect(result.status).toBe('DRAFT');
      expect(result.feeLKR).toBe(15000);
    });

    it('should reject course creation if course code already exists (409 Conflict)', async () => {
      jest.spyOn(courseRepository, 'findByCode').mockResolvedValue({
        id: 'existing-id',
        code: 'EG-SPK-01',
      } as any);

      await expect(
        courseService.createCourse(
          {
            title: 'Duplicate Code Course',
            code: 'EG-SPK-01',
            description: 'Some description',
            category: 'Spoken English',
            duration: '8 Weeks',
          },
          mockAdminUser.id
        )
      ).rejects.toThrow(ApiError);
    });
  });

  describe('Role-Based Course Retrieval', () => {
    it('should restrict STUDENTS to only ACTIVE courses', async () => {
      const findSpy = jest.spyOn(courseRepository, 'findWithPagination').mockResolvedValue({
        courses: [
          {
            id: 'c1',
            title: 'Active Course',
            status: 'ACTIVE',
            toJSON: () => ({ id: 'c1', title: 'Active Course', status: 'ACTIVE' }),
          } as any,
        ],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      const result = await courseService.getCourses(mockStudentUser, {});

      expect(findSpy).toHaveBeenCalledWith({}, ['ACTIVE']);
      expect(result.courses).toHaveLength(1);
    });

    it('should allow ADMIN to view courses with all statuses', async () => {
      const findSpy = jest.spyOn(courseRepository, 'findWithPagination').mockResolvedValue({
        courses: [
          {
            id: 'c1',
            title: 'Draft Course',
            status: 'DRAFT',
            toJSON: () => ({ id: 'c1', title: 'Draft Course', status: 'DRAFT' }),
          } as any,
        ],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
      jest.spyOn(courseAssignmentRepository, 'countActiveByCourseId').mockResolvedValue(0);

      const result = await courseService.getCourses(mockAdminUser, { status: 'DRAFT' });

      expect(findSpy).toHaveBeenCalledWith({ status: 'DRAFT' }, undefined);
      expect(result.courses[0].status).toBe('DRAFT');
    });

    it('should forbid STUDENT from accessing an unpublished course by ID', async () => {
      jest.spyOn(courseRepository, 'findById').mockResolvedValue({
        id: 'c-draft',
        title: 'Draft Course',
        status: 'DRAFT',
      } as any);

      await expect(courseService.getCourseById('c-draft', mockStudentUser)).rejects.toThrow(
        'This course is currently not accessible to students'
      );
    });

    it('should forbid CENTER_MANAGER from accessing a DRAFT course', async () => {
      jest.spyOn(courseRepository, 'findById').mockResolvedValue({
        id: 'c-draft',
        title: 'Draft Course',
        status: 'DRAFT',
      } as any);

      await expect(courseService.getCourseById('c-draft', mockCenterManagerUser)).rejects.toThrow(
        'Course is currently in draft preparation by administration'
      );
    });
  });

  describe('Course Status Transitions', () => {
    it('should update course status to ACTIVE when requested by Admin', async () => {
      const mockCourse = {
        id: 'c1',
        title: 'IELTS Preparation',
        code: 'EG-IELTS-01',
        status: 'DRAFT',
      };

      const mockUpdated = {
        ...mockCourse,
        status: 'ACTIVE',
        isActive: true,
        toJSON: () => ({ ...mockCourse, status: 'ACTIVE', isActive: true }),
      };

      jest.spyOn(courseRepository, 'findById').mockResolvedValue(mockCourse as any);
      jest.spyOn(courseRepository, 'updateStatus').mockResolvedValue(mockUpdated as any);

      const result = await courseService.updateCourseStatus('c1', 'ACTIVE', mockAdminUser.id);

      expect(result.status).toBe('ACTIVE');
      expect(result.isActive).toBe(true);
    });
  });

  describe('Teacher Assignment Management', () => {
    it('should reject assigning teacher if teacher is already assigned to the course (409 Conflict)', async () => {
      jest.spyOn(courseRepository, 'findById').mockResolvedValue({
        id: 'c1',
        title: 'IELTS Course',
      } as any);

      // Mock User lookup
      const { UserModel } = require('../users/users.model');
      jest.spyOn(UserModel, 'findById').mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          id: mockTeacherUser.id,
          role: 'TEACHER',
          status: 'ACTIVE',
          firstName: 'Kamal',
          lastName: 'Perera',
        }),
      } as any);

      jest.spyOn(courseAssignmentRepository, 'findActiveAssignment').mockResolvedValue({
        id: 'existing-assignment',
        status: 'ACTIVE',
      } as any);

      await expect(
        courseService.assignTeacherToCourse('c1', mockTeacherUser.id, mockAdminUser.id)
      ).rejects.toThrow('is already assigned to this course');
    });

    it('should reject assigning a user who is not a TEACHER', async () => {
      jest.spyOn(courseRepository, 'findById').mockResolvedValue({
        id: 'c1',
        title: 'IELTS Course',
      } as any);

      const { UserModel } = require('../users/users.model');
      jest.spyOn(UserModel, 'findById').mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          id: mockStudentUser.id,
          role: 'STUDENT',
          status: 'ACTIVE',
        }),
      } as any);

      await expect(
        courseService.assignTeacherToCourse('c1', mockStudentUser.id, mockAdminUser.id)
      ).rejects.toThrow('Only registered TEACHERS can be assigned');
    });

    it('should reject assigning an INACTIVE or SUSPENDED teacher', async () => {
      jest.spyOn(courseRepository, 'findById').mockResolvedValue({
        id: 'c1',
        title: 'IELTS Course',
      } as any);

      const { UserModel } = require('../users/users.model');
      jest.spyOn(UserModel, 'findById').mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          id: mockTeacherUser.id,
          role: 'TEACHER',
          status: 'SUSPENDED',
          firstName: 'Kamal',
          lastName: 'Perera',
        }),
      } as any);

      await expect(
        courseService.assignTeacherToCourse('c1', mockTeacherUser.id, mockAdminUser.id)
      ).rejects.toThrow('Only ACTIVE teachers can be assigned');
    });

    it('should remove a teacher assignment and record removal details', async () => {
      jest.spyOn(courseRepository, 'findById').mockResolvedValue({
        id: 'c1',
        title: 'IELTS Course',
      } as any);

      jest.spyOn(courseAssignmentRepository, 'removeTeacherAssignment').mockResolvedValue({
        id: 'assign-1',
        courseId: 'c1',
        teacherId: mockTeacherUser.id,
        status: 'REMOVED',
        removedBy: mockAdminUser.id,
        toJSON: () => ({
          id: 'assign-1',
          status: 'REMOVED',
        }),
      } as any);

      const result = await courseService.removeTeacherFromCourse(
        'c1',
        mockTeacherUser.id,
        mockAdminUser.id
      );

      expect(result.message).toBe('Teacher assignment removed successfully');
      expect(result.assignment.status).toBe('REMOVED');
    });

    it('should prevent teacher from viewing other teachers course assignments', async () => {
      const otherTeacherId = '65f1a9999999999999999999';

      await expect(
        courseService.getTeacherAssignedCourses(otherTeacherId, mockTeacherUser)
      ).rejects.toThrow('Teachers can only view their own assigned courses');
    });
  });
});
