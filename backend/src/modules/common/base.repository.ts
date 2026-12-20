import { Model, Document, FilterQuery, UpdateQuery, QueryOptions } from 'mongoose';
import { config } from '../../config/env';
import { ApiError } from '../../utils/apiError';

export interface IBaseRepository<T extends Document> {
  findById(id: string): Promise<T | null>;
  findOne(filter: FilterQuery<T>): Promise<T | null>;
  find(filter: FilterQuery<T>, options?: QueryOptions): Promise<T[]>;
  create(item: Partial<T>): Promise<T>;
  update(id: string, item: UpdateQuery<T>): Promise<T | null>;
  delete(id: string): Promise<T | null>;
  count(filter: FilterQuery<T>): Promise<number>;
}

export abstract class BaseRepository<T extends Document> implements IBaseRepository<T> {
  protected readonly model: Model<T>;

  constructor(model: Model<T>) {
    this.model = model;
  }

  private ensureDbAvailable(): boolean {
    if (this.model.db?.readyState === 1) {
      return true;
    }
    if (config.NODE_ENV !== 'test') {
      throw new ApiError(503, 'Database service temporarily unavailable. Please try again shortly.');
    }
    return false;
  }

  public async findById(id: string): Promise<T | null> {
    if (!this.ensureDbAvailable()) return null;
    return this.model.findById(id).exec();
  }

  public async findOne(filter: FilterQuery<T>): Promise<T | null> {
    if (!this.ensureDbAvailable()) return null;
    return this.model.findOne(filter).exec();
  }

  public async find(filter: FilterQuery<T> = {}, options: QueryOptions = {}): Promise<T[]> {
    if (!this.ensureDbAvailable()) return [];
    return this.model.find(filter, null, options).exec();
  }

  public async create(item: Partial<T>): Promise<T> {
    this.ensureDbAvailable();
    return this.model.create(item);
  }

  public async update(id: string, item: UpdateQuery<T>): Promise<T | null> {
    if (!this.ensureDbAvailable()) return null;
    return this.model.findByIdAndUpdate(id, item, { new: true, runValidators: true }).exec();
  }

  public async delete(id: string): Promise<T | null> {
    if (!this.ensureDbAvailable()) return null;
    return this.model.findByIdAndDelete(id).exec();
  }

  public async count(filter: FilterQuery<T> = {}): Promise<number> {
    if (!this.ensureDbAvailable()) return 0;
    return this.model.countDocuments(filter).exec();
  }
}

