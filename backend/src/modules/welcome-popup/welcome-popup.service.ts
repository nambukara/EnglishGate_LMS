import { WelcomePopupSlideModel, IWelcomePopupSlideDocument } from './welcome-popup.model';
import { ApiError } from '../../utils/apiError';
import { isSafeUrl } from '../../utils/regex';

export interface CreatePopupSlideInput {
  title?: string;
  imageUrl: string;
  targetUrl: string;
  description?: string;
  buttonText?: string;
  isActive?: boolean;
  order?: number;
}

export interface UpdatePopupSlideInput extends Partial<CreatePopupSlideInput> {}

export class WelcomePopupService {
  /**
   * Get active slides for public landing page (strictly database-backed, no hardcoded sample data)
   */
  public async getActiveSlides(): Promise<IWelcomePopupSlideDocument[]> {
    if (WelcomePopupSlideModel.db.readyState !== 1) {
      return [];
    }

    return WelcomePopupSlideModel.find({ isActive: true })
      .sort({ order: 1, createdAt: -1 })
      .limit(20)
      .exec();
  }

  /**
   * Get all slides for Admin management (strictly database-backed)
   */
  public async getAllSlides(): Promise<IWelcomePopupSlideDocument[]> {
    if (WelcomePopupSlideModel.db.readyState !== 1) {
      return [];
    }

    return WelcomePopupSlideModel.find()
      .sort({ order: 1, createdAt: -1 })
      .limit(50)
      .exec();
  }

  /**
   * Create a new welcome popup slide (Admin)
   */
  public async createSlide(input: CreatePopupSlideInput): Promise<IWelcomePopupSlideDocument> {
    if (!input.imageUrl || !input.imageUrl.trim()) {
      throw ApiError.badRequest('Slide photo/image is required');
    }
    if (!isSafeUrl(input.imageUrl.trim(), { allowRelative: true, allowDataImage: true })) {
      throw ApiError.badRequest('Invalid slide image URL or format');
    }
    if (!input.targetUrl || !input.targetUrl.trim()) {
      throw ApiError.badRequest('Clickable target URL link is required');
    }
    if (!isSafeUrl(input.targetUrl.trim(), { allowRelative: true })) {
      throw ApiError.badRequest('Invalid target URL protocol');
    }

    const title = input.title?.trim() || 'Announcement';
    const newSlide = await WelcomePopupSlideModel.create({
      title,
      imageUrl: input.imageUrl.trim(),
      targetUrl: input.targetUrl.trim(),
      description: input.description?.trim() || '',
      buttonText: input.buttonText?.trim() || 'Explore Now',
      isActive: input.isActive !== undefined ? input.isActive : true,
      order: input.order !== undefined ? input.order : 0,
    });

    return newSlide;
  }

  /**
   * Update an existing slide (Admin)
   */
  public async updateSlide(id: string, input: UpdatePopupSlideInput): Promise<IWelcomePopupSlideDocument> {
    const slide = await WelcomePopupSlideModel.findById(id).exec();
    if (!slide) {
      throw ApiError.notFound('Welcome popup slide not found');
    }

    if (input.title !== undefined) slide.title = input.title.trim();
    if (input.imageUrl !== undefined) {
      const trimmedImage = input.imageUrl.trim();
      if (!isSafeUrl(trimmedImage, { allowRelative: true, allowDataImage: true })) {
        throw ApiError.badRequest('Invalid slide image URL or format');
      }
      slide.imageUrl = trimmedImage;
    }
    if (input.targetUrl !== undefined) {
      const trimmedTarget = input.targetUrl.trim();
      if (!isSafeUrl(trimmedTarget, { allowRelative: true })) {
        throw ApiError.badRequest('Invalid target URL protocol');
      }
      slide.targetUrl = trimmedTarget;
    }
    if (input.description !== undefined) slide.description = input.description.trim();
    if (input.buttonText !== undefined) slide.buttonText = input.buttonText.trim();
    if (input.isActive !== undefined) slide.isActive = input.isActive;
    if (input.order !== undefined) slide.order = input.order;

    await slide.save();
    return slide;
  }

  /**
   * Delete a slide (Admin)
   */
  public async deleteSlide(id: string): Promise<{ success: boolean; message: string }> {
    const deleted = await WelcomePopupSlideModel.findByIdAndDelete(id).exec();
    if (!deleted) {
      throw ApiError.notFound('Welcome popup slide not found');
    }

    return { success: true, message: 'Welcome popup slide deleted successfully' };
  }
}

export const welcomePopupService = new WelcomePopupService();
