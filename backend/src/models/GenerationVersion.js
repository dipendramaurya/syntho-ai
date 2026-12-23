import mongoose from 'mongoose';

const generationVersionSchema = new mongoose.Schema(
  {
    generationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Generation', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    version: { type: Number, required: true },
    content: { type: String, required: true },
    label: { type: String, trim: true, maxlength: 80, default: '' },
  },
  { timestamps: true }
);

generationVersionSchema.index({ generationId: 1, version: 1 }, { unique: true });

export default mongoose.models.GenerationVersion
  || mongoose.model('GenerationVersion', generationVersionSchema);
