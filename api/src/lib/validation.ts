import { z } from 'zod';
import type { Request, Response, NextFunction } from 'express';

export const otpRequestSchema = z.object({
  phone: z.string().min(9).max(20),
});

export const otpVerifySchema = z.object({
  phone: z.string().min(9).max(20),
  code: z.string().regex(/^\d{6}$/),
});

export const propertyCreateSchema = z.object({
  title: z.string().min(3).max(255),
  description: z.string().max(5000).optional(),
  propertyType: z.enum(['villa', 'apartment', 'house', 'office', 'land', 'commercial']),
  listingType: z.enum(['rent', 'sale']).optional(),
  commune: z.string().min(2).max(100),
  addressDetail: z.string().max(500).optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  bedrooms: z.number().int().min(0).max(50).optional(),
  bathrooms: z.number().int().min(0).max(50).optional(),
  areaSqm: z.number().positive().optional(),
  priceUsd: z.number().positive(),
  amenities: z.array(z.string().max(50)).max(30).optional(),
  emoji: z.string().max(10).optional(),
});

export const favoriteSchema = z.object({
  propertyId: z.string().uuid(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export function validateBody<T extends z.ZodType>(schema: T) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Données invalides',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }
    req.body = parsed.data;
    next();
  };
}

export function validateQuery<T extends z.ZodType>(schema: T) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Paramètres invalides',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }
    (req as Request & { validatedQuery?: z.infer<T> }).validatedQuery = parsed.data;
    next();
  };
}
