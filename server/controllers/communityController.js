import Project from '../models/Project.js';

export const getPublishedProjects = async (req, res) => {
  const projects = await Project.find({ isPublished: true })
    .select('name currentCode user updatedAt createdAt')
    .populate('user', 'name')
    .sort({ updatedAt: -1 })
    .limit(100);
  res.json({ projects });
};

export const getPublishedProject = async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, isPublished: true })
    .select('name currentCode user updatedAt')
    .populate('user', 'name');
  if (!project) return res.status(404).json({ message: 'This website is not published or does not exist' });
  res.json({ project });
};
