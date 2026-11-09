import mongoose, { Schema, Document } from 'mongoose';
import { ContentType } from './content.types';

export interface IContentDocument extends Document {
  courseId: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  type: ContentType;
  fileUrl?: string;
  orderIndex: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const contentSchema = new Schema<IContentDocument>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    type: {
      type: String,
      enum: ['pdf', 'video', 'audio', 'article', 'quiz'],
      required: true,
    },
    fileUrl: { type: String },
    orderIndex: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const ContentModel = mongoose.model<IContentDocument>('Content', contentSchema);

