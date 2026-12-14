import mongoose from 'mongoose';
import { Room } from '../src/models/Room.js';
import { Booking } from '../src/models/Booking.js';

const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export const verifyRoomExists = async (roomId) => {
  if (!mongoose.Types.ObjectId.isValid(roomId)) {
    throw createHttpError(400, 'Ogiltigt rums-ID');
  }
  const room = await Room.findById(roomId);
  if (!room) {
    throw createHttpError(404, 'Rummet finns inte');
  }
  return room;
};

export const ensureRoomIsAvailable = async ({
  roomId,
  start,
  end,
  excludeBookingId = null,
}) => {
  const query = { roomId, startTime: { $lt: end }, endTime: { $gt: start } };

  if (excludeBookingId) {
    query.id = { $ne: excludeBookingId };
  }

  const conflictingBooking = await Booking.findOne(query);
  if (conflictingBooking) {
    throw createHttpError(409, 'Rummet är redan bokat under den valda tiden');
  }
};

export const validateBookingTimes = ({
  start,
  end,
  checkStartInPast = true,
  checkEndInPast = false,
}) => {
  if (end <= start) {
    throw createHttpError(400, 'Sluttiden måste vara efter starttiden');
  }

  const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
  if (checkStartInPast && start < fiveMinutesAgo) {
    throw createHttpError(400, 'Starttiden har redan passerat');
  }

  if (checkEndInPast && end < new Date()) {
    throw createHttpError(400, 'Sluttiden har redan passerat');
  }
};

export const ensureBookingIsEditable = (booking) => {
  if (booking.endTime < new Date()) {
    throw createHttpError(
      400,
      'Det går inte att ändra en redan avslutad bokning'
    );
  }
};
