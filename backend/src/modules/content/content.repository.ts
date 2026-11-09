import { BaseRepository } from '../common/base.repository';
import { IContentDocument, ContentModel } from './content.model';

export class ContentRepository extends BaseRepository<IContentDocument> {
  constructor() {
    super(ContentModel);
  }

  public async findByCourse(courseId: string): Promise<IContentDocument[]> {
    return this.find({ courseId, isPublished: true }, { sort: { orderIndex: 1 } });
  }
}

export const contentRepository = new ContentRepository();

