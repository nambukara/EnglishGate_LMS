import mongoose from 'mongoose';
import {
  moduleRepository,
  lessonRepository,
  materialRepository,
  externalResourceRepository,
} from './content.repository';
import {
  CreateModuleDto,
  UpdateModuleDto,
  CreateLessonDto,
  UpdateLessonDto,
  CreateResourceDto,
  UpdateResourceDto,
  ContentStatus,
  IModule,
  ILesson,
  IMaterial,
  IExternalResource,
} from './content.types';
import { CourseModel } from '../courses/courses.model';
import { courseAccessService } from '../../services/course-access.service';
import { storageService } from '../../services/storage.service';
import { auditLogService } from '../audit-logs/audit-logs.service';
import { ApiError } from '../../utils/apiError';
import { isSafeUrl } from '../../utils/regex';
import { AuthenticatedUser } from '../../types';

export class ContentService {
  private moduleRepo = moduleRepository;
  private lessonRepo = lessonRepository;
  private materialRepo = materialRepository;
  private resourceRepo = externalResourceRepository;

  // =========================================================================
  // HELPER: AUTHORIZATION FOR MANAGING (ADMIN OR ASSIGNED TEACHER)
  // =========================================================================
  private async assertCanManageCourse(user: AuthenticatedUser, courseId: string) {
    if (user.role === 'ADMIN' || user.role === 'CENTER_MANAGER') return;

    if (user.role === 'TEACHER') {
      const isAssigned = await courseAccessService.canTeacherManageCourse(user.id, courseId);
      if (!isAssigned) {
        throw ApiError.forbidden(
          'Access forbidden: You are not assigned to manage content for this course.'
        );
      }
      return;
    }

    throw ApiError.forbidden('Access forbidden: Only Administrators and assigned Faculty Teachers can manage course content.');
  }

  // =========================================================================
  // MODULE SERVICES
  // =========================================================================
  public async createModule(
    courseId: string,
    dto: CreateModuleDto,
    user: AuthenticatedUser
  ): Promise<IModule> {
    const course = await CourseModel.findById(courseId).exec();
    if (!course) throw ApiError.notFound('Course not found');

    await this.assertCanManageCourse(user, courseId);

    const order = dto.order ?? (await this.moduleRepo.getNextOrder(courseId));

    const moduleDoc = await this.moduleRepo.create({
      courseId: new mongoose.Types.ObjectId(courseId),
      title: dto.title.trim(),
      description: dto.description?.trim(),
      order,
      status: dto.status || 'DRAFT',
      createdBy: new mongoose.Types.ObjectId(user.id),
      updatedBy: new mongoose.Types.ObjectId(user.id),
    } as any);

    await auditLogService.log({
      actorId: user.id,
      action: 'COURSE_CREATE',
      metadata: { moduleId: moduleDoc.id, courseId, title: moduleDoc.title },
    });

    return (moduleDoc.toJSON ? moduleDoc.toJSON() : moduleDoc) as unknown as IModule;
  }

  public async getModulesByCourse(
    courseId: string,
    user: AuthenticatedUser
  ): Promise<IModule[]> {
    const access = await courseAccessService.verifyAccess(user, courseId);
    if (!access.allowed) {
      throw ApiError.forbidden(access.reason || 'Not authorized to access this course content');
    }

    const onlyPublished = user.role === 'STUDENT';
    const modules = await this.moduleRepo.findByCourseId(courseId, onlyPublished);

    // Attach lessons count
    const enriched = await Promise.all(
      modules.map(async (m) => {
        const item = (m.toJSON ? m.toJSON() : m) as unknown as IModule;
        const lessons = await this.lessonRepo.findByModuleId(item.id, onlyPublished);
        item.lessonsCount = lessons.length;
        return item;
      })
    );

    return enriched;
  }

  public async getModuleById(id: string, user: AuthenticatedUser): Promise<IModule> {
    const moduleDoc = await this.moduleRepo.findById(id);
    if (!moduleDoc) throw ApiError.notFound('Module not found');

    const courseId = moduleDoc.courseId.toString();
    const access = await courseAccessService.verifyAccess(user, courseId);
    if (!access.allowed) {
      throw ApiError.forbidden(access.reason || 'Not authorized to access this course content');
    }

    if (user.role === 'STUDENT' && moduleDoc.status !== 'PUBLISHED') {
      throw ApiError.forbidden('This module is not currently published');
    }

    return (moduleDoc.toJSON ? moduleDoc.toJSON() : moduleDoc) as unknown as IModule;
  }

