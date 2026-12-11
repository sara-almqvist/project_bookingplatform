import { Booking } from '../models/Booking.js';
import { Room } from '../models/Room.js';
import mongoose from 'mongoose';
import { clamp } from '../utils/helpfunctions.js';
import { getIO } from '../config/socket.js';

//query for filter on ?upcoming=true, ?roomId, (?userId for admin only)
export const getBookings = async (req, res, next) => {
  const isUser = req.user.role === 'user';
  const filter = isUser ? { userId: req.user.id } : {};
  const { upcoming, roomId } = req.query;
  const page = clamp(Number.parseInt(req.query.page) || 1, 1, 1000);
  const limit = clamp(Number.parseInt(req.query.limit || 50, 1, 50));

  Object.assign(
    filter,
    upcoming === 'true' && { endTime: { $gt: new Date() } },
    roomId && { roomId }
  );

  if (roomId && !mongoose.Types.ObjectId.isValid(roomId)) {
    return res.status(400).json({ error: 'Ogiltigt roomId' });
  }

  if (req.user.role === 'admin') {
    if (
      req.query.userId &&
      !mongoose.Types.ObjectId.isValid(req.query.userId)
    ) {
      return res.status(400).json({ error: 'Ogiltigt userId' });
    }
    Object.assign(filter, req.query.userId && { userId: req.query.userId });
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

  if (!mongoose.Types.ObjectId.isValid(roomId)) {
    return res.status(400).json({ error: 'Ogiltigt rums-ID' });
  }

  const start = new Date(startTime);
  const end = new Date(endTime);

  if (end <= start) {
    return res
      .status(400)
      .json({ error: 'Sluttiden måste vara efter starttiden' });
  }

  const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
  if (start < fiveMinutesAgo) {
    return res.status(400).json({ error: 'Starttiden har redan passerat' });
  }

  try {
    //Check room exists
    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({ error: 'Rummet finns inte' });
    }

    //check if room is available
    const conflictingBooking = await Booking.findOne({
      roomId: roomId,
      startTime: { $lt: end },
      endTime: { $gt: start },
    });

    if (conflictingBooking) {
      return res
        .status(409)
        .json({ error: 'Rummet är redan bokat under den valda tiden' });
    }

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
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Ogiltigt boknings-ID' });
  }

  try {
    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({ error: 'Bokningen hittades inte' });
    }

    const updatedRoomId = roomId || booking.roomId;
    const start = startTime ? new Date(startTime) : booking.startTime;
    const end = endTime ? new Date(endTime) : booking.endTime;

    if (end <= start) {
      return res
        .status(400)
        .json({ error: 'Sluttiden måste vara efter starttiden' });
    }

    const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
    if (start < fiveMinutesAgo) {
      return res.status(400).json({ error: 'Starttiden har redan passerat' });
    }

    //Check room exists
    if (roomId) {
      if (!mongoose.Types.ObjectId.isValid(roomId)) {
        return res.status(400).json({ error: 'Ogiltigt rums-ID' });
      }
    }
    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({ error: 'Rummet finns inte' });
    }

    //check if room is available
    const conflictingBooking = await Booking.findOne({
      _id: { $ne: id },
      roomId: updatedRoomId,
      startTime: { $lt: end },
      endTime: { $gt: start },
    });

    if (conflictingBooking) {
      return res
        .status(409)
        .json({ error: 'Rummet är redan bokat under den valda tiden' });
    }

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
  const id = req.params.id; //id har kontrollerats i tidigare middleware
  try {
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
