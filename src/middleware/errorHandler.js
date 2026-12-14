import { logger } from '../utils/logger.js';

export function errorHandler(err, req, res, next) {
  logger.error(err.message || 'Serverfel', {
    stack: err.stack,
    method: req.method,
    url: req.originalUrl,
    statusCode: err.statusCode || 500,
  });

  // Om ett svar redan har börjat skickas, låt Express standardhanterare ta över
  if (res.headersSent) {
    return next(err);
  }

  // Hantera dubbletter i MongoDB/Mongoose (t.ex. om unikt användarnamn krockar)
  if (err.code === 11000) {
    return res.status(409).json({
      error: 'Resursen finns redan i databasen (dubblett)',
    });
  }

  // Hantera valideringsfel från Mongoose
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Ogiltig indata',
      details: err.message,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      error: `Ogiltigt format för ${err.path}`,
    });
  }

  // Standardfel (500 Internal Server Error)
  const statusCode = err.statusCode || 500;
  const isServerError = statusCode >= 500;
  const message =
    isServerError && process.env.NODE_ENV === 'production'
      ? 'Ett oväntat serverfel inträffade'
      : err.message || 'Ett oväntat serverfel inträffade';

  res.status(statusCode).json({
    error: message,
  });
}
