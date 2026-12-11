import { ITeacherSocialLinks } from './teachers.model';

export interface ITeacherProfile {
  id: string;
  userId: string;
  teacherIdNumber: string; // e.g. "TCH-0001"
  specialization: string[];
  bio?: string;
  hourlyRateLKR?: number;
  isPublic?: boolean;
  isFeatured?: boolean;
  slug?: string;
  qualifications?: string[];
  experienceYears?: number;
  showContactNumber?: boolean;
  publicContactNumber?: string;
  socialLinks?: ITeacherSocialLinks;
  profileImage?: string;
}

export interface CreateTeacherDto {
  userId: string;
  teacherIdNumber: string;
  specialization: string[];
  bio?: string;
  hourlyRateLKR?: number;
}

export interface UpdateTeacherProfileInput {
  isPublic?: boolean;
  isFeatured?: boolean;
  slug?: string;
  specialization?: string[];
  bio?: string;
  qualifications?: string[];
  experienceYears?: number;
  showContactNumber?: boolean;
  publicContactNumber?: string;
  socialLinks?: ITeacherSocialLinks;
  profileImage?: string;
}

export interface PublicTeacherSummary {
  id: string;
  userId: string;
  userCode?: string;
  slug: string;
  name: string;
  firstName: string;
  lastName: string;
  specialization: string[];
  bio: string;
  qualifications: string[];
  experienceYears: number;
  profileImage: string;
  phoneNumber?: string;
  showContactNumber: boolean;
  socialLinks: ITeacherSocialLinks;
  isFeatured: boolean;
  activeCoursesCount: number;
}
