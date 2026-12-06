import { Booking } from '../models/Booking.js';
import mongoose from 'mongoose';

export const getBookings = async (req, res, next) => {
  const isUser = req.user.role === 'user';
  const filter = isUser ? { userId: req.user.id } : {};
  try {
    const bookings = await Booking.find(filter);
    return res.status(200).json(bookings);
  } catch (error) {
    next(error);
  }
};

export const createBooking = async (req, res, next) => {
  const { roomId, startTime, endTime } = req.body ?? {};

  //validera roomId och kolla så datum är korrekt format
  if (!mongoose.Types.ObjectId.isValid(roomId)) {
    return res.status(400).json({ error: 'Ogiltigt rums-ID' });
  }

  try {
    const newBooking = await Booking.create({
      roomId,
      userId: req.user.id,
      startTime,
      endTime,
    });
    res.status(201).json(newBooking);
  } catch (error) {
    next(error);
  }
};

export const updateBooking = async (req, res, next) => {
  const { roomId, startTime, endTime } = req.body ?? {};
  try {
    req.booking.set({ roomId, startTime, endTime });
    const updatedBooking = await req.booking.save();
    return res.status(200).json(updatedBooking);
  } catch (error) {
    next(error);
  }
};

export const deleteBooking = async (req, res, next) => {
  const id = req.params.id; //id har kontrollerats i tidigare middleware
  try {
    const deletedBooking = await Booking.findByIdAndDelete(id);

    if (!deletedBooking) {
      return res.status(404).json({ error: 'Bokningen hittades inte' });
    }

    return res
      .status(200)
      .json({ message: 'Bokningen har tagits bort', booking: deletedBooking });
  } catch (error) {
    next(error);
  }
};
