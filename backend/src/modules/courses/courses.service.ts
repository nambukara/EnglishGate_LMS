import { courseRepository } from './courses.repository';
import { CreateCourseDto } from './courses.types';
import { ApiError } from '../../utils/apiError';

export class CourseService {
  private courseRepo = courseRepository;

  public async getAllCourses() {
    return this.courseRepo.findActive();
  }

  public async getCourseById(id: string) {
    const course = await this.courseRepo.findById(id);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }
    return course;
  }

  public async createCourse(dto: CreateCourseDto) {
    const existing = await this.courseRepo.findByCode(dto.code);
    if (existing) {
      throw ApiError.conflict('A course with this code already exists');
    }
    return this.courseRepo.create(dto);
  }
}

export const courseService = new CourseService();

