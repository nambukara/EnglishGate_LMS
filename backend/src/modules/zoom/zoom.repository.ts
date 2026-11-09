import { BaseRepository } from '../common/base.repository';
import { IZoomMeetingDocument, ZoomMeetingModel } from './zoom.model';

export class ZoomRepository extends BaseRepository<IZoomMeetingDocument> {
  constructor() {
    super(ZoomMeetingModel);
  }

  public async findUpcomingByCourse(courseId: string): Promise<IZoomMeetingDocument[]> {
    return this.find({
      courseId,
      startTime: { $gte: new Date() },
      status: 'scheduled',
    });
  }

  public async findByTeacher(teacherId: string): Promise<IZoomMeetingDocument[]> {
    return this.find({ teacherId });
  }
}

export const zoomRepository = new ZoomRepository();

