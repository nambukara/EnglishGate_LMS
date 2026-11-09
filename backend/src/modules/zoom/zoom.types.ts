export interface IZoomMeeting {
  id: string;
  courseId: string;
  teacherId: string;
  topic: string;
  startTime: Date;
  durationMinutes: number;
  meetingId: string;
  joinUrl: string;
  startUrl?: string;
  passcode?: string;
  status: 'scheduled' | 'live' | 'finished' | 'cancelled';
}

export interface CreateZoomMeetingDto {
  courseId: string;
  teacherId: string;
  topic: string;
  startTime: string; // ISO date string
  durationMinutes: number;
  passcode?: string;
}

