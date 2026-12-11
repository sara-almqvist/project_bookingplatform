import { Server } from 'socket.io';
import { logger } from '../utils/logger.js';

let io;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: '*', // Ersätt med din frontends URL i produktion (t.ex. "http://localhost:3000")
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    logger.info(`En användare anslöt: ${socket.id}`);

    //Lägga till fler lyssnare här

    socket.on('disconnect', () => {
      logger.info(`Användare kopplade från: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error('Socket.io är inte initierat ännu');
  }
  return io;
};
