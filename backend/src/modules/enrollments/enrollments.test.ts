import { enrollmentService } from './enrollments.service';
import { CourseModel } from '../courses/courses.model';
import { StudentModel } from '../students/students.model';
import { UserModel } from '../users/users.model';
import { enrollmentRepository } from './enrollments.repository';

describe('Enrollments Module - Unit Tests', () => {
  it('should have all enrollmentService methods defined', () => {
    expect(enrollmentService).toBeDefined();
    expect(typeof enrollmentService.getAllEnrollments).toBe('function');
    expect(typeof enrollmentService.getEnrollmentById).toBe('function');
    expect(typeof enrollmentService.enrollStudent).toBe('function');
    expect(typeof enrollmentService.getCourseEnrolledStudents).toBe('function');
    expect(typeof enrollmentService.getMyEnrolledCourses).toBe('function');
    expect(typeof enrollmentService.cancelEnrollment).toBe('function');
    expect(typeof enrollmentService.createEnrollment).toBe('function');
  });

  describe('enrollStudent validations', () => {
    it('should throw notFound if course does not exist', async () => {
      jest.spyOn(CourseModel, 'findById').mockResolvedValueOnce(null as any);

      await expect(
        enrollmentService.enrollStudent(
          { courseId: '507f1f77bcf86cd799439011', userId: '507f1f77bcf86cd799439012' },
          { id: 'admin1', role: 'ADMIN', email: 'admin@gate.lk' } as any
        )
      ).rejects.toThrow('Course not found');
    });

    it('should throw notFound if student profile cannot be resolved', async () => {
      jest.spyOn(CourseModel, 'findById').mockResolvedValueOnce({ _id: 'course1' } as any);
      jest.spyOn(StudentModel, 'findById').mockResolvedValueOnce(null as any);
      jest.spyOn(StudentModel, 'findOne').mockResolvedValueOnce(null as any);
      jest.spyOn(UserModel, 'findById').mockResolvedValueOnce(null as any);

      await expect(
        enrollmentService.enrollStudent(
          { courseId: '507f1f77bcf86cd799439011', userId: '507f1f77bcf86cd799439012' },
          { id: 'admin1', role: 'ADMIN', email: 'admin@gate.lk' } as any
        )
      ).rejects.toThrow('Student profile not found');
    });

    it('should throw conflict error if student is already actively enrolled', async () => {
      jest.spyOn(CourseModel, 'findById').mockResolvedValueOnce({ _id: 'course1' } as any);
      jest.spyOn(StudentModel, 'findById').mockResolvedValueOnce({
        _id: 'student1',
        userId: 'user1',
      } as any);
      jest.spyOn(enrollmentRepository, 'findExisting').mockResolvedValueOnce({
        status: 'active',
      } as any);

      await expect(
        enrollmentService.enrollStudent(
          { courseId: '507f1f77bcf86cd799439011', studentId: 'student1' },
          { id: 'cm1', role: 'CENTER_MANAGER', email: 'cm@gate.lk' } as any
        )
      ).rejects.toThrow('Student is already actively enrolled in this course');
    });
  });

  describe('getCourseEnrolledStudents RBAC', () => {
    it('should throw forbidden if unauthorized role attempts to view enrolled students', async () => {
      jest.spyOn(CourseModel, 'findById').mockResolvedValueOnce({ _id: 'course1', title: 'IELTS' } as any);

      await expect(
        enrollmentService.getCourseEnrolledStudents('course1', {
          id: 'stu1',
          role: 'STUDENT',
          email: 'student@gate.lk',
        } as any)
      ).rejects.toThrow('Access denied');
    });
  });
});
