import { enrollmentService } from './enrollments.service';

describe('Enrollments Module - Foundation Tests', () => {
  it('should have enrollmentService defined', () => {
    expect(enrollmentService).toBeDefined();
    expect(typeof enrollmentService.getAllEnrollments).toBe('function');
    expect(typeof enrollmentService.createEnrollment).toBe('function');
  });
});

