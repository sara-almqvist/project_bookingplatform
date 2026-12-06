import { User } from '../models/User.js';
import mongoose from 'mongoose';

export const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find()
      .select('username role')
      .populate({
        path: 'bookings',
        options: { sort: { startTime: 1 } },
        populate: {
          path: 'roomId',
          select: 'name',
        },
      });
    return res.status(200).json({ users });
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  const id = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Ogiltigt Användar-ID' });
  }

  try {
    const deletedUser = await User.findByIdAndDelete(id);

    if (!deletedUser) {
      return res.status(404).json({ error: 'Användaren hittades inte' });
    }

    return res.status(200).json({ message: 'Användaren har tagits bort' });
  } catch (error) {
    next(error);
  }
};
