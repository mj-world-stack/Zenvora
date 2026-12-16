import { Request, Response, NextFunction } from 'express';
import { redis } from '../index';

const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS = 100; // 100 requests per minute

const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export const rateLimiter = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const key = req.ip || 'unknown';
  const now = Date.now();

  if (redis) {
    try {
      const redisKey = `ratelimit:${key}`;
      const current = await redis.incr(redisKey);

      if (current === 1) {
        await redis.pexpire(redisKey, WINDOW_MS);
      }

      const ttl = await redis.pttl(redisKey);

      res.setHeader('X-RateLimit-Limit', MAX_REQUESTS);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, MAX_REQUESTS - current));
      res.setHeader('X-RateLimit-Reset', new Date(now + ttl).toISOString());

      if (current > MAX_REQUESTS) {
        res.status(429).json({
          success: false,
          error: {
            code: 'RATE_LIMITED',
            message: 'Too many requests, please try again later',
          },
        });
        return;
      }
    } catch (error) {
      // Fallback to in-memory if Redis fails
      fallbackRateLimit(key, now, res, next);
      return;
    }
  } else {
    fallbackRateLimit(key, now, res, next);
    return;
  }

  next();
};

function fallbackRateLimit(key: string, now: number, res: Response, next: NextFunction): void {
  const record = rateLimitStore.get(key);

  if (!record || now > record.resetTime) {
    rateLimitStore.set(key, { count: 1, resetTime: now + WINDOW_MS });
    res.setHeader('X-RateLimit-Limit', MAX_REQUESTS);
    res.setHeader('X-RateLimit-Remaining', MAX_REQUESTS - 1);
    res.setHeader('X-RateLimit-Reset', new Date(now + WINDOW_MS).toISOString());
    next();
    return;
  }

  record.count++;
  res.setHeader('X-RateLimit-Limit', MAX_REQUESTS);
  res.setHeader('X-RateLimit-Remaining', Math.max(0, MAX_REQUESTS - record.count));
  res.setHeader('X-RateLimit-Reset', new Date(record.resetTime).toISOString());

  if (record.count > MAX_REQUESTS) {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests, please try again later',
      },
    });
    return;
  }

  next();
}

// Cleanup old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of rateLimitStore.entries()) {
    if (now > record.resetTime) {
      rateLimitStore.delete(key);
    }
  }
}, 5 * 60 * 1000);