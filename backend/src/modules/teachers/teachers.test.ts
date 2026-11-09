import { teacherService } from './teachers.service';

describe('Teachers Module - Foundation Tests', () => {
  it('should have teacherService defined', () => {
    expect(teacherService).toBeDefined();
    expect(typeof teacherService.getAllTeachers).toBe('function');
    expect(typeof teacherService.createTeacher).toBe('function');
  });
});

