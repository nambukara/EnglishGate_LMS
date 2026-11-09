import { courseService } from './courses.service';

describe('Courses Module - Foundation Tests', () => {
  it('should have courseService methods defined', () => {
    expect(courseService).toBeDefined();
    expect(typeof courseService.getAllCourses).toBe('function');
    expect(typeof courseService.createCourse).toBe('function');
  });
});

