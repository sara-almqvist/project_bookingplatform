import { app } from './src/app.js';
import connectDB from './src/config/db.js';
import { logger } from './src/utils/logger.js';
import http from 'node:http';
import { initSocket } from './src/config/socket.js';

//Fånga synkrona fel
process.on('uncaughtException', (err) => {
  logger.error('UNCAUGHT EXCEPTION! Stänger ner...', {
    message: err.message,
    stack: err.stack,
  });

  //Tid för att skriva klart filen innan exit
  setTimeout(() => {
    process.exit(1);
  }, 500);
});

const port = Number(process.env.PORT ?? 3000);

await connectDB();

const httpServer = http.createServer(app);

initSocket(httpServer);

httpServer.listen(port, (error) => {
  if (error) throw error;
  console.log(`Servern lyssnar på port ${port}`);
});

//Fånga ohanterade Promise-fel/asynkrona fel
process.on('unhandledRejection', (reason) => {
  logger.error('UNHANDLED REJECTION! Stänger ner...', {
    reason: reason instanceof Error ? reason.stack : reason,
  });
  httpServer.close(() => {
    process.exit(1);
  });
});