  public async updateModule(
    id: string,
    dto: UpdateModuleDto,
    user: AuthenticatedUser
  ): Promise<IModule> {
    const moduleDoc = await this.moduleRepo.findById(id);
    if (!moduleDoc) throw ApiError.notFound('Module not found');

    await this.assertCanManageCourse(user, moduleDoc.courseId.toString());

    if (dto.title !== undefined) moduleDoc.title = dto.title.trim();
    if (dto.description !== undefined) moduleDoc.description = dto.description.trim();
    if (dto.order !== undefined) moduleDoc.order = dto.order;
    if (dto.status !== undefined) moduleDoc.status = dto.status;
    moduleDoc.updatedBy = new mongoose.Types.ObjectId(user.id);

    const updated = await moduleDoc.save();
    return (updated.toJSON ? updated.toJSON() : updated) as unknown as IModule;
  }

  public async reorderModule(
    id: string,
    newOrder: number,
    user: AuthenticatedUser
  ): Promise<IModule> {
    return this.updateModule(id, { order: newOrder }, user);
  }

  public async setModulePublishStatus(
    id: string,
    status: ContentStatus,
    user: AuthenticatedUser
  ): Promise<IModule> {
    return this.updateModule(id, { status }, user);
  }

  public async deleteModule(id: string, user: AuthenticatedUser): Promise<{ id: string; message: string }> {
    const moduleDoc = await this.moduleRepo.findById(id);
    if (!moduleDoc) throw ApiError.notFound('Module not found');

    await this.assertCanManageCourse(user, moduleDoc.courseId.toString());

    // Clean up all lessons and materials under this module
    const lessons = await this.lessonRepo.findByModuleId(id);
    for (const lesson of lessons) {
      await this.deleteLesson(lesson.id, user);
    }

    await this.moduleRepo.delete(id);
    return { id, message: 'Module and associated lessons deleted successfully' };
  }

  // =========================================================================
  // LESSON SERVICES
  // =========================================================================
  public async createLesson(
    moduleId: string,
    dto: CreateLessonDto,
    user: AuthenticatedUser
  ): Promise<ILesson> {
    const moduleDoc = await this.moduleRepo.findById(moduleId);
    if (!moduleDoc) throw ApiError.notFound('Parent module not found');

    const courseId = moduleDoc.courseId.toString();
    await this.assertCanManageCourse(user, courseId);

    const order = dto.order ?? (await this.lessonRepo.getNextOrder(moduleId));
    const publishedAt = dto.status === 'PUBLISHED' ? new Date() : undefined;

    const lessonDoc = await this.lessonRepo.create({
      courseId: moduleDoc.courseId,
      moduleId: new mongoose.Types.ObjectId(moduleId),
      title: dto.title.trim(),
      description: dto.description?.trim(),
      lessonType: dto.lessonType,
      content: dto.content?.trim(),
      order,
      estimatedDuration: dto.estimatedDuration?.trim(),
      status: dto.status || 'DRAFT',
      createdBy: new mongoose.Types.ObjectId(user.id),
      updatedBy: new mongoose.Types.ObjectId(user.id),
      publishedAt,
    } as any);

    return (lessonDoc.toJSON ? lessonDoc.toJSON() : lessonDoc) as unknown as ILesson;
  }

  public async getLessonsByModule(
    moduleId: string,
    user: AuthenticatedUser
  ): Promise<ILesson[]> {
    const moduleDoc = await this.moduleRepo.findById(moduleId);
    if (!moduleDoc) throw ApiError.notFound('Module not found');

    const courseId = moduleDoc.courseId.toString();
    const access = await courseAccessService.verifyAccess(user, courseId);
    if (!access.allowed) {
      throw ApiError.forbidden(access.reason || 'Not authorized to access this course content');
    }

    if (user.role === 'STUDENT' && moduleDoc.status !== 'PUBLISHED') {
      throw ApiError.forbidden('This module is not published');
    }

    const onlyPublished = user.role === 'STUDENT';
    const lessons = await this.lessonRepo.findByModuleId(moduleId, onlyPublished);

    // Populate materials and external resources
    const populated = await Promise.all(
      lessons.map(async (l) => {
        const item = (l.toJSON ? l.toJSON() : l) as unknown as ILesson;
        const [materials, resources] = await Promise.all([
          this.materialRepo.findByLessonId(item.id, onlyPublished),
          this.resourceRepo.findByLessonId(item.id),
        ]);
        item.materials = materials.map((m) => (m.toJSON ? m.toJSON() : m) as unknown as IMaterial);
        item.resources = resources.map((r) => (r.toJSON ? r.toJSON() : r) as unknown as IExternalResource);
        return item;
      })
    );

    return populated;
  }

