import express from 'express';
import { requireAuth, authorize } from '../middleware/auth.js';
import {
  createBooking,
  deleteBooking,
  getBookings,
  updateBooking,
} from '../controllers/bookingController.js';
import { loadOwnBooking } from '../middleware/ownBooking.js';
import { validateDateFields } from '../utils/helpfunctions.js';

const router = express.Router();

router.use(requireAuth);

router
  .route('/')
  .get(authorize('readOwn'), getBookings) //Get the user's bookings (user) or all bookings (admin)
  .post(
    authorize('createOwn'),
    validateDateFields('startTime', 'endTime'),
    createBooking
  );

router
  .route('/:id')
  .put(
    authorize('updateOwn'),
    loadOwnBooking,
    validateDateFields('startTime', 'endTime'),
    updateBooking
  )
  .delete(authorize('deleteOwn'), loadOwnBooking, deleteBooking);
//user can only change own bookings, admin all bookings

export default router;
