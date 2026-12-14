import { Booking } from '../models/Booking.js';
import mongoose from 'mongoose';
import { clamp } from '../utils/helpfunctions.js';
import { getIO } from '../config/socket.js';
import {
  ensureBookingIsEditable,
  verifyRoomExists,
  ensureRoomIsAvailable,
  validateBookingTimes,
} from '../../services/bookingService.js';

//query for filter on ?upcoming=true, ?roomId, (?userId for admin only)
export const getBookings = async (req, res, next) => {
  const isUser = req.user.role === 'user';
  const filter = isUser ? { userId: req.user.id } : {};
  const { upcoming, roomId, userId } = req.query;
  const page = clamp(Number.parseInt(req.query.page) || 1, 1, 1000);
  const limit = clamp(Number.parseInt(req.query.limit) || 50, 1, 50);

  if (roomId && !mongoose.Types.ObjectId.isValid(roomId)) {
    return res.status(400).json({ error: 'Ogiltigt roomId' });
  }

  Object.assign(
    filter,
    upcoming === 'true' && { endTime: { $gt: new Date() } },
    roomId && { roomId }
  );

  if (req.user.role === 'admin' && userId) {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ error: 'Ogiltigt userId' });
    }
    filter.userId = userId;
  }

  try {
    const bookings = await Booking.find(filter)
      .sort({ startTime: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('roomId', 'name')
      .populate('userId', 'username');
    return res.status(200).json({ page, limit, bookings });
  } catch (error) {
    next(error);
  }
};

//Controll of date-format is already done
export const createBooking = async (req, res, next) => {
  const { roomId, startTime, endTime } = req.body ?? {};

  try {
    await verifyRoomExists(roomId);
    const start = new Date(startTime);
    const end = new Date(endTime);

    validateBookingTimes({ start, end, checkStartInPast: true });
    await ensureRoomIsAvailable({ roomId, start, end });

    const newBooking = await Booking.create({
      roomId,
      userId: req.user.id,
      startTime: start,
      endTime: end,
    });

    const io = getIO();
    io.emit('booking:created', {
      message: 'En ny bokning har skapats!',
      booking: newBooking,
    });
    res.status(201).json({ message: 'Bokning skapad', booking: newBooking });
  } catch (error) {
    next(error);
  }
};

export const updateBooking = async (req, res, next) => {
  const { roomId, startTime, endTime } = req.body ?? {};
  const booking = req.booking; //from loadOwnBooking

  try {
    ensureBookingIsEditable(booking);

    const updatedRoomId = roomId || booking.roomId;
    const start = new Date(startTime);
    const end = new Date(endTime);

    const isStartTimeChanged = start.getTime() !== booking.startTime.getTime();
    const isEndTimeChanged = end.getTime() !== booking.endTime.getTime();

    validateBookingTimes({
      start,
      end,
      checkStartInPast: isStartTimeChanged,
      checkEndInPast: isEndTimeChanged,
    });

    if (roomId && roomId !== booking.roomId.toString()) {
      await verifyRoomExists(roomId);
    }

    await ensureRoomIsAvailable({
      roomId: updatedRoomId,
      startTime: start,
      endTime: end,
      excludeBookingId: booking.id,
    });

    booking.set({ roomId: updatedRoomId, startTime: start, endTime: end });
    const updatedBooking = await booking.save();

    const io = getIO();
    io.emit('booking:updated', {
      message: 'En bokning har uppdaterats!',
      booking: updatedBooking,
    });

    return res
      .status(200)
      .json({ message: 'Bokning uppdaterad', booking: updatedBooking });
  } catch (error) {
    next(error);
  }
};

export const deleteBooking = async (req, res, next) => {
  const booking = req.booking;
  const id = req.params.id; //id is already validated
  try {
    ensureBookingIsEditable(booking);
    const deletedBooking = await Booking.findByIdAndDelete(id);

    if (!deletedBooking) {
      return res.status(404).json({ error: 'Bokningen hittades inte' });
    }

    const io = getIO();
    io.emit('booking:deleted', {
      message: 'En bokning har tagits bort!',
      booking: deletedBooking,
    });

    return res
      .status(200)
      .json({ message: 'Bokningen har tagits bort', booking: deletedBooking });
  } catch (error) {
    next(error);
  }
};
