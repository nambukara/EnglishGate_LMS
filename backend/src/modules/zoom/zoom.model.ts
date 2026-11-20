import mongoose, { Schema, Document } from 'mongoose';
import { ZoomMeetingStatus, ZoomRecordingStatus, ZoomWebhookProcessingStatus } from './zoom.types';

// ==========================================
// 1. ZOOM MEETING
// ==========================================

export interface IZoomMeetingDocument extends Document {
  courseId: mongoose.Types.ObjectId;
  lessonId?: mongoose.Types.ObjectId;
  teacherId: mongoose.Types.ObjectId;
  zoomMeetingId: string;
  topic: string;
  agenda?: string;
  startTime: Date;
  durationMinutes: number;
  timezone: string;
  joinUrl: string;
  startUrl?: string;
  passcode?: string;
  status: ZoomMeetingStatus;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const zoomMeetingSchema = new Schema<IZoomMeetingDocument>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    lessonId: { type: Schema.Types.ObjectId, ref: 'Lesson', required: false, index: true },
    teacherId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    zoomMeetingId: { type: String, required: true, index: true },
    topic: { type: String, required: true, trim: true },
    agenda: { type: String, trim: true },
    startTime: { type: Date, required: true, index: true },
    durationMinutes: { type: Number, required: true, default: 60, min: 1, max: 1440 },
    timezone: { type: String, required: true, default: 'Asia/Colombo' },
    joinUrl: { type: String, required: true },
    startUrl: { type: String },
    passcode: { type: String },
    status: {
      type: String,
      enum: ['SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED'],
      default: 'SCHEDULED',
      index: true,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound indexes
zoomMeetingSchema.index({ courseId: 1, startTime: 1 });
zoomMeetingSchema.index({ teacherId: 1, startTime: 1 });
zoomMeetingSchema.index({ status: 1, startTime: 1 });

export const ZoomMeetingModel = mongoose.model<IZoomMeetingDocument>('ZoomMeeting', zoomMeetingSchema);

// ==========================================
// 2. ZOOM CLOUD RECORDING
// ==========================================

export interface IZoomRecordingDocument extends Document {
  zoomMeetingId: string;
  recordingId: string;
  courseId: mongoose.Types.ObjectId;
  lessonId?: mongoose.Types.ObjectId;
  recordingType: string;
  recordingStart: Date;
  recordingEnd: Date;
  durationMinutes: number;
  recordingStatus: ZoomRecordingStatus;
  playbackUrl: string;
  downloadUrl?: string;
  published: boolean;
  fileSizeBytes?: number;
  createdAt: Date;
  updatedAt: Date;
}

const zoomRecordingSchema = new Schema<IZoomRecordingDocument>(
  {
    zoomMeetingId: { type: String, required: true, index: true },
    recordingId: { type: String, required: true, unique: true, index: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    lessonId: { type: Schema.Types.ObjectId, ref: 'Lesson', required: false, index: true },
    recordingType: { type: String, default: 'shared_screen_with_speaker_view' },
    recordingStart: { type: Date, required: true },
    recordingEnd: { type: Date, required: true },
    durationMinutes: { type: Number, required: true, default: 0 },
    recordingStatus: {
      type: String,
      enum: ['PROCESSING', 'COMPLETED', 'DELETED'],
      default: 'COMPLETED',
      index: true,
    },
    playbackUrl: { type: String, required: true },
    downloadUrl: { type: String },
    published: { type: Boolean, default: false, index: true },
    fileSizeBytes: { type: Number },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

zoomRecordingSchema.index({ courseId: 1, published: 1 });
zoomRecordingSchema.index({ zoomMeetingId: 1, recordingId: 1 });

export const ZoomRecordingModel = mongoose.model<IZoomRecordingDocument>('ZoomRecording', zoomRecordingSchema);

// ==========================================
// 3. ZOOM WEBHOOK EVENT (IDEMPOTENCY)
// ==========================================

export interface IZoomWebhookEventDocument extends Document {
  eventId: string;
  eventType: string;
  payloadHash: string;
  processingStatus: ZoomWebhookProcessingStatus;
  receivedAt: Date;
  processedAt?: Date;
  errorMessage?: string;
}

const zoomWebhookEventSchema = new Schema<IZoomWebhookEventDocument>(
  {
    eventId: { type: String, required: true, unique: true, index: true },
    eventType: { type: String, required: true, index: true },
    payloadHash: { type: String, required: true },
    processingStatus: {
      type: String,
      enum: ['PENDING', 'PROCESSED', 'FAILED'],
      default: 'PENDING',
      index: true,
    },
    receivedAt: { type: Date, default: Date.now },
    processedAt: { type: Date },
    errorMessage: { type: String },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const ZoomWebhookEventModel = mongoose.model<IZoomWebhookEventDocument>(
  'ZoomWebhookEvent',
  zoomWebhookEventSchema
);