  public async getLessonById(id: string, user: AuthenticatedUser): Promise<ILesson> {
    const lesson = await this.lessonRepo.findById(id);
    if (!lesson) throw ApiError.notFound('Lesson not found');

    const courseId = lesson.courseId.toString();
    const access = await courseAccessService.verifyAccess(user, courseId);
    if (!access.allowed) {
      throw ApiError.forbidden(access.reason || 'Not authorized to access this course content');
    }

    if (user.role === 'STUDENT') {
      if (lesson.status !== 'PUBLISHED') {
        throw ApiError.forbidden('This lesson is not published');
      }
      const parentModule = await this.moduleRepo.findById(lesson.moduleId.toString());
      if (parentModule && parentModule.status !== 'PUBLISHED') {
        throw ApiError.forbidden('This lesson belongs to an unpublished module');
      }
    }

    const onlyPublished = user.role === 'STUDENT';
    const [materials, resources] = await Promise.all([
      this.materialRepo.findByLessonId(id, onlyPublished),
      this.resourceRepo.findByLessonId(id),
    ]);

    const result = (lesson.toJSON ? lesson.toJSON() : lesson) as unknown as ILesson;
    result.materials = materials.map((m) => (m.toJSON ? m.toJSON() : m) as unknown as IMaterial);
    result.resources = resources.map((r) => (r.toJSON ? r.toJSON() : r) as unknown as IExternalResource);

    return result;
  }

  public async updateLesson(
    id: string,
    dto: UpdateLessonDto,
    user: AuthenticatedUser
  ): Promise<ILesson> {
    const lesson = await this.lessonRepo.findById(id);
    if (!lesson) throw ApiError.notFound('Lesson not found');

    await this.assertCanManageCourse(user, lesson.courseId.toString());

    if (dto.title !== undefined) lesson.title = dto.title.trim();
    if (dto.description !== undefined) lesson.description = dto.description.trim();
    if (dto.lessonType !== undefined) lesson.lessonType = dto.lessonType;
    if (dto.content !== undefined) lesson.content = dto.content.trim();
    if (dto.order !== undefined) lesson.order = dto.order;
    if (dto.estimatedDuration !== undefined) lesson.estimatedDuration = dto.estimatedDuration.trim();
    if (dto.status !== undefined) {
      lesson.status = dto.status;
      if (dto.status === 'PUBLISHED' && !lesson.publishedAt) {
        lesson.publishedAt = new Date();
      }
    }
    lesson.updatedBy = new mongoose.Types.ObjectId(user.id);

    const updated = await lesson.save();
    return (updated.toJSON ? updated.toJSON() : updated) as unknown as ILesson;
  }

  public async reorderLesson(
    id: string,
    newOrder: number,
    user: AuthenticatedUser
  ): Promise<ILesson> {
    return this.updateLesson(id, { order: newOrder }, user);
  }

  public async setLessonPublishStatus(
    id: string,
    status: ContentStatus,
    user: AuthenticatedUser
  ): Promise<ILesson> {
    return this.updateLesson(id, { status }, user);
  }

  public async deleteLesson(id: string, user: AuthenticatedUser): Promise<{ id: string; message: string }> {
    const lesson = await this.lessonRepo.findById(id);
    if (!lesson) throw ApiError.notFound('Lesson not found');

    await this.assertCanManageCourse(user, lesson.courseId.toString());

    // Clean up all physical PDF materials
    const materials = await this.materialRepo.findByLessonId(id);
    for (const mat of materials) {
      await storageService.deleteFile(mat.storageKey);
      await this.materialRepo.delete(mat.id);
    }

    // Clean up external resources
    const resources = await this.resourceRepo.findByLessonId(id);
    for (const res of resources) {
      await this.resourceRepo.delete(res.id);
    }

    await this.lessonRepo.delete(id);
    return { id, message: 'Lesson and materials deleted successfully' };
  }

