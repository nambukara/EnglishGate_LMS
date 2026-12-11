import { ApiResponse } from '@/types';
import { fetchWithCredentials } from './http-client';

export interface WelcomePopupSlide {
  id: string;
  title?: string;
  imageUrl: string;
  targetUrl: string;
  description?: string;
  buttonText?: string;
  isActive: boolean;
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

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

export const welcomePopupApi = {
  /**
   * Get active slides for public landing page modal
   */
  getActiveSlides: () =>
    fetchWithCredentials<WelcomePopupSlide[]>('/public/welcome-popup'),

  /**
   * Get all slides for Admin management
   */
  getAllSlides: () =>
    fetchWithCredentials<WelcomePopupSlide[]>('/welcome-popup'),

  /**
   * Create a new slide (Admin)
   */
  createSlide: (data: CreatePopupSlideInput) =>
    fetchWithCredentials<WelcomePopupSlide>('/welcome-popup', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  /**
   * Update an existing slide (Admin)
   */
  updateSlide: (id: string, data: UpdatePopupSlideInput) =>
    fetchWithCredentials<WelcomePopupSlide>(`/welcome-popup/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  /**
   * Delete a slide (Admin)
   */
  deleteSlide: (id: string) =>
    fetchWithCredentials<{ success: boolean; message: string }>(`/welcome-popup/${id}`, {
      method: 'DELETE',
    }),
};
