import mongoose from 'mongoose';

const generationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    prompt: {
      type: String,
      required: [true, 'Prompt is required'],
    },
    content: {
      type: String,
      required: [true, 'Generated content is required'],
    },
    category: {
      type: String,
      default: 'general',
    },
    tokensUsed: {
      type: Number,
      default: 0,
    },
    favorite: {
      type: Boolean,
      default: false,
    },
    shareId: {
      type: String,
      default: null,
      index: true,
    },
    versions: {
      type: Number,
      default: 0,
    },
    sharedWithTeams: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
    }],
  },
  {
    timestamps: true,
  }
);

const Generation = mongoose.model('Generation', generationSchema);

export default Generation;