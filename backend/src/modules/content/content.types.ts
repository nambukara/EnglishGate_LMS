export type ContentType = 'pdf' | 'video' | 'audio' | 'article' | 'quiz';

export interface IContentItem {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  type: ContentType;
  fileUrl?: string;
  orderIndex: number;
  isPublished: boolean;
}

export interface CreateContentDto {
  courseId: string;
  title: string;
  description?: string;
  type: ContentType;
  fileUrl?: string;
  orderIndex?: number;
}

