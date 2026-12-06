import mongoose from 'mongoose';
import { Booking } from '../models/Booking.js';

export async function loadOwnBooking(req, res, next) {
  const { id } = req.params;

  const booking = mongoose.isValidObjectId(id)
    ? await Booking.findById(id)
    : null;

  if (!booking) {
    return res.status(404).json({ error: 'Bokningen finns inte' });
  }

  const isOwner = booking.userId.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    return res.status(403).json({ error: 'Det är inte din bokning' });
  }

  req.booking = booking;
  next();
}
