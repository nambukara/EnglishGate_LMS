import mongoose from 'mongoose';
import { BaseRepository } from '../common/base.repository';
import {
  IModuleDocument,
  ModuleModel,
  ILessonDocument,
  LessonModel,
  IMaterialDocument,
  MaterialModel,
  IExternalResourceDocument,
  ExternalResourceModel,
} from './content.model';

// ==========================================
// MODULE REPOSITORY
// ==========================================
export class ModuleRepository extends BaseRepository<IModuleDocument> {
  constructor() {
    super(ModuleModel);
  }

  public async findByCourseId(
    courseId: string,
    onlyPublished = false
  ): Promise<IModuleDocument[]> {
    if (this.model.db.readyState !== 1) return [];
    const filter: Record<string, any> = {
      courseId: new mongoose.Types.ObjectId(courseId),
    };
    if (onlyPublished) {
      filter.status = 'PUBLISHED';
    }
    return this.model
      .find(filter)
      .sort({ order: 1, createdAt: 1 })
      .populate('createdBy', 'firstName lastName email userCode')
      .exec();
  }

  public async getNextOrder(courseId: string): Promise<number> {
    if (this.model.db.readyState !== 1) return 1;
    const last = await this.model
      .findOne({ courseId: new mongoose.Types.ObjectId(courseId) })
      .sort({ order: -1 })
      .select('order')
      .exec();
    return last ? last.order + 1 : 1;
  }
}

// ==========================================
// LESSON REPOSITORY
// ==========================================
export class LessonRepository extends BaseRepository<ILessonDocument> {
  constructor() {
    super(LessonModel);
  }

  public async findByModuleId(
    moduleId: string,
    onlyPublished = false
  ): Promise<ILessonDocument[]> {
    if (this.model.db.readyState !== 1) return [];
    const filter: Record<string, any> = {
      moduleId: new mongoose.Types.ObjectId(moduleId),
    };
    if (onlyPublished) {
      filter.status = 'PUBLISHED';
    }
    return this.model
      .find(filter)
      .sort({ order: 1, createdAt: 1 })
      .populate('createdBy', 'firstName lastName email userCode')
      .exec();
  }

  public async findByCourseId(
    courseId: string,
    onlyPublished = false
  ): Promise<ILessonDocument[]> {
    if (this.model.db.readyState !== 1) return [];
    const filter: Record<string, any> = {
      courseId: new mongoose.Types.ObjectId(courseId),
    };
    if (onlyPublished) {
      filter.status = 'PUBLISHED';
    }
    return this.model
      .find(filter)
      .sort({ order: 1, createdAt: 1 })
      .exec();
  }

  public async getNextOrder(moduleId: string): Promise<number> {
    if (this.model.db.readyState !== 1) return 1;
    const last = await this.model
      .findOne({ moduleId: new mongoose.Types.ObjectId(moduleId) })
      .sort({ order: -1 })
      .select('order')
      .exec();
    return last ? last.order + 1 : 1;
  }
}

// ==========================================
// MATERIAL REPOSITORY (PDFs)
// ==========================================
export class MaterialRepository extends BaseRepository<IMaterialDocument> {
  constructor() {
    super(MaterialModel);
  }

  public async findByLessonId(
    lessonId: string,
    onlyPublished = false
  ): Promise<IMaterialDocument[]> {
    if (this.model.db.readyState !== 1) return [];
    const filter: Record<string, any> = {
      lessonId: new mongoose.Types.ObjectId(lessonId),
    };
    if (onlyPublished) {
      filter.status = 'PUBLISHED';
    }
    return this.model
      .find(filter)
      .sort({ createdAt: -1 })
      .populate('uploadedBy', 'firstName lastName userCode')
      .exec();
  }

  public async findByModuleId(
    moduleId: string,
    onlyPublished = false
  ): Promise<IMaterialDocument[]> {
    if (this.model.db.readyState !== 1) return [];
    const filter: Record<string, any> = {
      moduleId: new mongoose.Types.ObjectId(moduleId),
    };
    if (onlyPublished) {
      filter.status = 'PUBLISHED';
    }
    return this.model
      .find(filter)
      .sort({ createdAt: -1 })
      .populate('uploadedBy', 'firstName lastName userCode')
      .exec();
  }

  public async findByCourseId(courseId: string): Promise<IMaterialDocument[]> {
    if (this.model.db.readyState !== 1) return [];
    return this.model
      .find({ courseId: new mongoose.Types.ObjectId(courseId) })
      .sort({ createdAt: -1 })
      .exec();
  }
}

// ==========================================
// EXTERNAL RESOURCE REPOSITORY (URLs)
// ==========================================
export class ExternalResourceRepository extends BaseRepository<IExternalResourceDocument> {
  constructor() {
    super(ExternalResourceModel);
  }

  public async findByLessonId(lessonId: string): Promise<IExternalResourceDocument[]> {
    if (this.model.db.readyState !== 1) return [];
    return this.model
      .find({ lessonId: new mongoose.Types.ObjectId(lessonId) })
      .sort({ createdAt: -1 })
      .populate('createdBy', 'firstName lastName userCode')
      .exec();
  }

  public async findByModuleId(moduleId: string): Promise<IExternalResourceDocument[]> {
    if (this.model.db.readyState !== 1) return [];
    return this.model
      .find({ moduleId: new mongoose.Types.ObjectId(moduleId) })
      .sort({ createdAt: -1 })
      .populate('createdBy', 'firstName lastName userCode')
      .exec();
  }

  public async findByCourseId(courseId: string): Promise<IExternalResourceDocument[]> {
    if (this.model.db.readyState !== 1) return [];
    return this.model
      .find({ courseId: new mongoose.Types.ObjectId(courseId) })
      .sort({ createdAt: -1 })
      .exec();
  }
}

export const moduleRepository = new ModuleRepository();
export const lessonRepository = new LessonRepository();
export const materialRepository = new MaterialRepository();
export const externalResourceRepository = new ExternalResourceRepository();

// Backward compatibility alias
export const contentRepository = moduleRepository;
