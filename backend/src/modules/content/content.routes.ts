import { Router } from 'express';
import { contentController } from './content.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validate';
import { uploadPdf } from '../../middleware/upload';
import {
  updateModuleSchema,
  reorderSchema,
  createLessonSchema,
  updateLessonSchema,
  createResourceSchema,
  updateResourceSchema,
  idParamSchema,
  moduleIdParamSchema,
  lessonIdParamSchema,
} from './content.validation';

// ==========================================
// MODULES ROUTER
// ==========================================
export const modulesRouter = Router();

// Module CRUD & Status
modulesRouter.get(
  '/:id',
  authenticate,
  validateRequest({ params: idParamSchema }),
  contentController.getModuleById
);

modulesRouter.patch(
  '/:id',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: idParamSchema, body: updateModuleSchema }),
  contentController.updateModule
);

modulesRouter.patch(
  '/:id/reorder',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: idParamSchema, body: reorderSchema }),
  contentController.reorderModule
);

modulesRouter.patch(
  '/:id/publish',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: idParamSchema }),
  contentController.publishModule
);

modulesRouter.patch(
  '/:id/unpublish',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: idParamSchema }),
  contentController.unpublishModule
);

modulesRouter.delete(
  '/:id',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: idParamSchema }),
  contentController.deleteModule
);

// Module's Lessons
modulesRouter.get(
  '/:moduleId/lessons',
  authenticate,
  validateRequest({ params: moduleIdParamSchema }),
  contentController.getLessonsByModule
);

modulesRouter.post(
  '/:moduleId/lessons',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: moduleIdParamSchema, body: createLessonSchema }),
  contentController.createLesson
);

// Module's Direct Materials (PDFs)
modulesRouter.get(
  '/:moduleId/materials',
  authenticate,
  validateRequest({ params: moduleIdParamSchema }),
  contentController.getMaterialsByModule
);

modulesRouter.post(
  '/:moduleId/materials',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: moduleIdParamSchema }),
  uploadPdf.single('file'),
  contentController.uploadModuleMaterial
);

// Module's Direct External Resources (Links)
modulesRouter.get(
  '/:moduleId/resources',
  authenticate,
  validateRequest({ params: moduleIdParamSchema }),
  contentController.getResourcesByModule
);

modulesRouter.post(
  '/:moduleId/resources',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: moduleIdParamSchema, body: createResourceSchema }),
  contentController.createModuleResource
);

// ==========================================
// LESSONS ROUTER
// ==========================================
export const lessonsRouter = Router();

lessonsRouter.get(
  '/:id',
  authenticate,
  validateRequest({ params: idParamSchema }),
  contentController.getLessonById
);

lessonsRouter.patch(
  '/:id',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: idParamSchema, body: updateLessonSchema }),
  contentController.updateLesson
);

lessonsRouter.patch(
  '/:id/reorder',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: idParamSchema, body: reorderSchema }),
  contentController.reorderLesson
);

lessonsRouter.patch(
  '/:id/publish',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: idParamSchema }),
  contentController.publishLesson
);

lessonsRouter.patch(
  '/:id/unpublish',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: idParamSchema }),
  contentController.unpublishLesson
);

lessonsRouter.delete(
  '/:id',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: idParamSchema }),
  contentController.deleteLesson
);

// Lesson's PDF Materials
lessonsRouter.get(
  '/:lessonId/materials',
  authenticate,
  validateRequest({ params: lessonIdParamSchema }),
  contentController.getMaterialsByLesson
);

lessonsRouter.post(
  '/:lessonId/materials',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: lessonIdParamSchema }),
  uploadPdf.single('file'),
  contentController.uploadMaterial
);

// Lesson's External Resources
lessonsRouter.get(
  '/:lessonId/resources',
  authenticate,
  validateRequest({ params: lessonIdParamSchema }),
  contentController.getResourcesByLesson
);

lessonsRouter.post(
  '/:lessonId/resources',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: lessonIdParamSchema, body: createResourceSchema }),
  contentController.createResource
);

// ==========================================
// MATERIALS ROUTER
// ==========================================
export const materialsRouter = Router();

materialsRouter.get(
  '/:id',
  authenticate,
  validateRequest({ params: idParamSchema }),
  contentController.getMaterialMetadata
);

materialsRouter.get(
  '/:id/view',
  authenticate,
  validateRequest({ params: idParamSchema }),
  contentController.viewMaterial
);

materialsRouter.get(
  '/:id/download',
  authenticate,
  validateRequest({ params: idParamSchema }),
  contentController.downloadMaterial
);

materialsRouter.delete(
  '/:id',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: idParamSchema }),
  contentController.deleteMaterial
);

// ==========================================
// RESOURCES ROUTER
// ==========================================
export const resourcesRouter = Router();

resourcesRouter.patch(
  '/:id',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: idParamSchema, body: updateResourceSchema }),
  contentController.updateResource
);

resourcesRouter.delete(
  '/:id',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: idParamSchema }),
  contentController.deleteResource
);

// ==========================================
// ROOT CONTENT ROUTER (Backward compatibility & Course subroutes)
// ==========================================
const contentRouter = Router();

contentRouter.use('/modules', modulesRouter);
contentRouter.use('/lessons', lessonsRouter);
contentRouter.use('/materials', materialsRouter);
contentRouter.use('/resources', resourcesRouter);

export default contentRouter;
