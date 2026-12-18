import mongoose, { Schema, Document } from 'mongoose';

export interface ITeacherSocialLinks {
  linkedin?: string;
  website?: string;
  twitter?: string;
  facebook?: string;
}

export interface ITeacherDocument extends Document {
  userId: mongoose.Types.ObjectId;
  teacherIdNumber: string;
  specialization: string[];
  bio?: string;
  hourlyRateLKR?: number;
  isPublic: boolean;
  isFeatured: boolean;
  slug?: string;
  qualifications: string[];
  experienceYears: number;
  showContactNumber: boolean;
  publicContactNumber?: string;
  socialLinks?: ITeacherSocialLinks;
  profileImage?: string;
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
    isPublic: { type: Boolean, default: false, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
      index: true,
      sparse: true,
      unique: true,
    },
    qualifications: [{ type: String, trim: true }],
    experienceYears: { type: Number, default: 0, min: 0 },
    showContactNumber: { type: Boolean, default: false },
    publicContactNumber: { type: String, trim: true },
    socialLinks: {
      linkedin: { type: String, trim: true },
      website: { type: String, trim: true },
      twitter: { type: String, trim: true },
      facebook: { type: String, trim: true },
    },
    profileImage: { type: String, trim: true },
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
