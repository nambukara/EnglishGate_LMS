import mongoose, { Schema, Document } from 'mongoose';
import { UserRole, AccountStatus, Gender } from '../../types';
import { generateUniqueUserCode } from '../../utils/userCode';

export interface IUserDocument extends Document {
  userCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  passwordHash: string;
  role: UserRole;
  profileImage?: string;
  gender?: Gender;
  address?: string;
  birthday?: Date;
  status: AccountStatus;
  lastLoginAt?: Date;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  failedLoginAttempts?: number;
  lockoutUntil?: Date | null;
  passwordChangedAt?: Date | null;
  mfaEnabled?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUserDocument>(
  {
    userCode: {
      type: String,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
      sparse: true,
    },
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
      maxlength: [60, 'First name cannot exceed 60 characters'],
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
      maxlength: [60, 'Last name cannot exceed 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phoneNumber: {
      type: String,
      required: [true, 'Phone number is required'],
      unique: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false, // Do not return password hash by default
    },
    role: {
      type: String,
      enum: ['ADMIN', 'TEACHER', 'STUDENT', 'CENTER_MANAGER'],
      default: 'STUDENT',
      required: true,
      index: true,
    },
    profileImage: {
      type: String,
      default: '',
    },
    gender: {
      type: String,
      enum: ['MALE', 'FEMALE', 'OTHER'],
    },
    address: {
      type: String,
      trim: true,
    },
    birthday: {
      type: Date,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION'],
      default: 'ACTIVE',
      required: true,
      index: true,
    },
    lastLoginAt: {
      type: Date,
    },
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    lockoutUntil: {
      type: Date,
      default: null,
      select: false,
    },
    passwordChangedAt: {
      type: Date,
      default: null,
    },
    mfaEnabled: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        delete ret.passwordResetToken;
        delete ret.passwordResetExpires;
        delete ret.failedLoginAttempts;
        delete ret.lockoutUntil;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        delete ret.passwordResetToken;
        delete ret.passwordResetExpires;
        delete ret.failedLoginAttempts;
        delete ret.lockoutUntil;
        return ret;
      },
    },
  }
);

// Auto-generate unique userCode if not provided
userSchema.pre('validate', async function (next) {
  if (!this.userCode && this.role) {
    try {
      this.userCode = await generateUniqueUserCode(this.role);
    } catch {
      // Allow fallback if needed
    }
  }
  next();
});

// Compound and search indexes
userSchema.index({ role: 1, status: 1 });
userSchema.index({ createdAt: -1 });

export const UserModel = mongoose.model<IUserDocument>('User', userSchema);