  // =========================================================================
  // MATERIAL (PDF) SERVICES
  // =========================================================================
  public async uploadMaterial(
    lessonId: string,
    file: Express.Multer.File,
    title: string | undefined,
    user: AuthenticatedUser
  ): Promise<IMaterial> {
    if (!file) {
      throw ApiError.badRequest('No file uploaded. Please provide a PDF document.');
    }

    const lesson = await this.lessonRepo.findById(lessonId);
    if (!lesson) throw ApiError.notFound('Lesson not found');

    const courseId = lesson.courseId.toString();
    await this.assertCanManageCourse(user, courseId);

    // Save PDF through storage abstraction with magic bytes validation
    const saved = await storageService.saveFile(
      courseId,
      file.originalname,
      file.buffer,
      file.mimetype
    );

    const materialDoc = await this.materialRepo.create({
      courseId: lesson.courseId,
      moduleId: lesson.moduleId,
      lessonId: lesson._id as mongoose.Types.ObjectId,
      title: (title || file.originalname.replace(/\.[^/.]+$/, '')).trim(),
      originalFilename: saved.originalFilename,
      storageFilename: saved.storageFilename,
      storageKey: saved.storageKey,
      mimeType: saved.mimeType,
      fileSize: saved.fileSize,
      materialType: 'PDF',
      uploadedBy: new mongoose.Types.ObjectId(user.id),
      status: 'PUBLISHED',
    } as any);

    await auditLogService.log({
      actorId: user.id,
      action: 'COURSE_UPDATE',
      metadata: {
        materialId: materialDoc.id,
        courseId,
        lessonId,
        filename: saved.originalFilename,
      },
    });

    return (materialDoc.toJSON ? materialDoc.toJSON() : materialDoc) as unknown as IMaterial;
  }

  public async uploadModuleMaterial(
    moduleId: string,
    file: Express.Multer.File,
    title: string | undefined,
    user: AuthenticatedUser
  ): Promise<IMaterial> {
    if (!file) {
      throw ApiError.badRequest('No file uploaded. Please provide a PDF document.');
    }

    const moduleDoc = await this.moduleRepo.findById(moduleId);
    if (!moduleDoc) throw ApiError.notFound('Module not found');

    const courseId = moduleDoc.courseId.toString();
    await this.assertCanManageCourse(user, courseId);

    const cleanTitle = (title || file.originalname.replace(/\.[^/.]+$/, '')).trim();
    const nextOrder = await this.lessonRepo.getNextOrder(moduleId);

    // Auto-create lesson wrapper for the PDF material in this module (rollback on upload failure)
    const lessonDoc = await this.lessonRepo.create({
      courseId: moduleDoc.courseId,
      moduleId: moduleDoc._id as mongoose.Types.ObjectId,
      title: cleanTitle,
      description: `PDF Document: ${file.originalname}`,
      lessonType: 'PDF',
      order: nextOrder,
      status: 'PUBLISHED',
      createdBy: new mongoose.Types.ObjectId(user.id),
      updatedBy: new mongoose.Types.ObjectId(user.id),
      publishedAt: new Date(),
    } as any);

    try {
      return await this.uploadMaterial(lessonDoc.id, file, cleanTitle, user);
    } catch (err) {
      await this.lessonRepo.delete(lessonDoc.id).catch(() => undefined);
      throw err;
    }
  }

  public async getMaterialsByModule(
    moduleId: string,
    user: AuthenticatedUser
  ): Promise<IMaterial[]> {
    const moduleDoc = await this.moduleRepo.findById(moduleId);
    if (!moduleDoc) throw ApiError.notFound('Module not found');

    const courseId = moduleDoc.courseId.toString();
    const access = await courseAccessService.verifyAccess(user, courseId);
    if (!access.allowed) {
      throw ApiError.forbidden(access.reason || 'Access denied');
    }

    if (user.role === 'STUDENT' && moduleDoc.status !== 'PUBLISHED') {
      throw ApiError.forbidden('This module is not published');
    }

    const onlyPublished = user.role === 'STUDENT';
    const materials = await this.materialRepo.findByModuleId(moduleId, onlyPublished);
    return materials.map((m) => (m.toJSON ? m.toJSON() : m) as unknown as IMaterial);
  }

