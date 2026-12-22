import { Router } from 'express';
import { getPublishedProjects, getPublishedProject } from '../controllers/communityController.js';

const router = Router();

router.get('/', getPublishedProjects);
router.get('/:id', getPublishedProject);

export default router;
