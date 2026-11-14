import mongoose, { Schema, Document } from 'mongoose';
import { EnrollmentStatus } from './enrollments.types';

export interface IEnrollmentDocument extends Document {
  studentId: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId;
  courseId: mongoose.Types.ObjectId;
  status: EnrollmentStatus;
  learningMode: 'physical' | 'online' | 'hybrid';
  enrolledAt: Date;
  completedAt?: Date;
  enrolledBy?: mongoose.Types.ObjectId;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const enrollmentSchema = new Schema<IEnrollmentDocument>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    status: {
      type: String,
      enum: ['active', 'completed', 'suspended', 'cancelled'],
      default: 'active',
      index: true,
    },
    learningMode: {
      type: String,
      enum: ['physical', 'online', 'hybrid'],
      default: 'hybrid',
      index: true,
    },
    enrolledAt: { type: Date, default: Date.now },
    completedAt: { type: Date },
    enrolledBy: { type: Schema.Types.ObjectId, ref: 'User' },
    notes: { type: String, trim: true },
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

// Prevent duplicate active enrollments
enrollmentSchema.index({ studentId: 1, courseId: 1 }, { unique: true });

export const EnrollmentModel = mongoose.model<IEnrollmentDocument>('Enrollment', enrollmentSchema);
