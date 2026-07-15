/**
 * Logger — pino với pretty print cho dev, JSON cho production
 */
import pino from 'pino';

const isProd = process.env.NODE_ENV === 'production';

export const logger = pino({
  level: process.env.LOG_LEVEL || (isProd ? 'info' : 'debug'),
  ...(isProd
    ? {
        // Production: JSON logs cho log aggregator
        formatters: {
          level: (label) => ({ level: label }),
        },
      }
    : {
        // Dev: pretty print
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'HH:MM:ss',
            ignore: 'pid,hostname',
          },
        },
      }),
});

export default logger;
