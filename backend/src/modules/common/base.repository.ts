import { Model, Document, FilterQuery, UpdateQuery, QueryOptions } from 'mongoose';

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

  public async findById(id: string): Promise<T | null> {
    if (this.model.db.readyState !== 1) return null;
    return this.model.findById(id).exec();
  }

  public async findOne(filter: FilterQuery<T>): Promise<T | null> {
    if (this.model.db.readyState !== 1) return null;
    return this.model.findOne(filter).exec();
  }

  public async find(filter: FilterQuery<T> = {}, options: QueryOptions = {}): Promise<T[]> {
    if (this.model.db.readyState !== 1) return [];
    return this.model.find(filter, null, options).exec();
  }

  public async create(item: Partial<T>): Promise<T> {
    return this.model.create(item);
  }

  public async update(id: string, item: UpdateQuery<T>): Promise<T | null> {
    return this.model.findByIdAndUpdate(id, item, { new: true }).exec();
  }

  public async delete(id: string): Promise<T | null> {
    return this.model.findByIdAndDelete(id).exec();
  }

  public async count(filter: FilterQuery<T> = {}): Promise<number> {
    if (this.model.db?.readyState !== 1) return 0;
    return this.model.countDocuments(filter).exec();
  }
}

