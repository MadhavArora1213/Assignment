import mongoose from 'mongoose';
import { AGE_GROUPS } from './Award.js';

const guardianSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    relation: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    mobile: {
      type: String,
      required: true,
      validate: { validator: (v) => /^\+?[\d\s-]{8,15}$/.test(v), message: 'Invalid mobile number' },
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
  },
  { _id: false },
);

const nominationSchema = new mongoose.Schema(
  {
    nominationId: {
      type: String,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    award: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Award',
      required: true,
    },
    nominationType: {
      type: String,
      enum: ['self', 'someone'],
      required: true,
    },
    nomineeName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    ageGroup: {
      type: String,
      enum: AGE_GROUPS,
      required: true,
    },
    mobile: {
      type: String,
      required: true,
      validate: { validator: (v) => /^\+?[\d\s-]{8,15}$/.test(v), message: 'Invalid mobile number' },
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email address'],
    },
    socialUrl: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    bio: {
      type: String,
      required: true,
      trim: true,
      minlength: 20,
      maxlength: 1500,
    },
    guardian: {
      type: guardianSchema,
      default: null,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending',
    },
    remarks: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: {
      type: Date,
    },
  },
  { timestamps: true },
);

/**
 * Business-rule indexes:
 *  · (user, award) unique → one nomination per user per category, atomic at the DB
 *  · (status, createdAt)  → admin status-filtered, newest-first listing
 */
nominationSchema.index({ user: 1, award: 1 }, { unique: true });
nominationSchema.index({ status: 1, createdAt: -1 });
nominationSchema.index({ award: 1 });

nominationSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export const Nomination = mongoose.model('Nomination', nominationSchema);
