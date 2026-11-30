import { WelcomePopupSlideModel, IWelcomePopupSlideDocument } from './welcome-popup.model';
import { ApiError } from '../../utils/apiError';

export interface CreatePopupSlideInput {
  title: string;
  imageUrl: string;
  targetUrl: string;
  description?: string;
  buttonText?: string;
  isActive?: boolean;
  order?: number;
}

export interface UpdatePopupSlideInput extends Partial<CreatePopupSlideInput> {}

const DEFAULT_SEED_SLIDES = [
  {
    id: 'seed-1',
    title: 'Welcome to EnglishGate Institute',
    description: 'New intakes now open for interactive Spoken English & Cambridge diplomas.',
    imageUrl: '/images/hero-student-hd.jpg',
    targetUrl: '/courses',
    buttonText: 'View Courses',
    isActive: true,
    order: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'seed-2',
    title: 'Master Global English Online',
    description: 'Join live Zoom interactive classes with dedicated international mentors.',
    imageUrl: '/images/hero-illustration.jpg',
    targetUrl: '/register',
    buttonText: 'Apply Online',
    isActive: true,
    order: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

export class WelcomePopupService {
  /**
   * Get active slides for public landing page
   */
  public async getActiveSlides(): Promise<IWelcomePopupSlideDocument[] | any[]> {
    if (WelcomePopupSlideModel.db.readyState !== 1) {
      return DEFAULT_SEED_SLIDES;
    }

    const slides = await WelcomePopupSlideModel.find({ isActive: true })
      .sort({ order: 1, createdAt: -1 })
      .exec();

    if (!slides || slides.length === 0) {
      return DEFAULT_SEED_SLIDES;
    }

    return slides;
  }

  /**
   * Get all slides for Admin management
   */
  public async getAllSlides(): Promise<IWelcomePopupSlideDocument[] | any[]> {
    if (WelcomePopupSlideModel.db.readyState !== 1) {
      return DEFAULT_SEED_SLIDES;
    }

    const slides = await WelcomePopupSlideModel.find()
      .sort({ order: 1, createdAt: -1 })
      .exec();

    if (!slides || slides.length === 0) {
      return DEFAULT_SEED_SLIDES;
    }

    return slides;
  }

  /**
   * Create a new welcome popup slide (Admin)
   */
  public async createSlide(input: CreatePopupSlideInput): Promise<IWelcomePopupSlideDocument> {
    if (!input.title || !input.title.trim()) {
      throw ApiError.badRequest('Slide title is required');
    }
    if (!input.imageUrl || !input.imageUrl.trim()) {
      throw ApiError.badRequest('Slide photo/image is required');
    }
    if (!input.targetUrl || !input.targetUrl.trim()) {
      throw ApiError.badRequest('Clickable target URL link is required');
    }

    const newSlide = await WelcomePopupSlideModel.create({
      title: input.title.trim(),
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
    if (id.startsWith('seed-')) {
      // If updating a seed slide that isn't in db yet, create it in db
      return this.createSlide({
        title: input.title || 'Welcome Slide',
        imageUrl: input.imageUrl || '/images/hero-student-hd.jpg',
        targetUrl: input.targetUrl || '/courses',
        description: input.description,
        buttonText: input.buttonText,
        isActive: input.isActive !== undefined ? input.isActive : true,
        order: input.order !== undefined ? input.order : 0,
      });
    }

    const slide = await WelcomePopupSlideModel.findById(id).exec();
    if (!slide) {
      throw ApiError.notFound('Welcome popup slide not found');
    }

    if (input.title !== undefined) slide.title = input.title.trim();
    if (input.imageUrl !== undefined) slide.imageUrl = input.imageUrl.trim();
    if (input.targetUrl !== undefined) slide.targetUrl = input.targetUrl.trim();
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
    if (id.startsWith('seed-')) {
      return { success: true, message: 'Seed slide dismissed' };
    }

    const deleted = await WelcomePopupSlideModel.findByIdAndDelete(id).exec();
    if (!deleted) {
      throw ApiError.notFound('Welcome popup slide not found');
    }

    return { success: true, message: 'Welcome popup slide deleted successfully' };
  }
}

export const welcomePopupService = new WelcomePopupService();
