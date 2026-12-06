import express from 'express';
import authRoutes from './routes/authRoutes.js';
import roomsRoutes from './routes/roomsRoutes.js';
import bookingsRoutes from './routes/bookingsRoutes.js';
import usersRoutes from './routes/usersRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/requestLogger.js';

export const app = express();

app.use(express.json());
app.use(requestLogger);

app.use('/auth', authRoutes);
app.use('/rooms', roomsRoutes);
app.use('/bookings', bookingsRoutes);
app.use('/users', usersRoutes);

app.get('/', (req, res, next) => {
  res.json({ message: 'Det fungerar' });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Sidan hittades inte' });
});

app.use(errorHandler);
