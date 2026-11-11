import mongoose, { Schema, Document } from 'mongoose';

export interface ITeacherDocument extends Document {
  userId: mongoose.Types.ObjectId;
  teacherIdNumber: string;
  specialization: string[];
  bio?: string;
  hourlyRateLKR?: number;
  createdAt: Date;
  updatedAt: Date;
}

const teacherSchema = new Schema<ITeacherDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    teacherIdNumber: { type: String, required: true, unique: true, trim: true, index: true },
    specialization: [{ type: String, trim: true }],
    bio: { type: String, trim: true },
    hourlyRateLKR: { type: Number, default: 0 },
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

export const TeacherModel = mongoose.model<ITeacherDocument>('Teacher', teacherSchema);
