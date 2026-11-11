export type ContentStatus = 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED';
export type LessonType = 'PDF' | 'URL' | 'TEXT';
export type ResourceType =
  | 'GOOGLE_DRIVE'
  | 'YOUTUBE'
  | 'DOCUMENTATION'
  | 'EXTERNAL_WEBSITE'
  | 'OTHER';

export interface IModule {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  order: number;
  status: ContentStatus;
  createdBy: string;
  updatedBy?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  lessonsCount?: number;
}

export interface ILesson {
  id: string;
  courseId: string;
  moduleId: string;
  title: string;
  description?: string;
  lessonType: LessonType;
  content?: string;
  order: number;
  estimatedDuration?: string;
  status: ContentStatus;
  createdBy: string;
  updatedBy?: string;
  publishedAt?: Date | string;
  createdAt: Date | string;
  updatedAt: Date | string;
  materials?: IMaterial[];
  resources?: IExternalResource[];
}

export interface IMaterial {
  id: string;
  courseId: string;
  moduleId: string;
  lessonId: string;
  title: string;
  originalFilename: string;
  storageFilename: string;
  storageKey: string;
  mimeType: string;
  fileSize: number;
  materialType: 'PDF';
  uploadedBy: string;
  status: ContentStatus;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface IExternalResource {
  id: string;
  courseId: string;
  moduleId: string;
  lessonId: string;
  title: string;
  description?: string;
  url: string;
  resourceType: ResourceType;
  createdBy: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

// DTOs
export interface CreateModuleDto {
  title: string;
  description?: string;
  order?: number;
  status?: ContentStatus;
}

export interface UpdateModuleDto {
  title?: string;
  description?: string;
  order?: number;
  status?: ContentStatus;
}

export interface CreateLessonDto {
  title: string;
  description?: string;
  lessonType: LessonType;
  content?: string;
  order?: number;
  estimatedDuration?: string;
  status?: ContentStatus;
}

export interface UpdateLessonDto {
  title?: string;
  description?: string;
  lessonType?: LessonType;
  content?: string;
  order?: number;
  estimatedDuration?: string;
  status?: ContentStatus;
}

export interface CreateResourceDto {
  title: string;
  description?: string;
  url: string;
  resourceType?: ResourceType;
}

export interface UpdateResourceDto {
  title?: string;
  description?: string;
  url?: string;
  resourceType?: ResourceType;
}
