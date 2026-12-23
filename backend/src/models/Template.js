import mongoose from 'mongoose';

const templateSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    prompt: { type: String, required: true },
    category: { type: String, default: 'general' },
    folder: { type: String, trim: true, maxlength: 60, default: 'My prompts' },
    tags: { type: [String], default: [] },
  },
  { timestamps: true }
);

const Template = mongoose.model('Template', templateSchema);
export default Template;