  public async getMaterialsByLesson(
    lessonId: string,
    user: AuthenticatedUser
  ): Promise<IMaterial[]> {
    const lesson = await this.lessonRepo.findById(lessonId);
    if (!lesson) throw ApiError.notFound('Lesson not found');

    const courseId = lesson.courseId.toString();
    const access = await courseAccessService.verifyAccess(user, courseId);
    if (!access.allowed) {
      throw ApiError.forbidden(access.reason || 'Access denied');
    }

    if (user.role === 'STUDENT') {
      if (lesson.status !== 'PUBLISHED') {
        throw ApiError.forbidden('This lesson is not published');
      }
      const parentModule = await this.moduleRepo.findById(lesson.moduleId.toString());
      if (parentModule && parentModule.status !== 'PUBLISHED') {
        throw ApiError.forbidden('This module is not published');
      }
    }

    const onlyPublished = user.role === 'STUDENT';
    const materials = await this.materialRepo.findByLessonId(lessonId, onlyPublished);
    return materials.map((m) => (m.toJSON ? m.toJSON() : m) as unknown as IMaterial);
  }

  public async getMaterialForFileAccess(
    materialId: string,
    user: AuthenticatedUser
  ): Promise<{ material: IMaterial; filePath: string }> {
    const material = await this.materialRepo.findById(materialId);
    if (!material) throw ApiError.notFound('Material document not found');

    const courseId = material.courseId.toString();
    const access = await courseAccessService.verifyAccess(user, courseId);
    if (!access.allowed) {
      throw ApiError.forbidden(access.reason || 'You are not authorized to view or download this material');
    }

    // Students cannot view unpublished materials, or materials inside unpublished lessons/modules
    if (user.role === 'STUDENT') {
      if (material.status !== 'PUBLISHED') {
        throw ApiError.forbidden('This material is not published');
      }
      const [parentModule, parentLesson] = await Promise.all([
        material.moduleId ? this.moduleRepo.findById(material.moduleId.toString()) : null,
        material.lessonId ? this.lessonRepo.findById(material.lessonId.toString()) : null,
      ]);
      if ((parentModule && parentModule.status !== 'PUBLISHED') || (parentLesson && parentLesson.status !== 'PUBLISHED')) {
        throw ApiError.forbidden('This material belongs to unpublished course content');
      }
    }

    const exists = await storageService.fileExists(material.storageKey);
    if (!exists) {
      throw ApiError.notFound('Physical document file missing from storage repository');
    }

    const filePath = storageService.getFilePath(material.storageKey);
    return {
      material: (material.toJSON ? material.toJSON() : material) as unknown as IMaterial,
      filePath,
    };
  }

  public async deleteMaterial(
    materialId: string,
    user: AuthenticatedUser
  ): Promise<{ id: string; message: string }> {
    const material = await this.materialRepo.findById(materialId);
    if (!material) throw ApiError.notFound('Material not found');

    await this.assertCanManageCourse(user, material.courseId.toString());

    await storageService.deleteFile(material.storageKey);
    await this.materialRepo.delete(materialId);

    return { id: materialId, message: 'PDF material removed successfully' };
  }

  // =========================================================================
  // EXTERNAL RESOURCE SERVICES (URLs)
  // =========================================================================
  public async createResource(
    lessonId: string,
    dto: CreateResourceDto,
    user: AuthenticatedUser
  ): Promise<IExternalResource> {
    const lesson = await this.lessonRepo.findById(lessonId);
    if (!lesson) throw ApiError.notFound('Lesson not found');

    const courseId = lesson.courseId.toString();
    await this.assertCanManageCourse(user, courseId);

    if (!isSafeUrl(dto.url.trim())) {
      throw ApiError.badRequest('External resource URL must use a valid http:// or https:// protocol');
    }

    const resourceDoc = await this.resourceRepo.create({
      courseId: lesson.courseId,
      moduleId: lesson.moduleId,
      lessonId: lesson._id as mongoose.Types.ObjectId,
      title: dto.title.trim(),
      description: dto.description?.trim(),
      url: dto.url.trim(),
      resourceType: dto.resourceType || 'EXTERNAL_WEBSITE',
      createdBy: new mongoose.Types.ObjectId(user.id),
    } as any);

    return (resourceDoc.toJSON ? resourceDoc.toJSON() : resourceDoc) as unknown as IExternalResource;
  }

