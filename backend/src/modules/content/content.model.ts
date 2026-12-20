import mongoose, { Schema, Document } from 'mongoose';
import { ContentStatus, LessonType, ResourceType } from './content.types';

// ==========================================
// 1. MODULE SCHEMA & MODEL
// ==========================================
export interface IModuleDocument extends Document {
  courseId: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  order: number;
  status: ContentStatus;
  createdBy: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const moduleSchema = new Schema<IModuleDocument>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 1000 },
    order: { type: Number, required: true, default: 1 },
    status: {
      type: String,
      enum: ['DRAFT', 'PUBLISHED', 'UNPUBLISHED'],
      default: 'DRAFT',
      index: true,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        delete ret.storageKey;
        delete ret.storageFilename;
        return ret;
      },
    },
  }
);

moduleSchema.index({ courseId: 1, order: 1 });
moduleSchema.index({ courseId: 1, status: 1 });

export const ModuleModel = mongoose.model<IModuleDocument>('Module', moduleSchema);

// ==========================================
// 2. LESSON SCHEMA & MODEL
// ==========================================
export interface ILessonDocument extends Document {
  courseId: mongoose.Types.ObjectId;
  moduleId: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  lessonType: LessonType;
  content?: string;
  order: number;
  estimatedDuration?: string;
  status: ContentStatus;
  createdBy: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const lessonSchema = new Schema<ILessonDocument>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    moduleId: { type: Schema.Types.ObjectId, ref: 'Module', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 2000 },
    lessonType: {
      type: String,
      enum: ['PDF', 'URL', 'TEXT'],
      required: true,
      default: 'TEXT',
    },
    content: { type: String, trim: true },
    order: { type: Number, required: true, default: 1 },
    estimatedDuration: { type: String, trim: true, maxlength: 50 },
    status: {
      type: String,
      enum: ['DRAFT', 'PUBLISHED', 'UNPUBLISHED'],
      default: 'DRAFT',
      index: true,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    publishedAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        delete ret.storageKey;
        delete ret.storageFilename;
        return ret;
      },
    },
  }
);

lessonSchema.index({ moduleId: 1, order: 1 });
lessonSchema.index({ courseId: 1, moduleId: 1, status: 1 });

export const LessonModel = mongoose.model<ILessonDocument>('Lesson', lessonSchema);

// ==========================================
// 3. MATERIAL SCHEMA & MODEL (PDFs)
// ==========================================
export interface IMaterialDocument extends Document {
  courseId: mongoose.Types.ObjectId;
  moduleId: mongoose.Types.ObjectId;
  lessonId: mongoose.Types.ObjectId;
  title: string;
  originalFilename: string;
  storageFilename: string;
  storageKey: string;
  mimeType: string;
  fileSize: number;
  materialType: 'PDF';
  uploadedBy: mongoose.Types.ObjectId;
  status: ContentStatus;
  createdAt: Date;
  updatedAt: Date;
}

const materialSchema = new Schema<IMaterialDocument>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    moduleId: { type: Schema.Types.ObjectId, ref: 'Module', required: true, index: true },
    lessonId: { type: Schema.Types.ObjectId, ref: 'Lesson', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    originalFilename: { type: String, required: true, trim: true },
    storageFilename: { type: String, required: true, unique: true },
    storageKey: { type: String, required: true, unique: true },
    mimeType: { type: String, required: true, default: 'application/pdf' },
    fileSize: { type: Number, required: true, min: 1 },
    materialType: { type: String, enum: ['PDF'], default: 'PDF', required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['DRAFT', 'PUBLISHED', 'UNPUBLISHED'],
      default: 'PUBLISHED',
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        delete ret.storageKey;
        delete ret.storageFilename;
        return ret;
      },
    },
  }
);

export const MaterialModel = mongoose.model<IMaterialDocument>('Material', materialSchema);

// ==========================================
// 4. EXTERNAL RESOURCE SCHEMA & MODEL (URLs)
// ==========================================
export interface IExternalResourceDocument extends Document {
  courseId: mongoose.Types.ObjectId;
  moduleId: mongoose.Types.ObjectId;
  lessonId: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  url: string;
  resourceType: ResourceType;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const externalResourceSchema = new Schema<IExternalResourceDocument>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    moduleId: { type: Schema.Types.ObjectId, ref: 'Module', required: true, index: true },
    lessonId: { type: Schema.Types.ObjectId, ref: 'Lesson', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 1000 },
    url: { type: String, required: true, trim: true },
    resourceType: {
      type: String,
      enum: ['GOOGLE_DRIVE', 'YOUTUBE', 'DOCUMENTATION', 'EXTERNAL_WEBSITE', 'OTHER'],
      default: 'EXTERNAL_WEBSITE',
      required: true,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        delete ret.storageKey;
        delete ret.storageFilename;
        return ret;
      },
    },
  }
);

export const ExternalResourceModel = mongoose.model<IExternalResourceDocument>(
  'ExternalResource',
  externalResourceSchema
);

// Backward-compatible alias
export const ContentModel = ModuleModel;
