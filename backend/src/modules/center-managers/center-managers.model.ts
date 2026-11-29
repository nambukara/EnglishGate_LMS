import mongoose, { Schema, Document } from 'mongoose';

export interface ICenterManagerDocument extends Document {
  userId: mongoose.Types.ObjectId;
  centerName: string;
  branchCode: string;
  contactNumber: string;
  address?: string;
  createdAt: Date;
  updatedAt: Date;
}

const centerManagerSchema = new Schema<ICenterManagerDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    centerName: { type: String, trim: true, default: 'EnglishGate Institute' },
    branchCode: { type: String, trim: true, uppercase: true, index: true, sparse: true },
    contactNumber: { type: String, trim: true, default: '' },
    address: { type: String, trim: true },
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
    toObject: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const CenterManagerModel = mongoose.model<ICenterManagerDocument>('CenterManager', centerManagerSchema);
