import mongoose from 'mongoose';

export const AGE_GROUPS = ['8-17', '18-24', '25-40', '41+'];

const awardSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    slug: {
      type: String,
      unique: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: 20,
      maxlength: 2000,
    },
    eligibilityCriteria: {
      type: String,
      required: [true, 'Eligibility criteria are required'],
      trim: true,
      maxlength: 2000,
    },
    ageGroups: {
      type: [String],
      enum: AGE_GROUPS,
      required: [true, 'At least one age group is required'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true },
);

awardSchema.index({ isActive: 1, title: 1 });

awardSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

/** Kebab-case slug from title, de-diacritic-safe for the ASCII range. */
awardSchema.statics.slugify = function slugify(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

export const Award = mongoose.model('Award', awardSchema);
