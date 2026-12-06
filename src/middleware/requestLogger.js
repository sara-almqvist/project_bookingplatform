import { logger } from '../utils/logger.js';

export function requestLogger(req, res, next) {
  const start = performance.now();
  res.on('finish', () => {
    const ms = Math.round(performance.now() - start);
    const request = `${req.method} ${req.originalUrl}`;
    logger.info(`${request} ${res.statusCode} ${ms} ms`);
  });
  next();
}
