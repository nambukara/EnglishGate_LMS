import { contentService } from './content.service';
import {
  moduleRepository,
  lessonRepository,
  materialRepository,
  externalResourceRepository,
} from './content.repository';
import { LocalStorageService, storageService } from '../../services/storage.service';
import { courseAccessService } from '../../services/course-access.service';
import { CourseModel } from '../courses/courses.model';
import { AuthenticatedUser } from '../../types';

describe('Course Modules, Lessons, Protected PDFs & Resources - Domain Tests', () => {
  const mockAdminUser: AuthenticatedUser = {
    id: '65f1a1111111111111111111',
    email: 'admin@englishgate.lk',
    role: 'ADMIN',
    status: 'ACTIVE',
    firstName: 'Admin',
    lastName: 'Director',
  };

  const mockTeacherUser: AuthenticatedUser = {
    id: '65f1a2222222222222222222',
    email: 'kamal.teacher@englishgate.lk',
    role: 'TEACHER',
    status: 'ACTIVE',
    firstName: 'Kamal',
    lastName: 'Perera',
  };

  const mockUnauthorizedTeacher: AuthenticatedUser = {
    id: '65f1a3333333333333333333',
    email: 'unassigned@englishgate.lk',
    role: 'TEACHER',
    status: 'ACTIVE',
    firstName: 'Other',
    lastName: 'Teacher',
  };

  const mockStudentUser: AuthenticatedUser = {
    id: '65f1a4444444444444444444',
    email: 'nimal@student.englishgate.lk',
    role: 'STUDENT',
    status: 'ACTIVE',
    firstName: 'Nimal',
    lastName: 'Silva',
  };

  const courseId = '65f1a5555555555555555555';
  const moduleId = '65f1a6666666666666666666';
  const lessonId = '65f1a7777777777777777777';

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // =========================================================================
  // 1. STORAGE SERVICE & MAGIC BYTES VALIDATION
  // =========================================================================
  describe('Storage Service & File Validation', () => {
    it('should correctly identify valid PDF magic bytes (%PDF-)', () => {
      const validPdfHeader = Buffer.from('%PDF-1.4\n%...\n', 'utf-8');
      expect(LocalStorageService.isValidPdfMagicBytes(validPdfHeader)).toBe(true);
    });

    it('should reject files with invalid magic bytes (e.g. text/html or exe)', () => {
      const htmlHeader = Buffer.from('<html><head></head>', 'utf-8');
      const exeHeader = Buffer.from('MZ\x90\x00\x03\x00', 'binary');
      const emptyBuffer = Buffer.alloc(0);

      expect(LocalStorageService.isValidPdfMagicBytes(htmlHeader)).toBe(false);
      expect(LocalStorageService.isValidPdfMagicBytes(exeHeader)).toBe(false);
      expect(LocalStorageService.isValidPdfMagicBytes(emptyBuffer)).toBe(false);
    });

    it('should reject file uploads that exceed 25 MB limit', async () => {
      const oversizedBuffer = Buffer.alloc(26 * 1024 * 1024); // 26 MB
      await expect(
        storageService.saveFile('test-course', 'large.pdf', oversizedBuffer, 'application/pdf')
      ).rejects.toThrow('File exceeds maximum permitted size of 25 MB');
    });

    it('should reject file uploads with non-PDF MIME type', async () => {
      const buffer = Buffer.from('%PDF-1.4', 'utf-8');
      await expect(
        storageService.saveFile('test-course', 'test.exe', buffer, 'application/x-msdownload')
      ).rejects.toThrow('Invalid file type: Only application/pdf files are permitted');
    });

    it('should reject file uploads where extension is .pdf but content is not a real PDF', async () => {
      const fakePdfBuffer = Buffer.from('This is actually a plain text file pretending to be PDF', 'utf-8');
      await expect(
        storageService.saveFile('test-course', 'fake.pdf', fakePdfBuffer, 'application/pdf')
      ).rejects.toThrow('magic bytes verification failed');
    });
  });

  // =========================================================================
  // 2. MODULE MANAGEMENT
  // =========================================================================
  describe('Module Management', () => {
    it('should allow assigned teacher to create a module for their course', async () => {
      jest.spyOn(CourseModel, 'findById').mockReturnValue({
        exec: jest.fn().mockResolvedValue({ id: courseId, title: 'IELTS Course' }),
      } as any);

      jest.spyOn(courseAccessService, 'canTeacherManageCourse').mockResolvedValue(true);
      jest.spyOn(moduleRepository, 'getNextOrder').mockResolvedValue(1);

      const mockCreated = {
        id: moduleId,
        courseId,
        title: 'Module 1: Speaking Foundations',
        order: 1,
        status: 'DRAFT',
        toJSON: () => ({
          id: moduleId,
          courseId,
          title: 'Module 1: Speaking Foundations',
          order: 1,
          status: 'DRAFT',
        }),
      };
      jest.spyOn(moduleRepository, 'create').mockResolvedValue(mockCreated as any);

      const result = await contentService.createModule(
        courseId,
        { title: 'Module 1: Speaking Foundations', status: 'DRAFT' },
        mockTeacherUser
      );

      expect(result.title).toBe('Module 1: Speaking Foundations');
      expect(result.order).toBe(1);
      expect(result.status).toBe('DRAFT');
    });

    it('should reject module creation if teacher is not assigned to the course', async () => {
      jest.spyOn(CourseModel, 'findById').mockReturnValue({
        exec: jest.fn().mockResolvedValue({ id: courseId, title: 'IELTS Course' }),
      } as any);

      jest.spyOn(courseAccessService, 'canTeacherManageCourse').mockResolvedValue(false);

      await expect(
        contentService.createModule(
          courseId,
          { title: 'Unauthorized Module' },
          mockUnauthorizedTeacher
        )
      ).rejects.toThrow('You are not assigned to manage content for this course');
    });

    it('should allow updating module status from DRAFT to PUBLISHED', async () => {
      const mockDoc: any = {
        id: moduleId,
        courseId,
        title: 'Module 1',
        status: 'DRAFT',
        save: jest.fn().mockResolvedValue({
          id: moduleId,
          courseId,
          title: 'Module 1',
          status: 'PUBLISHED',
          toJSON: () => ({ id: moduleId, courseId, title: 'Module 1', status: 'PUBLISHED' }),
        }),
      };

      jest.spyOn(moduleRepository, 'findById').mockResolvedValue(mockDoc);
      jest.spyOn(courseAccessService, 'canTeacherManageCourse').mockResolvedValue(true);

      const updated = await contentService.setModulePublishStatus(moduleId, 'PUBLISHED', mockTeacherUser);
      expect(updated.status).toBe('PUBLISHED');
    });

    it('should allow Admin to delete a module and associated lessons', async () => {
      jest.spyOn(moduleRepository, 'findById').mockResolvedValue({
        id: moduleId,
        courseId,
      } as any);

      jest.spyOn(lessonRepository, 'findByModuleId').mockResolvedValue([]);
      jest.spyOn(moduleRepository, 'delete').mockResolvedValue({ id: moduleId } as any);

      const result = await contentService.deleteModule(moduleId, mockAdminUser);
      expect(result.message).toBe('Module and associated lessons deleted successfully');
    });
  });

  // =========================================================================
  // 3. LESSON MANAGEMENT
  // =========================================================================
  describe('Lesson Management', () => {
    it('should create a PDF lesson and calculate sequential order', async () => {
      jest.spyOn(moduleRepository, 'findById').mockResolvedValue({
        id: moduleId,
        courseId,
      } as any);

      jest.spyOn(courseAccessService, 'canTeacherManageCourse').mockResolvedValue(true);
      jest.spyOn(lessonRepository, 'getNextOrder').mockResolvedValue(2);

      const mockLesson = {
        id: lessonId,
        courseId,
        moduleId,
        title: 'Lesson 2: Vocabulary Handbook',
        lessonType: 'PDF',
        order: 2,
        status: 'PUBLISHED',
        toJSON: () => ({
          id: lessonId,
          courseId,
          moduleId,
          title: 'Lesson 2: Vocabulary Handbook',
          lessonType: 'PDF',
          order: 2,
          status: 'PUBLISHED',
        }),
      };
      jest.spyOn(lessonRepository, 'create').mockResolvedValue(mockLesson as any);

      const result = await contentService.createLesson(
        moduleId,
        {
          title: 'Lesson 2: Vocabulary Handbook',
          lessonType: 'PDF',
          status: 'PUBLISHED',
        },
        mockTeacherUser
      );

      expect(result.lessonType).toBe('PDF');
      expect(result.order).toBe(2);
    });

    it('should prevent student from accessing an UNPUBLISHED lesson', async () => {
      jest.spyOn(lessonRepository, 'findById').mockResolvedValue({
        id: lessonId,
        courseId,
        status: 'DRAFT',
      } as any);

      jest.spyOn(courseAccessService, 'verifyAccess').mockResolvedValue({ allowed: true });

      await expect(contentService.getLessonById(lessonId, mockStudentUser)).rejects.toThrow(
        'This lesson is not published'
      );
    });
  });

  // =========================================================================
  // 4. PROTECTED PDF MATERIAL ACCESS & SUBSCRIPTION CHECKS
  // =========================================================================
  describe('Protected PDF Access & Subscription Authorization', () => {
    const materialId = '65f1a8888888888888888888';

    it('should allow student access to PDF when enrolled and subscription is ACTIVE', async () => {
      const mockMaterial = {
        id: materialId,
        courseId,
        lessonId,
        title: 'Grammar Guide.pdf',
        originalFilename: 'Grammar Guide.pdf',
        storageKey: 'courses/test/materials/mat_123.pdf',
        status: 'PUBLISHED',
        toJSON: () => ({
          id: materialId,
          courseId,
          title: 'Grammar Guide.pdf',
          originalFilename: 'Grammar Guide.pdf',
          storageKey: 'courses/test/materials/mat_123.pdf',
          status: 'PUBLISHED',
        }),
      };

      jest.spyOn(materialRepository, 'findById').mockResolvedValue(mockMaterial as any);
      jest.spyOn(courseAccessService, 'verifyAccess').mockResolvedValue({
        allowed: true,
        isStaff: false,
      });
      jest.spyOn(storageService, 'fileExists').mockResolvedValue(true);
      jest.spyOn(storageService, 'getFilePath').mockReturnValue('d:/storage/test.pdf');

      const access = await contentService.getMaterialForFileAccess(materialId, mockStudentUser);

      expect(access.material.title).toBe('Grammar Guide.pdf');
      expect(access.filePath).toBe('d:/storage/test.pdf');
    });

    it('should deny student access to PDF when monthly subscription is EXPIRED or INACTIVE', async () => {
      const mockMaterial = {
        id: materialId,
        courseId,
        status: 'PUBLISHED',
      };

      jest.spyOn(materialRepository, 'findById').mockResolvedValue(mockMaterial as any);
      jest.spyOn(courseAccessService, 'verifyAccess').mockResolvedValue({
        allowed: false,
        reason: 'Your monthly tuition subscription is inactive or expired. Please renew your subscription to access learning materials.',
      });

      await expect(
        contentService.getMaterialForFileAccess(materialId, mockStudentUser)
      ).rejects.toThrow('subscription is inactive or expired');
    });

    it('should deny student access to PDF if student is NOT enrolled in the course', async () => {
      const mockMaterial = {
        id: materialId,
        courseId,
        status: 'PUBLISHED',
      };

      jest.spyOn(materialRepository, 'findById').mockResolvedValue(mockMaterial as any);
      jest.spyOn(courseAccessService, 'verifyAccess').mockResolvedValue({
        allowed: false,
        reason: 'You do not have an active enrollment in this course.',
      });

      await expect(
        contentService.getMaterialForFileAccess(materialId, mockStudentUser)
      ).rejects.toThrow('do not have an active enrollment in this course');
    });

    it('should deny student access if the PDF material is in DRAFT status', async () => {
      const mockMaterial = {
        id: materialId,
        courseId,
        status: 'DRAFT',
      };

      jest.spyOn(materialRepository, 'findById').mockResolvedValue(mockMaterial as any);
      jest.spyOn(courseAccessService, 'verifyAccess').mockResolvedValue({
        allowed: true,
        isStaff: false,
      });

      await expect(
        contentService.getMaterialForFileAccess(materialId, mockStudentUser)
      ).rejects.toThrow('This material is not published');
    });
  });

  // =========================================================================
  // 5. EXTERNAL RESOURCE URLS & SECURITY
  // =========================================================================
  describe('External Resource URL Management', () => {
    it('should create a valid external resource link (Google Drive / YouTube)', async () => {
      jest.spyOn(lessonRepository, 'findById').mockResolvedValue({
        id: lessonId,
        courseId,
        moduleId,
      } as any);

      jest.spyOn(courseAccessService, 'canTeacherManageCourse').mockResolvedValue(true);

      const mockResource = {
        id: 'res-1',
        title: 'IELTS Listening Practice Audio Drive',
        url: 'https://drive.google.com/drive/folders/sample-ielts-audio',
        resourceType: 'GOOGLE_DRIVE',
        toJSON: () => ({
          id: 'res-1',
          title: 'IELTS Listening Practice Audio Drive',
          url: 'https://drive.google.com/drive/folders/sample-ielts-audio',
          resourceType: 'GOOGLE_DRIVE',
        }),
      };
      jest.spyOn(externalResourceRepository, 'create').mockResolvedValue(mockResource as any);

      const result = await contentService.createResource(
        lessonId,
        {
          title: 'IELTS Listening Practice Audio Drive',
          url: 'https://drive.google.com/drive/folders/sample-ielts-audio',
          resourceType: 'GOOGLE_DRIVE',
        },
        mockTeacherUser
      );

      expect(result.url).toContain('https://drive.google.com');
      expect(result.resourceType).toBe('GOOGLE_DRIVE');
    });
  });
});
