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

//Endast admin för samtliga roomRoutes
router.use(requireAuth, requireRole('admin'), authorize('handleRooms'));

router
  .route('/')
  .get(getAllRooms)
  .post(
    validateTextFields('name', 'type'),
    validateNumberFields('capacity'),
    createRoom
  );

router
  .route('/:id')
  .put(
    validateTextFields('name', 'type'),
    validateNumberFields('capacity'),
    updateRoom
  )
  .delete(deleteRoom);

export default router;
