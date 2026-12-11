export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'CENTER_MANAGER';

export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';

export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export interface StudentProfileData {
  id?: string;
  userId?: string;
  studentIdNumber?: string;
  isidNumber?: string;
  gradeLevel?: string;
  learningMode?: string;
  centerLocation?: string;
  parentName?: string;
  parentPhone?: string;
  guardianName?: string;
  guardianPhone?: string;
}

export interface User {
  id: string;
  userCode?: string;
  email: string;
  phoneNumber: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  status: AccountStatus;
  profileImage?: string;
  gender?: Gender;
  address?: string;
  birthday?: string;
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
  profile?: any;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
  active?: boolean;
}

export interface NavItem {
  title: string;
  href: string;
  iconName: string;
  badge?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
  errors?: unknown;
}

export interface SystemHealthData {
  status: string;
  timestamp: string;
  uptimeSeconds: number;
  environment: string;
  version: string;
  service: string;
}

export interface DatabaseHealthData {
  database: string;
  status: 'connected' | 'disconnected' | 'connecting';
  readyState: number;
  host?: string;
  name?: string;
  pingMs?: number;
}

export type CourseStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
export type DeliveryMode = 'PHYSICAL' | 'ONLINE' | 'HYBRID';
export type AssignmentStatus = 'ACTIVE' | 'REMOVED';

export interface Course {
  id: string;
  title: string;
  code: string;
  description: string;
  deliveryMode: DeliveryMode;
  feeLKR: number;
  thumbnailUrl?: string;
  classDate?: string;
  classTime?: string;
  status: CourseStatus;
  isActive: boolean;
  teacherId?: string;
  assignedTeacher?: {
    id: string;
    userCode?: string;
    firstName: string;
    lastName: string;
    email: string;
    profileImage?: string;
  };
  category?: string;
  duration?: string;
  durationWeeks?: number;
  whatIsIncluded?: string[];
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
    userCode?: string;
  } | string;
  createdAt: string;
  updatedAt: string;
  assignedTeachersCount?: number;
}

export interface CourseAssignment {
  id: string;
  courseId: string;
  teacherId: {
    id: string;
    userCode?: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
    profileImage?: string;
    status: AccountStatus;
  } | string;
  assignedBy: {
    id: string;
    firstName: string;
    lastName: string;
    userCode?: string;
  } | string;
  assignedAt: string;
  status: AssignmentStatus;
  removedAt?: string;
  removedBy?: {
    id: string;
    firstName: string;
    lastName: string;
    userCode?: string;
  } | string;
  notes?: string;
}

export interface TeacherUser {
  id: string;
  userCode?: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  status: AccountStatus;
  profileImage?: string;
  activeAssignmentsCount?: number;
  createdAt?: string;
}

export interface CourseStats {
  totalCourses: number;
  activeCourses: number;
  draftCourses: number;
  inactiveCourses: number;
  archivedCourses: number;
  totalAssignments: number;
}

export type ContentStatus = 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED';
export type LessonType = 'PDF' | 'URL' | 'TEXT';
export type ResourceType =
  | 'GOOGLE_DRIVE'
  | 'YOUTUBE'
  | 'DOCUMENTATION'
  | 'EXTERNAL_WEBSITE'
  | 'OTHER';

export interface CourseModule {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  order: number;
  status: ContentStatus;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
  lessonsCount?: number;
}

export interface Lesson {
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
  createdBy?: string;
  updatedBy?: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  materials?: Material[];
  resources?: ExternalResource[];
}

