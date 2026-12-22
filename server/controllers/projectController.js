import Project from '../models/Project.js';
import User from '../models/User.js';
import { enhancePrompt, enhanceRevision, generateWebsite, reviseWebsite } from '../config/prompts.js';

const CREATION_COST = Number(process.env.CREATION_COST || 1);
const REVISION_COST = Number(process.env.REVISION_COST || 1);
const plural = (n) => `${n} credit${n === 1 ? '' : 's'}`;

const makeName = (prompt) => {
  const clean = prompt.replace(/\s+/g, ' ').trim();
  return clean.length > 50 ? `${clean.slice(0, 50).trim()}…` : clean;
};

// Atomically deduct credits; returns the updated user or null if not enough credits.
const deductCredits = (userId, amount) =>
  User.findOneAndUpdate({ _id: userId, credits: { $gte: amount } }, { $inc: { credits: -amount } }, { returnDocument: 'after' });

const refund = (userId, amount) => User.findByIdAndUpdate(userId, { $inc: { credits: amount } });

const pushMessages = (projectId, ...messages) =>
  Project.findByIdAndUpdate(projectId, {
    $push: { conversation: { $each: messages.map((content) => ({ role: 'assistant', content })) } },
  });

const saveNewVersion = async (projectId, code, description, finalMessage) => {
  const project = await Project.findById(projectId);
  if (!project) return; // deleted while generating
  project.versions.push({ code, description });
  const version = project.versions[project.versions.length - 1];
  project.currentCode = code;
  project.currentVersionIndex = version._id.toString();
  project.conversation.push({ role: 'assistant', content: finalMessage });
  project.isGenerating = false;
  await project.save();
};

const failGeneration = async (projectId, userId, cost, err) => {
  console.error('Generation failed:', err.message);
  await refund(userId, cost);
  await Project.findByIdAndUpdate(projectId, {
    $set: { isGenerating: false },
    $push: {
      conversation: {
        role: 'assistant',
        content: `Sorry, something went wrong: ${err.message} Your ${plural(cost)} ${cost === 1 ? 'has' : 'have'} been refunded.`,
      },
    },
  });
};

// ---- Background jobs -------------------------------------------------------

async function runCreation(projectId, userId, prompt) {
  try {
    const enhanced = await enhancePrompt(prompt);
    await pushMessages(projectId, `I've enhanced your prompt to:\n\n"${enhanced}"`, 'Now generating your website…');
    const code = await generateWebsite(enhanced);
    await saveNewVersion(
      projectId,
      code,
      'Initial version',
      "I've created your website! 🎉 Check out the preview, click elements to edit them, or tell me what you'd like to change."
    );
  } catch (err) {
    await failGeneration(projectId, userId, CREATION_COST, err);
  }
}

async function runRevision(projectId, userId, message, currentCode) {
  try {
    const enhanced = await enhanceRevision(message);
    await pushMessages(projectId, `I've enhanced your request to:\n\n"${enhanced}"`, 'Now applying your changes…');
    const code = await reviseWebsite(currentCode, enhanced);
    await saveNewVersion(
      projectId,
      code,
      message.length > 80 ? `${message.slice(0, 80)}…` : message,
      "I've updated your website! ✅ Take a look at the preview."
    );
  } catch (err) {
    await failGeneration(projectId, userId, REVISION_COST, err);
  }
}

// ---- Route handlers --------------------------------------------------------

export const createProject = async (req, res) => {
  const prompt = req.body?.prompt?.trim();
  if (!prompt) return res.status(400).json({ message: 'Please describe the website you want to build' });
  if (prompt.length > 2000) return res.status(400).json({ message: 'Prompt is too long (max 2000 characters)' });

  const user = await deductCredits(req.user._id, CREATION_COST);
  if (!user) {
    return res.status(403).json({ message: `Not enough credits. Creating a website costs ${plural(CREATION_COST)}.` });
  }

  const project = await Project.create({
    user: req.user._id,
    name: makeName(prompt),
    initialPrompt: prompt,
    conversation: [{ role: 'user', content: prompt }],
    isGenerating: true,
  });

  res.status(201).json({ projectId: project._id, credits: user.credits });
  runCreation(project._id, req.user._id, prompt);
};

export const getMyProjects = async (req, res) => {
  const projects = await Project.find({ user: req.user._id })
    .select('-versions -conversation')
    .sort({ updatedAt: -1 });
  res.json({ projects });
};

export const getProject = async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) return res.status(404).json({ message: 'Project not found' });
  res.json({ project });
};

export const reviseProject = async (req, res) => {
  const message = req.body?.message?.trim();
  if (!message) return res.status(400).json({ message: 'Please describe the change you want' });

  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) return res.status(404).json({ message: 'Project not found' });
  if (project.isGenerating) return res.status(409).json({ message: 'Please wait for the current generation to finish' });
  if (!project.currentCode) return res.status(400).json({ message: 'This project has no code to revise yet' });

  const user = await deductCredits(req.user._id, REVISION_COST);
  if (!user) {
    return res.status(403).json({ message: `Not enough credits. Each revision costs ${plural(REVISION_COST)}.` });
  }

  project.conversation.push({ role: 'user', content: message });
  project.isGenerating = true;
  await project.save();

  res.json({ project, credits: user.credits });
  runRevision(project._id, req.user._id, message, project.currentCode);
};

export const rollbackProject = async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) return res.status(404).json({ message: 'Project not found' });
  if (project.isGenerating) return res.status(409).json({ message: 'Please wait for the current generation to finish' });

  const version = project.versions.id(req.params.versionId);
  if (!version) return res.status(404).json({ message: 'Version not found' });

  project.currentCode = version.code;
  project.currentVersionIndex = version._id.toString();
  project.conversation.push({
    role: 'assistant',
    content: `I've rolled your website back to the version from ${version.timestamp.toLocaleString()}.`,
  });
  await project.save();
  res.json({ project });
};

export const saveCode = async (req, res) => {
  const code = req.body?.code;
  if (typeof code !== 'string' || !code.trim()) return res.status(400).json({ message: 'Code is required' });

  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) return res.status(404).json({ message: 'Project not found' });
  if (project.isGenerating) return res.status(409).json({ message: 'Please wait for the current generation to finish' });

  project.versions.push({ code, description: 'Manual edits' });
  const version = project.versions[project.versions.length - 1];
  project.currentCode = code;
  project.currentVersionIndex = version._id.toString();
  await project.save();
  res.json({ project });
};

export const updateProject = async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) return res.status(404).json({ message: 'Project not found' });

  if (typeof req.body?.name === 'string' && req.body.name.trim()) project.name = req.body.name.trim().slice(0, 80);
  if (typeof req.body?.isPublished === 'boolean') {
    if (req.body.isPublished && !project.currentCode) {
      return res.status(400).json({ message: 'Generate a website before publishing' });
    }
    project.isPublished = req.body.isPublished;
  }
  await project.save();
  res.json({ project });
};

export const deleteProject = async (req, res) => {
  const project = await Project.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!project) return res.status(404).json({ message: 'Project not found' });
  res.json({ message: 'Project deleted' });
};
