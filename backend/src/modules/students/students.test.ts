import { studentService } from './students.service';

describe('Students Module - Foundation Tests', () => {
  it('should have studentService methods defined', () => {
    expect(studentService).toBeDefined();
    expect(typeof studentService.getAllStudents).toBe('function');
    expect(typeof studentService.createStudent).toBe('function');
  });
});