export interface Material {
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
  uploadedBy?: string;
  status: ContentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ExternalResource {
  id: string;
  courseId: string;
  moduleId: string;
  lessonId: string;
  title: string;
  description?: string;
  url: string;
  resourceType: ResourceType;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// ZOOM & ONLINE CLASSES (WEEK 6)
// ==========================================

export type ZoomMeetingStatus = 'SCHEDULED' | 'LIVE' | 'COMPLETED' | 'CANCELLED';

export type ZoomRecordingStatus = 'PROCESSING' | 'COMPLETED' | 'DELETED';

export interface ZoomMeeting {
  id: string;
  _id?: string;
  courseId: string | { _id: string; id: string; title: string; code: string };
  lessonId?: string | { _id: string; id: string; title: string };
  teacherId: string | { _id: string; id: string; firstName: string; lastName: string; email: string };
  zoomMeetingId: string;
  topic: string;
  agenda?: string;
  startTime: string;
  durationMinutes: number;
  timezone: string;
  joinUrl: string;
  startUrl?: string; // Host only
  passcode?: string;
  status: ZoomMeetingStatus;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ZoomRecording {
  id: string;
  _id?: string;
  zoomMeetingId: string;
  recordingId: string;
  courseId: string | { _id: string; id: string; title: string; code: string };
  lessonId?: string;
  recordingType: string;
  recordingStart: string;
  recordingEnd: string;
  durationMinutes: number;
  recordingStatus: ZoomRecordingStatus;
  playbackUrl: string;
  downloadUrl?: string;
  published: boolean;
  fileSizeBytes?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateZoomMeetingInput {
  courseId: string;
  lessonId?: string;
  topic: string;
  agenda?: string;
  startTime: string; // ISO string
  durationMinutes: number;
  passcode?: string;
  timezone?: string;
}

export interface JoinMeetingResponse {
  zoomMeetingId: string;
  topic: string;
  agenda?: string;
  joinUrl: string;
  passcode?: string;
  startTime: string;
  durationMinutes: number;
  status: ZoomMeetingStatus;
  courseId: string;
  displayName?: string;
  studentIdNumber?: string;
}

export interface RecordingAccessResponse {
  recordingId: string;
  topic: string;
  courseId: string;
  lessonId?: string;
  playbackUrl: string;
  durationMinutes: number;
  recordingStart: string;
}

export interface ZoomIntegrationStatus {
  configured: boolean;
  hasAccountId: boolean;
  hasClientId: boolean;
  hasClientSecret: boolean;
  hasWebhookSecret: boolean;
  apiBaseUrl: string;
  status: 'CONNECTED' | 'PARTIALLY_CONFIGURED' | 'NOT_CONFIGURED';
}

// ==========================================
// COURSE ENROLLMENTS
// ==========================================

export type EnrollmentStatus = 'active' | 'completed' | 'suspended' | 'cancelled';
export type StudentEnrollmentLearningMode = 'physical' | 'online' | 'hybrid';

export interface EnrolledStudentItem {
  enrollmentId: string;
  enrolledAt: string;
  status: EnrollmentStatus;
  learningMode: StudentEnrollmentLearningMode;
  notes?: string;
  student: {
    studentRecordId: string;
    userId: string;
    userCode: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
    profileImage?: string;
    status: string;
  };
  enrolledBy?: {
    id: string;
    firstName: string;
    lastName: string;
    userCode?: string;
  };
}

export interface CourseEnrolledStudentsResponse {
  course: {
    id: string;
    title: string;
    code: string;
    deliveryMode: string;
    feeLKR: number;
  };
  enrollments: EnrolledStudentItem[];
  totalEnrolled: number;
}

export interface MyEnrolledCourseItem {
  enrollment: {
    id: string;
    status: EnrollmentStatus;
    learningMode: StudentEnrollmentLearningMode;
    enrolledAt: string;
  };
  course: Course;
}

export * from '@/services/attendance';

export interface TeacherSocialLinks {
  linkedin?: string;
  website?: string;
  twitter?: string;
  facebook?: string;
}

export interface TeacherPublicProfile {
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
  socialLinks: TeacherSocialLinks;
  isFeatured: boolean;
  activeCoursesCount: number;
}

export interface TeacherProfileDetailResponse {
  teacher: TeacherPublicProfile;
  courses: Course[];
  relatedTeachers: TeacherPublicProfile[];
}

export interface AdminTeacherProfile {
  id: string;
  userId: string;
  userCode?: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  status: string;
  profileImage: string;
  specialization: string[];
  bio: string;
  qualifications: string[];
  experienceYears: number;
  isPublic: boolean;
  isFeatured: boolean;
  slug?: string;
  showContactNumber: boolean;
  publicContactNumber?: string;
  socialLinks: TeacherSocialLinks;
  activeCoursesCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpdateTeacherProfilePayload {
  isPublic?: boolean;
  isFeatured?: boolean;
  slug?: string;
  specialization?: string[];
  bio?: string;
  qualifications?: string[];
  experienceYears?: number;
  showContactNumber?: boolean;
  publicContactNumber?: string;
  socialLinks?: TeacherSocialLinks;
  profileImage?: string;
}




