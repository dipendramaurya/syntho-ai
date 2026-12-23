import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    invitations: [{
      email: { type: String, required: true, lowercase: true, trim: true },
      tokenHash: { type: String, required: true },
      expiresAt: { type: Date, required: true },
      acceptedAt: { type: Date, default: null },
    }],
  },
  { timestamps: true }
);

const Team = mongoose.model('Team', teamSchema);

export default Team;
