import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { ApiError } from '../utils/apiError';
import { config } from '../config/env';

export interface StoredFileMetadata {
  originalFilename: string;
  storageFilename: string;
  storageKey: string;
  fullPath: string;
  fileSize: number;
  mimeType: string;
}

export interface IStorageService {
  saveFile(
    courseId: string,
    originalFilename: string,
    buffer: Buffer,
    mimeType: string
  ): Promise<StoredFileMetadata>;
  getFilePath(storageKey: string): string;
  deleteFile(storageKey: string): Promise<void>;
  fileExists(storageKey: string): Promise<boolean>;
}

export class LocalStorageService implements IStorageService {
  private baseStorageDir: string;
  private readonly MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

  constructor(customBaseDir?: string) {
    const envStorage = process.env.STORAGE_DIR;
    // Default to customBaseDir, envStorage, or 'storage' in project root or current working dir
    this.baseStorageDir = customBaseDir
      ? path.resolve(customBaseDir)
      : envStorage
        ? path.resolve(envStorage)
        : path.resolve(process.cwd(), 'storage');

    // Ensure base storage directory exists with safe fallback
    try {
      if (!fs.existsSync(this.baseStorageDir)) {
        fs.mkdirSync(this.baseStorageDir, { recursive: true });
      }
    } catch (err: any) {
      if (err.code === 'EACCES' && config.NODE_ENV !== 'production') {
        const fallback = path.resolve('/tmp', 'englishgate_storage');
        console.warn(
          `⚠️ [StorageService] Permission denied creating ${this.baseStorageDir}. Falling back to writable temp directory: ${fallback}`
        );
        this.baseStorageDir = fallback;
        if (!fs.existsSync(this.baseStorageDir)) {
          fs.mkdirSync(this.baseStorageDir, { recursive: true });
        }
      } else {
        throw err;
      }
    }
  }

  /**
   * Validate that buffer begins with PDF magic bytes (%PDF- = 0x25, 0x50, 0x44, 0x46)
   */
  public static isValidPdfMagicBytes(buffer: Buffer): boolean {
    if (!buffer || buffer.length < 4) return false;
    return (
      buffer[0] === 0x25 && // %
      buffer[1] === 0x50 && // P
      buffer[2] === 0x44 && // D
      buffer[3] === 0x46    // F
    );
  }

  /**
   * Validate that buffer begins with PNG magic bytes (89 50 4E 47 0D 0A 1A 0A)
   */
  public static isValidPngMagicBytes(buffer: Buffer): boolean {
    if (!buffer || buffer.length < 8) return false;
    const magic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return magic.every((byte, index) => buffer[index] === byte);
  }

  /**
   * Validate and sanitize path to prevent directory traversal (including prefix-collision paths)
   */
  private sanitizeStorageKey(storageKey: string): string {
    if (
      !storageKey ||
      typeof storageKey !== 'string' ||
      storageKey.includes('\0') ||
      path.isAbsolute(storageKey) ||
      /^[\\/]/.test(storageKey) ||
      /(^|[\\/])\.\.([\\/]|$)/.test(storageKey)
    ) {
      throw ApiError.badRequest('Invalid storage key: directory traversal detected');
    }

    const resolvedPath = path.resolve(this.baseStorageDir, storageKey);
    const relativePath = path.relative(this.baseStorageDir, resolvedPath);

    if (!relativePath || relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
      throw ApiError.badRequest('Invalid storage key: directory traversal detected');
    }

    return resolvedPath;
  }

  public async saveFile(
    courseId: string,
    originalFilename: string,
    buffer: Buffer,
    mimeType: string
  ): Promise<StoredFileMetadata> {
    // 1. File size check
    if (buffer.length > this.MAX_FILE_SIZE) {
      throw ApiError.badRequest(
        `File exceeds maximum permitted size of 25 MB. (Uploaded: ${(buffer.length / (1024 * 1024)).toFixed(2)} MB)`
      );
    }

    // 2. MIME type check
    if (mimeType !== 'application/pdf') {
      throw ApiError.badRequest('Invalid file type: Only application/pdf files are permitted');
    }

    // 3. Magic bytes signature validation
    if (!LocalStorageService.isValidPdfMagicBytes(buffer)) {
      throw ApiError.badRequest(
        'File signature mismatch: File is not a valid PDF document (magic bytes verification failed)'
      );
    }

    // 4. Sanitize courseId
    const safeCourseId = courseId.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeCourseId) {
      throw ApiError.badRequest('Invalid course identifier for file storage');
    }
    const targetDir = path.join(this.baseStorageDir, 'courses', safeCourseId, 'materials');
    await fs.promises.mkdir(targetDir, { recursive: true });

    // 5. Generate secure random storage filename
    const uniqueId = crypto.randomBytes(16).toString('hex');
    const timestamp = Date.now();
    const storageFilename = `mat_${uniqueId}_${timestamp}.pdf`;
    const fullPath = path.join(targetDir, storageFilename);

    // 6. Write file securely to disk
    await fs.promises.writeFile(fullPath, buffer);

    const relativeStorageKey = path.join('courses', safeCourseId, 'materials', storageFilename).replace(/\\/g, '/');

    // Clean original filename (strip dangerous path characters)
    const sanitizedOriginalName = path.basename(originalFilename).replace(/[^a-zA-Z0-9._ -]/g, '_');

    return {
      originalFilename: sanitizedOriginalName,
      storageFilename,
      storageKey: relativeStorageKey,
      fullPath,
      fileSize: buffer.length,
      mimeType: 'application/pdf',
    };
  }

  public getFilePath(storageKey: string): string {
    return this.sanitizeStorageKey(storageKey);
  }

  public async fileExists(storageKey: string): Promise<boolean> {
    try {
      const fullPath = this.sanitizeStorageKey(storageKey);
      await fs.promises.access(fullPath, fs.constants.F_OK);
      return true;
    } catch {
      return false;
    }
  }

  public async deleteFile(storageKey: string): Promise<void> {
    try {
      const fullPath = this.sanitizeStorageKey(storageKey);
      if (fs.existsSync(fullPath)) {
        await fs.promises.unlink(fullPath);
      }
    } catch (err) {
      console.error(`⚠️ Failed to delete physical file at ${storageKey}:`, err);
    }
  }
}

export const storageService = new LocalStorageService();

