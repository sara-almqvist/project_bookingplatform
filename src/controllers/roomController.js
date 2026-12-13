import mongoose from 'mongoose';
import { Room } from '../models/Room.js';
import { redis } from '../config/cache.js';

export const createRoom = async (req, res, next) => {
  const { name, capacity, type } = req.body;

  try {
    const findExistingRoom = await Room.findOne({ name });
    if (findExistingRoom) {
      return res.status(409).json({ error: 'Rumsnamnet är upptaget' });
    }

    const newRoom = await Room.create({ name, capacity, type });
    if (redis?.isOpen) {
      await redis.del('rooms:all');
    }

    return res.status(201).json({
      message: 'Rum skapat',
      room: {
        id: newRoom._id,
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
    const cacheKey = 'rooms:all';
    if (redis?.isOpen) {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json(JSON.parse(cached));
      }
    }

    const allRooms = await Room.find();

    if (redis?.isOpen) {
      await redis.setEx(cacheKey, 3600, JSON.stringify(allRooms));
    }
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
    const occupiedRoomName = await Room.findOne({
      name: name,
      id: { $ne: id },
    });
    if (occupiedRoomName) {
      return res
        .status(409)
        .json({ error: 'Namnet finns redan på ett annat rum' });
    }

    const updatedRoom = await Room.findByIdAndUpdate(
      id,
      { name, capacity, type },
      { runValidators: true, returnDocument: 'after' }
    );

    if (!updatedRoom) {
      return res.status(404).json({ error: 'Rummet hittades inte' });
    }

    if (redis?.isOpen) {
      await redis.del('rooms:all');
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

    if (redis?.isOpen) {
      await redis.del('rooms:all');
    }
    return res
      .status(200)
      .json({ message: 'Rummet har tagits bort', room: deletedRoom });
  } catch (error) {
    next(error);
  }
};
