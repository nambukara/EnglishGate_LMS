import mongoose, { Schema, Document } from 'mongoose';

export interface IStudentDocument extends Document {
  userId: mongoose.Types.ObjectId;
  studentIdNumber: string;
  gradeLevel?: string;
  learningMode: 'physical' | 'online' | 'hybrid';
  centerLocation?: string;
  parentName?: string;
  parentPhone?: string;
  createdAt: Date;
  updatedAt: Date;
}

const studentSchema = new Schema<IStudentDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    studentIdNumber: { type: String, required: true, unique: true, trim: true },
    gradeLevel: { type: String, trim: true },
    learningMode: {
      type: String,
      enum: ['physical', 'online', 'hybrid'],
      default: 'hybrid',
    },
    centerLocation: { type: String, trim: true },
    parentName: { type: String, trim: true },
    parentPhone: { type: String, trim: true },
  },
  { timestamps: true }
);

export const StudentModel = mongoose.model<IStudentDocument>('Student', studentSchema);

