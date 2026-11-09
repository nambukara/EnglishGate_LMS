import { zoomRepository } from './zoom.repository';
import { CreateZoomMeetingDto } from './zoom.types';
import { ApiError } from '../../utils/apiError';

export class ZoomService {
  private zoomRepo = zoomRepository;

  public async getAllMeetings() {
    return this.zoomRepo.find();
  }

  public async getMeetingById(id: string) {
    const meeting = await this.zoomRepo.findById(id);
    if (!meeting) {
      throw ApiError.notFound('Zoom meeting record not found');
    }
    return meeting;
  }

  public async createMeeting(dto: CreateZoomMeetingDto) {
    // Generate Zoom meeting mock/stub info for foundation phase
    const simulatedMeetingId = Math.floor(1000000000 + Math.random() * 9000000000).toString();
    const joinUrl = `https://zoom.us/j/${simulatedMeetingId}`;
    const startUrl = `https://zoom.us/s/${simulatedMeetingId}`;

    return this.zoomRepo.create({
      courseId: dto.courseId as unknown as import('mongoose').Types.ObjectId,
      teacherId: dto.teacherId as unknown as import('mongoose').Types.ObjectId,
      topic: dto.topic,
      startTime: new Date(dto.startTime),
      durationMinutes: dto.durationMinutes,
      meetingId: simulatedMeetingId,
      joinUrl,
      startUrl,
      passcode: dto.passcode || 'EG2026',
      status: 'scheduled',
    });
  }
}

export const zoomService = new ZoomService();

