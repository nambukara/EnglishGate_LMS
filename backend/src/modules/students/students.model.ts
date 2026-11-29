import mongoose, { Schema, Document } from 'mongoose';

export interface IStudentDocument extends Document {
  userId: mongoose.Types.ObjectId;
  studentIdNumber: string;
  isidNumber?: string;
  gradeLevel?: string;
  learningMode: 'physical' | 'online' | 'hybrid';
  registrationType?: 'ONLINE' | 'PHYSICAL';
  centerLocation?: string;
  guardianName?: string;
  guardianPhone?: string;
  parentName?: string;
  parentPhone?: string;
  createdAt: Date;
  updatedAt: Date;
}

const studentSchema = new Schema<IStudentDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    studentIdNumber: { type: String, required: true, unique: true, trim: true, index: true },
    isidNumber: { type: String, trim: true, index: true },
    gradeLevel: { type: String, trim: true },
    learningMode: {
      type: String,
      enum: ['physical', 'online', 'hybrid'],
      default: 'hybrid',
      index: true,
    },
    registrationType: {
      type: String,
      enum: ['ONLINE', 'PHYSICAL'],
      default: 'ONLINE',
      index: true,
    },
    centerLocation: { type: String, trim: true },
    guardianName: { type: String, trim: true },
    guardianPhone: { type: String, trim: true },
    parentName: { type: String, trim: true },
    parentPhone: { type: String, trim: true },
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

export const StudentModel = mongoose.model<IStudentDocument>('Student', studentSchema);
