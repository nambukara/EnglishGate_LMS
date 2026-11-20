import mongoose, { Schema, Document } from 'mongoose';
import { AttendanceStatus, AttendanceSessionType } from './attendance.types';

export interface IAttendanceDocument extends Document {
  courseId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  date: string; // Normalized YYYY-MM-DD
  status: AttendanceStatus;
  sessionType: AttendanceSessionType;
  markedBy: mongoose.Types.ObjectId;
  markedByRole: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const attendanceSchema = new Schema<IAttendanceDocument>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'],
      default: 'PRESENT',
      index: true,
    },
    sessionType: {
      type: String,
      enum: ['PHYSICAL', 'ONLINE'],
      default: 'PHYSICAL',
      index: true,
    },
    markedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    markedByRole: { type: String, required: true },
    notes: { type: String, trim: true, default: '' },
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

// Unique compound index: each student has at most one attendance record per course on a given date
attendanceSchema.index({ courseId: 1, studentId: 1, date: 1 }, { unique: true });
// Fast query for course sheet on date
attendanceSchema.index({ courseId: 1, date: 1 });
// Fast query for student attendance history
attendanceSchema.index({ userId: 1, courseId: 1, date: -1 });

export const AttendanceModel = mongoose.model<IAttendanceDocument>(
  'Attendance',
  attendanceSchema
);

