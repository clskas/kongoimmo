import { Injectable, NestMiddleware, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

type Bucket = { count: number; resetAt: number };

@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private buckets = new Map<string, Bucket>();
  private readonly windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10);
  private readonly max = parseInt(process.env.RATE_LIMIT_MAX || '120', 10);
  private readonly otpMax = parseInt(process.env.RATE_LIMIT_OTP_MAX || '10', 10);

  use(req: Request, res: Response, next: NextFunction) {
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || 'unknown';
    const isOtp = req.path.startsWith('/auth/otp');
    const limit = isOtp ? this.otpMax : this.max;
    const key = `${ip}:${isOtp ? 'otp' : 'global'}`;
    const now = Date.now();
    let bucket = this.buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + this.windowMs };
      this.buckets.set(key, bucket);
    }
    bucket.count += 1;
    res.setHeader('X-RateLimit-Limit', String(limit));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, limit - bucket.count)));
    if (bucket.count > limit) {
      throw new HttpException(
        'Trop de requêtes. Réessayez dans une minute.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    next();
  }
}
