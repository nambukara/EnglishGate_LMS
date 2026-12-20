import mongoose, { Schema, Document } from 'mongoose';

export interface IOtpVerificationDocument extends Document {
  email: string;
  phoneNumber: string;
  otpHash: string;
  purpose: string;
  attempts: number;
  verified: boolean;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const otpVerificationSchema = new Schema<IOtpVerificationDocument>(
  {
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phoneNumber: { type: String, required: true, trim: true, index: true },
    otpHash: { type: String, required: true },
    purpose: { type: String, default: 'STUDENT_REGISTRATION', index: true },
    attempts: { type: Number, default: 0 },
    verified: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

// TTL index: automatically remove expired OTP documents
otpVerificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
otpVerificationSchema.index({ email: 1, phoneNumber: 1, purpose: 1 });
otpVerificationSchema.index({ phoneNumber: 1, purpose: 1 });

export const OtpVerificationModel = mongoose.model<IOtpVerificationDocument>(
  'OtpVerification',
  otpVerificationSchema
);
