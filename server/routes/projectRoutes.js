import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import {
  createProject,
  getMyProjects,
  getProject,
  reviseProject,
  rollbackProject,
  saveCode,
  updateProject,
  deleteProject,
} from '../controllers/projectController.js';

const router = Router();
router.use(protect);

router.route('/').get(getMyProjects).post(createProject);
router.route('/:id').get(getProject).patch(updateProject).delete(deleteProject);
router.post('/:id/revision', reviseProject);
router.post('/:id/rollback/:versionId', rollbackProject);
router.put('/:id/code', saveCode);

export default router;
