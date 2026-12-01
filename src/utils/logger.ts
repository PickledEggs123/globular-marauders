import {formatWithOptions} from 'node:util';
import winston from 'winston';

const output = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(({timestamp, level, message}) => `${timestamp} ${level}: ${message}`),
    ),
    transports: [
        new winston.transports.File({ filename: 'error.log', level: 'error' }),
        new winston.transports.File({ filename: 'combined.log' }),
        new winston.transports.Console({ format: winston.format.simple() })
    ],
});

const logger = {
    info: (...args: unknown[]) => output.info(formatWithOptions({colors: false}, ...args)),
    error: (...args: unknown[]) => output.error(formatWithOptions({colors: false}, ...args)),
};

export default logger;