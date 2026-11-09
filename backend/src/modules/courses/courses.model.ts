import mongoose, { Schema, Document } from 'mongoose';

export interface ICourseDocument extends Document {
  code: string;
  title: string;
  description: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  deliveryMode: 'physical' | 'online' | 'hybrid';
  feeLKR: number;
  durationWeeks: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const courseSchema = new Schema<ICourseDocument>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      required: true,
    },
    deliveryMode: {
      type: String,
      enum: ['physical', 'online', 'hybrid'],
      required: true,
    },
    feeLKR: { type: Number, required: true, min: 0 },
    durationWeeks: { type: Number, required: true, min: 1 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const CourseModel = mongoose.model<ICourseDocument>('Course', courseSchema);

