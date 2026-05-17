import type { NextFunction, Request, Response } from 'express';
import { AuthError, type Role, validateAccessToken } from './service';

type RequestWithAuth = Request & { auth?: { userId: string; role: Role } };

const roleRank: Record<Role, number> = {
  visitor: 1,
  staff: 2,
  'content-admin': 3,
  'system-admin': 4,
};

export function authenticate(req: RequestWithAuth, res: Response, next: NextFunction): void {
  const authHeader = req.header('Authorization');
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : undefined;

  if (!token) {
    res.status(401).json({ error: 'Missing Bearer token' });
    return;
  }

  try {
    req.auth = validateAccessToken(token);
    next();
  } catch (error) {
    if (error instanceof AuthError) {
      res.status(error.statusCode).json({ error: error.message, code: error.code });
      return;
    }

    res.status(500).json({ error: 'Internal authentication error' });
  }
}

export function requireRole(minRole: Role) {
  return (req: RequestWithAuth, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ error: 'Unauthenticated' });
      return;
    }

    if (roleRank[req.auth.role] < roleRank[minRole]) {
      res.status(403).json({ error: 'Forbidden', requiredRole: minRole });
      return;
    }

    next();
  };
}
