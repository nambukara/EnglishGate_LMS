import { Response } from 'express';
import { AuthenticatedRequest } from '../../types';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { contentService } from './content.service';
import { auditLogService } from '../audit-logs/audit-logs.service';

export class ContentController {
  // ==========================================
  // MODULES
  // ==========================================
  public createModule = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const courseId = (req.params.courseId || req.body.courseId) as string;
    const moduleItem = await contentService.createModule(courseId, req.body, req.user!);
    ApiResponse.created(res, 'Course module created successfully', moduleItem);
  });

  public getModulesByCourse = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const modules = await contentService.getModulesByCourse(req.params.courseId as string, req.user!);
    ApiResponse.success(res, 'Course modules fetched successfully', modules);
  });

  public getModuleById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const moduleItem = await contentService.getModuleById(req.params.id as string, req.user!);
    ApiResponse.success(res, 'Module details fetched successfully', moduleItem);
  });

  public updateModule = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const moduleItem = await contentService.updateModule(req.params.id as string, req.body, req.user!);
    ApiResponse.success(res, 'Module updated successfully', moduleItem);
  });

  public reorderModule = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const moduleItem = await contentService.reorderModule(
      req.params.id as string,
      req.body.order,
      req.user!
    );
    ApiResponse.success(res, 'Module order updated successfully', moduleItem);
  });

  public publishModule = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const moduleItem = await contentService.setModulePublishStatus(
      req.params.id as string,
      'PUBLISHED',
      req.user!
    );
    ApiResponse.success(res, 'Module published successfully', moduleItem);
  });

  public unpublishModule = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const moduleItem = await contentService.setModulePublishStatus(
      req.params.id as string,
      'UNPUBLISHED',
      req.user!
    );
    ApiResponse.success(res, 'Module unpublished successfully', moduleItem);
  });

  public deleteModule = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const result = await contentService.deleteModule(req.params.id as string, req.user!);
    ApiResponse.success(res, 'Module deleted successfully', result);
  });

  // ==========================================
  // LESSONS
  // ==========================================
  public createLesson = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const lesson = await contentService.createLesson(req.params.moduleId as string, req.body, req.user!);
    ApiResponse.created(res, 'Lesson created successfully', lesson);
  });

  public getLessonsByModule = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const lessons = await contentService.getLessonsByModule(req.params.moduleId as string, req.user!);
    ApiResponse.success(res, 'Lessons fetched successfully', lessons);
  });

  public getLessonById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const lesson = await contentService.getLessonById(req.params.id as string, req.user!);
    ApiResponse.success(res, 'Lesson fetched successfully', lesson);
  });

  public updateLesson = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const lesson = await contentService.updateLesson(req.params.id as string, req.body, req.user!);
    ApiResponse.success(res, 'Lesson updated successfully', lesson);
  });

  public reorderLesson = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const lesson = await contentService.reorderLesson(
      req.params.id as string,
      req.body.order,
      req.user!
    );
    ApiResponse.success(res, 'Lesson order updated successfully', lesson);
  });

  public publishLesson = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const lesson = await contentService.setLessonPublishStatus(
      req.params.id as string,
      'PUBLISHED',
      req.user!
    );
    ApiResponse.success(res, 'Lesson published successfully', lesson);
  });

  public unpublishLesson = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const lesson = await contentService.setLessonPublishStatus(
      req.params.id as string,
      'UNPUBLISHED',
      req.user!
    );
    ApiResponse.success(res, 'Lesson unpublished successfully', lesson);
  });

  public deleteLesson = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const result = await contentService.deleteLesson(req.params.id as string, req.user!);
    ApiResponse.success(res, 'Lesson deleted successfully', result);
  });

  // ==========================================
  // MATERIALS (PDFs)
  // ==========================================
  public uploadMaterial = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const material = await contentService.uploadMaterial(
      req.params.lessonId as string,
      req.file as Express.Multer.File,
      req.body.title,
      req.user!
    );
    ApiResponse.created(res, 'PDF material uploaded successfully', material);
  });

  public uploadModuleMaterial = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const material = await contentService.uploadModuleMaterial(
      req.params.moduleId as string,
      req.file as Express.Multer.File,
      req.body.title,
      req.user!
    );
    ApiResponse.created(res, 'PDF material uploaded directly to module successfully', material);
  });

  public getMaterialsByLesson = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const materials = await contentService.getMaterialsByLesson(
      req.params.lessonId as string,
      req.user!
    );
    ApiResponse.success(res, 'Materials fetched successfully', materials);
  });

  public getMaterialsByModule = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const materials = await contentService.getMaterialsByModule(
      req.params.moduleId as string,
      req.user!
    );
    ApiResponse.success(res, 'Module materials fetched successfully', materials);
  });

  public getMaterialMetadata = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { material } = await contentService.getMaterialForFileAccess(
      req.params.id as string,
      req.user!
    );
    ApiResponse.success(res, 'Material metadata fetched successfully', material);
  });

  public viewMaterial = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { material, filePath } = await contentService.getMaterialForFileAccess(
      req.params.id as string,
      req.user!
    );

    // Audit log protected file access
    await auditLogService.log({
      actorId: req.user!.id,
      action: 'FILE_ACCESSED',
      metadata: {
        accessType: 'VIEW',
        materialId: material.id,
        courseId: material.courseId,
        filename: material.originalFilename,
      },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(material.originalFilename)}"`
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    res.sendFile(filePath);
  });

  public downloadMaterial = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { material, filePath } = await contentService.getMaterialForFileAccess(
      req.params.id as string,
      req.user!
    );

    // Audit log protected file download
    await auditLogService.log({
      actorId: req.user!.id,
      action: 'FILE_ACCESSED',
      metadata: {
        accessType: 'DOWNLOAD',
        materialId: material.id,
        courseId: material.courseId,
        filename: material.originalFilename,
      },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(material.originalFilename)}"`
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    res.download(filePath, material.originalFilename);
  });

  public deleteMaterial = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const result = await contentService.deleteMaterial(req.params.id as string, req.user!);
    ApiResponse.success(res, 'Material deleted successfully', result);
  });

  // ==========================================
  // EXTERNAL RESOURCES (URLs)
  // ==========================================
  public createResource = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const resource = await contentService.createResource(
      req.params.lessonId as string,
      req.body,
      req.user!
    );
    ApiResponse.created(res, 'External learning resource added successfully', resource);
  });

  public createModuleResource = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const resource = await contentService.createModuleResource(
      req.params.moduleId as string,
      req.body,
      req.user!
    );
    ApiResponse.created(res, 'External learning resource added directly to module successfully', resource);
  });

  public getResourcesByLesson = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const resources = await contentService.getResourcesByLesson(
      req.params.lessonId as string,
      req.user!
    );
    ApiResponse.success(res, 'External resources fetched successfully', resources);
  });

  public getResourcesByModule = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const resources = await contentService.getResourcesByModule(
      req.params.moduleId as string,
      req.user!
    );
    ApiResponse.success(res, 'Module external resources fetched successfully', resources);
  });

  public updateResource = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const resource = await contentService.updateResource(
      req.params.id as string,
      req.body,
      req.user!
    );
    ApiResponse.success(res, 'External resource updated successfully', resource);
  });

  public deleteResource = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const result = await contentService.deleteResource(req.params.id as string, req.user!);
    ApiResponse.success(res, 'External resource deleted successfully', result);
  });
}

export const contentController = new ContentController();
