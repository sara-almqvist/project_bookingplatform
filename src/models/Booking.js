import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true /*index: true*/,
  },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
});

/*
Index to search for conflictingBookings in the future
bookingSchema.index({roomId: 1, startTime: 1, endTime: 1});*/

export const Booking = mongoose.model('Booking', bookingSchema);
