import mongoose, { Schema, Document } from 'mongoose';

export interface IZoomMeetingDocument extends Document {
  courseId: mongoose.Types.ObjectId;
  teacherId: mongoose.Types.ObjectId;
  topic: string;
  startTime: Date;
  durationMinutes: number;
  meetingId: string;
  joinUrl: string;
  startUrl?: string;
  passcode?: string;
  status: 'scheduled' | 'live' | 'finished' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

const zoomMeetingSchema = new Schema<IZoomMeetingDocument>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    teacherId: { type: Schema.Types.ObjectId, ref: 'Teacher', required: true, index: true },
    topic: { type: String, required: true, trim: true },
    startTime: { type: Date, required: true },
    durationMinutes: { type: Number, required: true, default: 60 },
    meetingId: { type: String, required: true },
    joinUrl: { type: String, required: true },
    startUrl: { type: String },
    passcode: { type: String },
    status: {
      type: String,
      enum: ['scheduled', 'live', 'finished', 'cancelled'],
      default: 'scheduled',
      index: true,
    },
  },
  { timestamps: true }
);

export const ZoomMeetingModel = mongoose.model<IZoomMeetingDocument>('ZoomMeeting', zoomMeetingSchema);

