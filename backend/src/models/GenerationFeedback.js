import mongoose from 'mongoose';

const generationFeedbackSchema = new mongoose.Schema(
  {
    generationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Generation',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: Number.isInteger,
    },
    comment: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { timestamps: true }
);

generationFeedbackSchema.index({ generationId: 1, userId: 1 }, { unique: true });

const GenerationFeedback = mongoose.models.GenerationFeedback
  || mongoose.model('GenerationFeedback', generationFeedbackSchema);

export default GenerationFeedback;
