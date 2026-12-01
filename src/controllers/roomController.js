import mongoose from 'mongoose';
import { Room } from '../models/Room.js';

export const createRoom = async (res, req, next) => {
  const { name, capacity, type } = req.body;

  try {
    const findExistingRoom = await Room.findOne({ name });
    if (findExistingRoom) {
      return res.status(409).json({ error: 'Rumsnamnet är upptaget' });
    }

    const newRoom = await Room.create({ name, capacity, type });

    return res.status(201).json({
      message: 'Rum skapat',
      room: {
        name: newRoom.name,
        capacity: newRoom.capacity,
        type: newRoom.type,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllRooms = async (req, res, next) => {
  try {
    const allRooms = await Room.find();

    return res.status(200).json({ rooms: allRooms, count: allRooms.length });
  } catch (error) {
    next(error);
  }
};

export const updateRoom = async (req, res, next) => {
  const { name, capacity, type } = req.body;
  const id = req.params.id;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Ogiltigt rums-ID' });
  }

  try {
    const updatedRoom = await Room.findByIdAndUpdate(
      id,
      { name, capacity, type },
      { runValidators: true, returnDocument: 'after' }
    );

    if (!updatedRoom) {
      return res.status(404).json({ error: 'Rummet hittades inte' });
    }

    return res
      .status(200)
      .json({ message: 'Rummet har uppdaterats', room: updateRoom });
  } catch (error) {
    next(error);
  }
};

export const deleteRoom = async (req, res, next) => {
  const id = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Ogiltigt rums-ID' });
  }

  try {
    const deletedRoom = await Room.findByIdAndDelete(id);

    if (!deletedRoom) {
      return res.status(404).json({ error: 'Rummet hittades inte' });
    }

    return res
      .status(200)
      .json({ message: 'Rummet har tagits bort', room: deletedRoom });
  } catch (error) {
    next(error);
  }
};
