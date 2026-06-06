import { Request, Response, NextFunction } from 'express';

/** Cache court pour les données publiques peu volatiles */
export function publicCache(seconds: number) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    res.set('Cache-Control', `public, max-age=${seconds}, stale-while-revalidate=60`);
    next();
  };
}
