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
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    centerName: { type: String, required: true, trim: true },
    branchCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    contactNumber: { type: String, required: true, trim: true },
    address: { type: String, trim: true },
  },
  { timestamps: true }
);

export const CenterManagerModel = mongoose.model<ICenterManagerDocument>('CenterManager', centerManagerSchema);

