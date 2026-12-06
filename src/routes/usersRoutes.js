import express from 'express';
import { authorize, requireAuth, requireRole } from '../middleware/auth.js';
import { deleteUser, getAllUsers } from '../controllers/userController.js';

const router = express.Router();

router.use(requireAuth, requireRole('admin'), authorize('handleUsers'));

router.get('/', getAllUsers);

router.delete('/:id', deleteUser);

export default router;
