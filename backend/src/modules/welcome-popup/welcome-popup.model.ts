import mongoose, { Schema, Document } from 'mongoose';

export interface IWelcomePopupSlideDocument extends Document {
  title: string;
  imageUrl: string;
  targetUrl: string;
  description?: string;
  buttonText?: string;
  isActive: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const welcomePopupSlideSchema = new Schema<IWelcomePopupSlideDocument>(
  {
    title: {
      type: String,
      required: [true, 'Slide title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    imageUrl: {
      type: String,
      required: [true, 'Slide image URL or photo data is required'],
      trim: true,
    },
    targetUrl: {
      type: String,
      required: [true, 'Clickable target URL link is required'],
      trim: true,
      default: '/courses',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    buttonText: {
      type: String,
      trim: true,
      default: 'Explore Now',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    order: {
      type: Number,
      default: 0,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

welcomePopupSlideSchema.index({ isActive: 1, order: 1 });

export const WelcomePopupSlideModel = mongoose.model<IWelcomePopupSlideDocument>(
  'WelcomePopupSlide',
  welcomePopupSlideSchema
);
