import { contentRepository } from './content.repository';
import { CreateContentDto } from './content.types';
import { ApiError } from '../../utils/apiError';

export class ContentService {
  private contentRepo = contentRepository;

  public async getAllContent() {
    return this.contentRepo.find();
  }

  public async getContentByCourse(courseId: string) {
    return this.contentRepo.findByCourse(courseId);
  }

  public async getContentById(id: string) {
    const content = await this.contentRepo.findById(id);
    if (!content) {
      throw ApiError.notFound('Content item not found');
    }
    return content;
  }

  public async createContent(dto: CreateContentDto) {
    return this.contentRepo.create(dto as unknown as Parameters<typeof this.contentRepo.create>[0]);
  }
}

export const contentService = new ContentService();

