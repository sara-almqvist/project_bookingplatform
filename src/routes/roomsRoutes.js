import express from 'express';
import { requireAuth, requireRole, authorize } from '../middleware/auth.js';
import {
  validateTextFields,
  validateNumberFields,
} from '../utils/helpfunctions.js';
import {
  createRoom,
  deleteRoom,
  getAllRooms,
  updateRoom,
} from '../controllers/roomController.js';

const router = express.Router();

router.use(requireAuth);

router
  .route('/')
  .get(authorize('seeRooms'), getAllRooms)
  .post(
    requireRole('admin'),
    authorize('handleRooms'),
    validateTextFields('name', 'type'),
    validateNumberFields('capacity'),
    createRoom
  );

router
  .route('/:id')
  .put(
    requireRole('admin'),
    authorize('handleRooms'),
    validateTextFields('name', 'type'),
    validateNumberFields('capacity'),
    updateRoom
  )
  .delete(requireRole('admin'), authorize('handleRooms'), deleteRoom);

export default router;
