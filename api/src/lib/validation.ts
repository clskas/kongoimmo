import { z } from 'zod';

export const otpRequestSchema = z.object({
  phone: z
    .string()
    .min(9)
    .max(20)
    .regex(/^\+?\d+$/, 'Numéro de téléphone invalide'),
});

export const otpVerifySchema = z.object({
  phone: z
    .string()
    .min(9)
    .max(20)
    .regex(/^\+?\d+$/, 'Numéro de téléphone invalide'),
  code: z.string().regex(/^\d{6}$/, 'Code OTP invalide'),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
