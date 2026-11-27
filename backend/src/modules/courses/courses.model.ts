import mongoose, { Schema, Document } from 'mongoose';

export type CourseLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type CourseStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
export type DeliveryMode = 'PHYSICAL' | 'ONLINE' | 'HYBRID';
export type AssignmentStatus = 'ACTIVE' | 'REMOVED';

export interface ICourseDocument extends Document {
  title: string;
  code: string;
  description: string;
  category?: string;
  thumbnailUrl?: string;
  duration?: string;
  durationWeeks?: number;
  level?: CourseLevel;
  deliveryMode: DeliveryMode;
  classDate?: string;
  classTime?: string;
  feeLKR: number;
  status: CourseStatus;
  isActive: boolean;
  teacherId?: mongoose.Types.ObjectId;
  createdBy?: mongoose.Types.ObjectId;
  whatIsIncluded?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ICourseAssignmentDocument extends Document {
  courseId: mongoose.Types.ObjectId;
  teacherId: mongoose.Types.ObjectId;
  assignedBy: mongoose.Types.ObjectId;
  assignedAt: Date;
  status: AssignmentStatus;
  removedAt?: Date;
  removedBy?: mongoose.Types.ObjectId;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const courseSchema = new Schema<ICourseDocument>(
  {
    title: {
      type: String,
      required: [true, 'Course title is required'],
      trim: true,
      maxlength: [150, 'Course title cannot exceed 150 characters'],
    },
    code: {
      type: String,
      required: [true, 'Course code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Course description is required'],
      trim: true,
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    category: {
      type: String,
      trim: true,
      default: '',
    },
    thumbnailUrl: {
      type: String,
      trim: true,
    },
    duration: {
      type: String,
      trim: true,
      default: '',
    },
    durationWeeks: {
      type: Number,
    },
    level: {
      type: String,
      enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'beginner', 'intermediate', 'advanced'],
      default: 'BEGINNER',
      uppercase: true,
    },
    deliveryMode: {
      type: String,
      enum: ['PHYSICAL', 'ONLINE', 'HYBRID', 'physical', 'online', 'hybrid'],
      default: 'PHYSICAL',
      uppercase: true,
    },
    classDate: {
      type: String,
      trim: true,
      default: '',
    },
    classTime: {
      type: String,
      trim: true,
      default: '',
    },
    feeLKR: {
      type: Number,
      default: 0,
      min: [0, 'Course fee cannot be negative'],
    },
    status: {
      type: String,
      enum: ['DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED'],
      default: 'DRAFT',
      index: true,
    },
    isActive: {
      type: Boolean,
      default: false,
      index: true,
    },
    teacherId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    whatIsIncluded: {
      type: [String],
      default: [],
    },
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

courseSchema.pre('save', function (next) {
  if (this.isModified('status')) {
    this.isActive = this.status === 'ACTIVE';
  }
  next();
});

export const CourseModel = mongoose.model<ICourseDocument>('Course', courseSchema);

const courseAssignmentSchema = new Schema<ICourseAssignmentDocument>(
  {
    courseId: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    teacherId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedAt: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'REMOVED'],
      default: 'ACTIVE',
      index: true,
    },
    removedAt: {
      type: Date,
    },
    removedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    notes: {
      type: String,
      trim: true,
    },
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

// Compound index to quickly find teacher assignments for a course and prevent duplicate active assignments
courseAssignmentSchema.index({ courseId: 1, teacherId: 1, status: 1 });
courseAssignmentSchema.index({ teacherId: 1, status: 1 });

export const CourseAssignmentModel = mongoose.model<ICourseAssignmentDocument>(
  'CourseAssignment',
  courseAssignmentSchema
);
