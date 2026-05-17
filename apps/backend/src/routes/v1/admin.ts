import { Router, type Request, type Response } from 'express';
import { authenticate, requireRole } from '../../auth/middleware';

export const adminRouter = Router();

adminRouter.get('/audit', authenticate, requireRole('staff'), (req: Request, res: Response) => {
  const auth = (req as Request & { auth?: { userId: string; role: string } }).auth;
  res.status(200).json({ status: 'ok', scope: 'staff', userId: auth?.userId, role: auth?.role });
});

adminRouter.get(
  '/rbac/system',
  authenticate,
  requireRole('system-admin'),
  (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', scope: 'system-admin' });
  },
);
