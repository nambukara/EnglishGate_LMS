import mongoose from 'mongoose';
import {
  ZoomMeetingModel,
  IZoomMeetingDocument,
  ZoomRecordingModel,
  IZoomRecordingDocument,
  ZoomWebhookEventModel,
  IZoomWebhookEventDocument,
} from './zoom.model';
import { ZoomWebhookProcessingStatus } from './zoom.types';

export class ZoomRepository {
  // ==========================================
  // MEETINGS
  // ==========================================

  public async createMeeting(data: Partial<IZoomMeetingDocument>): Promise<IZoomMeetingDocument> {
    return ZoomMeetingModel.create(data);
  }

  public async findMeetingById(id: string): Promise<IZoomMeetingDocument | null> {
    if (mongoose.Types.ObjectId.isValid(id)) {
      const byMongoId = await ZoomMeetingModel.findById(id).exec();
      if (byMongoId) return byMongoId;
    }
    return ZoomMeetingModel.findOne({ zoomMeetingId: id }).exec();
  }

  public async findMeetings(
    filter: Record<string, unknown> = {},
    sort: Record<string, 1 | -1> = { startTime: -1 }
  ): Promise<IZoomMeetingDocument[]> {
    return ZoomMeetingModel.find(filter).sort(sort).exec();
  }

  public async updateMeeting(
    id: string,
    data: Partial<IZoomMeetingDocument>
  ): Promise<IZoomMeetingDocument | null> {
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { zoomMeetingId: id };

    return ZoomMeetingModel.findOneAndUpdate(query, data, { new: true }).exec();
  }

  public async deleteMeeting(id: string): Promise<boolean> {
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { zoomMeetingId: id };

    const result = await ZoomMeetingModel.deleteOne(query).exec();
    return result.deletedCount > 0;
  }

  // ==========================================
  // RECORDINGS
  // ==========================================

  public async createRecording(data: Partial<IZoomRecordingDocument>): Promise<IZoomRecordingDocument> {
    return ZoomRecordingModel.create(data);
  }

  public async findRecordingById(id: string): Promise<IZoomRecordingDocument | null> {
    if (mongoose.Types.ObjectId.isValid(id)) {
      const byMongoId = await ZoomRecordingModel.findById(id).exec();
      if (byMongoId) return byMongoId;
    }
    return ZoomRecordingModel.findOne({ recordingId: id }).exec();
  }

  public async findRecordings(
    filter: Record<string, unknown> = {},
    sort: Record<string, 1 | -1> = { recordingStart: -1 }
  ): Promise<IZoomRecordingDocument[]> {
    return ZoomRecordingModel.find(filter).sort(sort).exec();
  }

  public async updateRecording(
    id: string,
    data: Partial<IZoomRecordingDocument>
  ): Promise<IZoomRecordingDocument | null> {
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { recordingId: id };

    return ZoomRecordingModel.findOneAndUpdate(query, data, { new: true }).exec();
  }

  public async deleteRecording(id: string): Promise<boolean> {
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { recordingId: id };

    const result = await ZoomRecordingModel.deleteOne(query).exec();
    return result.deletedCount > 0;
  }

  // ==========================================
  // WEBHOOK EVENTS
  // ==========================================

  public async findWebhookEvent(eventId: string): Promise<IZoomWebhookEventDocument | null> {
    return ZoomWebhookEventModel.findOne({ eventId }).exec();
  }

  public async createWebhookEvent(data: {
    eventId: string;
    eventType: string;
    payloadHash: string;
    processingStatus: ZoomWebhookProcessingStatus;
  }): Promise<IZoomWebhookEventDocument> {
    return ZoomWebhookEventModel.create(data);
  }

  public async updateWebhookEventStatus(
    eventId: string,
    status: ZoomWebhookProcessingStatus,
    errorMessage?: string
  ): Promise<void> {
    await ZoomWebhookEventModel.updateOne(
      { eventId },
      {
        processingStatus: status,
        processedAt: new Date(),
        errorMessage,
      }
    ).exec();
  }
}

export const zoomRepository = new ZoomRepository();
