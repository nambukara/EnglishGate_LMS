import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../../types';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { teacherService } from './teachers.service';

export class TeacherController {
  // =========================================================================
  // PUBLIC ENDPOINTS
  // =========================================================================

  public getPublicTeachers = asyncHandler(async (req: Request, res: Response) => {
    const { teachers, pagination } = await teacherService.getPublicTeachers(req.query as any);
    ApiResponse.paginated(res, 'Active public teachers retrieved successfully', teachers, pagination);
  });

  public getFeaturedPublicTeachers = asyncHandler(async (req: Request, res: Response) => {
    const limit = req.query.limit ? Number(req.query.limit) : 3;
    const teachers = await teacherService.getFeaturedPublicTeachers(limit);
    ApiResponse.success(res, 'Featured public teachers retrieved successfully', teachers);
  });

  public getPublicTeacherBySlug = asyncHandler(async (req: Request, res: Response) => {
    const slug = (req.params.slug || req.params.id) as string;
    const data = await teacherService.getPublicTeacherBySlug(slug);
    ApiResponse.success(res, 'Teacher public profile retrieved successfully', data);
  });

  // =========================================================================
  // ADMIN PROFILE MANAGEMENT ENDPOINTS
  // =========================================================================

  public getAdminProfiles = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const profiles = await teacherService.getAdminTeacherProfiles(req.query as any);
    ApiResponse.success(res, 'Teacher administrative profiles fetched successfully', profiles);
  });

  public getAdminProfileById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const profile = await teacherService.getTeacherProfileForAdmin(req.params.id as string);
    ApiResponse.success(res, 'Teacher profile details fetched successfully', profile);
  });

  public updateProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const teacherId = (req.params.teacherId || req.params.id) as string;
    const updated = await teacherService.updateTeacherProfile(teacherId, req.body);
    ApiResponse.success(res, 'Teacher public profile updated successfully', updated);
  });

  public toggleVisibility = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const teacherId = (req.params.teacherId || req.params.id) as string;
    const { isPublic } = req.body;
    const result = await teacherService.toggleTeacherVisibility(teacherId, isPublic);
    ApiResponse.success(res, `Teacher public profile visibility set to ${isPublic ? 'PUBLIC' : 'HIDDEN'}`, result);
  });

  public toggleFeatured = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const teacherId = (req.params.teacherId || req.params.id) as string;
    const { isFeatured } = req.body;
    const result = await teacherService.toggleTeacherFeatured(teacherId, isFeatured);
    ApiResponse.success(res, `Teacher featured status set to ${isFeatured ? 'FEATURED' : 'STANDARD'}`, result);
  });

  public removeProfileImage = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const teacherId = (req.params.teacherId || req.params.id) as string;
    const result = await teacherService.removeTeacherProfileImage(teacherId);
    ApiResponse.success(res, 'Teacher profile image removed successfully', result);
  });

  // =========================================================================
  // EXISTING METHODS (BACKWARD COMPATIBLE)
  // =========================================================================

  public getAll = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const teachers = await teacherService.getAllTeachers(search);
    ApiResponse.success(res, 'Teachers fetched successfully', teachers);
  });

  public getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const teacher = await teacherService.getTeacherById(req.params.id as string, req.user);
    ApiResponse.success(res, 'Teacher fetched successfully', teacher);
  });

  public create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const teacher = await teacherService.createTeacher(req.body);
    ApiResponse.created(res, 'Teacher profile created successfully', teacher);
  });

  public getMyCourses = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const courses = await teacherService.getTeacherAssignedCourses(req.user!.id, req.user!);
    ApiResponse.success(res, 'Assigned courses fetched successfully', courses);
  });

  public getCoursesByTeacherId = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const courses = await teacherService.getTeacherAssignedCourses(req.params.id as string, req.user!);
    ApiResponse.success(res, 'Teacher assigned courses fetched successfully', courses);
  });
}

export const teacherController = new TeacherController();
