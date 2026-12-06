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
  .get(authorize('readOwn'), getBookings) //Hämta användarens bokningar (User) eller alla bokningar (Admin)
  .post(
    authorize('createOwn'),
    validateDateFields('startTime', 'endTime'),
    createBooking
  ); //Skapa en ny bokning

router
  .route('/:id')
  .put(
    authorize('updateOwn'),
    loadOwnBooking,
    validateDateFields('startTime', 'endTime'),
    updateBooking
  ) //Uppdatera en bokning
  .delete(authorize('deleteOwn'), loadOwnBooking, deleteBooking); //Ta bort en bokning
//Ska bara kunna göras av skaparen eller Admin

export default router;
