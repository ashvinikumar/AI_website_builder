import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
});

const versionSchema = new mongoose.Schema({
  code: { type: String, required: true },
  description: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now },
});

const projectSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    initialPrompt: { type: String, required: true },
    currentCode: { type: String, default: '' },
    currentVersionIndex: { type: String, default: '' }, // _id of the active version
    conversation: [messageSchema],
    versions: [versionSchema],
    isGenerating: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export default mongoose.models.Project || mongoose.model('Project', projectSchema);