  public async createModuleResource(
    moduleId: string,
    dto: CreateResourceDto,
    user: AuthenticatedUser
  ): Promise<IExternalResource> {
    const moduleDoc = await this.moduleRepo.findById(moduleId);
    if (!moduleDoc) throw ApiError.notFound('Module not found');

    const courseId = moduleDoc.courseId.toString();
    await this.assertCanManageCourse(user, courseId);

    const cleanTitle = dto.title.trim();
    const nextOrder = await this.lessonRepo.getNextOrder(moduleId);

    if (!isSafeUrl(dto.url.trim())) {
      throw ApiError.badRequest('External resource URL must use a valid http:// or https:// protocol');
    }

    // Auto-create lesson wrapper for the Link resource in this module (rollback on failure)
    const lessonDoc = await this.lessonRepo.create({
      courseId: moduleDoc.courseId,
      moduleId: moduleDoc._id as mongoose.Types.ObjectId,
      title: cleanTitle,
      description: dto.description?.trim() || `Link: ${dto.url}`,
      lessonType: 'URL',
      content: dto.url.trim(),
      order: nextOrder,
      status: 'PUBLISHED',
      createdBy: new mongoose.Types.ObjectId(user.id),
      updatedBy: new mongoose.Types.ObjectId(user.id),
      publishedAt: new Date(),
    } as any);

    try {
      return await this.createResource(lessonDoc.id, dto, user);
    } catch (err) {
      await this.lessonRepo.delete(lessonDoc.id).catch(() => undefined);
      throw err;
    }
  }

  public async getResourcesByModule(
    moduleId: string,
    user: AuthenticatedUser
  ): Promise<IExternalResource[]> {
    const moduleDoc = await this.moduleRepo.findById(moduleId);
    if (!moduleDoc) throw ApiError.notFound('Module not found');

    const courseId = moduleDoc.courseId.toString();
    const access = await courseAccessService.verifyAccess(user, courseId);
    if (!access.allowed) {
      throw ApiError.forbidden(access.reason || 'Access denied');
    }

    if (user.role === 'STUDENT' && moduleDoc.status !== 'PUBLISHED') {
      throw ApiError.forbidden('This module is not published');
    }

    const resources = await this.resourceRepo.findByModuleId(moduleId);
    return resources.map((r) => (r.toJSON ? r.toJSON() : r) as unknown as IExternalResource);
  }

  public async getResourcesByLesson(
    lessonId: string,
    user: AuthenticatedUser
  ): Promise<IExternalResource[]> {
    const lesson = await this.lessonRepo.findById(lessonId);
    if (!lesson) throw ApiError.notFound('Lesson not found');

    const courseId = lesson.courseId.toString();
    const access = await courseAccessService.verifyAccess(user, courseId);
    if (!access.allowed) {
      throw ApiError.forbidden(access.reason || 'Access denied');
    }

    if (user.role === 'STUDENT') {
      if (lesson.status !== 'PUBLISHED') {
        throw ApiError.forbidden('This lesson is not published');
      }
      const parentModule = await this.moduleRepo.findById(lesson.moduleId.toString());
      if (parentModule && parentModule.status !== 'PUBLISHED') {
        throw ApiError.forbidden('This module is not published');
      }
    }

    const resources = await this.resourceRepo.findByLessonId(lessonId);
    return resources.map((r) => (r.toJSON ? r.toJSON() : r) as unknown as IExternalResource);
  }

  public async updateResource(
    id: string,
    dto: UpdateResourceDto,
    user: AuthenticatedUser
  ): Promise<IExternalResource> {
    const resource = await this.resourceRepo.findById(id);
    if (!resource) throw ApiError.notFound('Resource not found');

    await this.assertCanManageCourse(user, resource.courseId.toString());

    if (dto.title !== undefined) resource.title = dto.title.trim();
    if (dto.description !== undefined) resource.description = dto.description.trim();
    if (dto.url !== undefined) resource.url = dto.url.trim();
    if (dto.resourceType !== undefined) resource.resourceType = dto.resourceType;

    const updated = await resource.save();
    return (updated.toJSON ? updated.toJSON() : updated) as unknown as IExternalResource;
  }

  public async deleteResource(
    id: string,
    user: AuthenticatedUser
  ): Promise<{ id: string; message: string }> {
    const resource = await this.resourceRepo.findById(id);
    if (!resource) throw ApiError.notFound('Resource not found');

    await this.assertCanManageCourse(user, resource.courseId.toString());

    await this.resourceRepo.delete(id);
    return { id, message: 'Resource removed successfully' };
  }
}

export const contentService = new ContentService();
