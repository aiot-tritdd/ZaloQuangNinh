import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { AuthError, generateTestOtpFor, login, refresh } from '../../auth/service';

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
  otp: z.string().length(6).optional(),
});

const refreshSchema = z.object({
  refreshToken: z.string().uuid(),
});

export const authRouter = Router();

authRouter.post('/login', (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request body', issues: parsed.error.issues });
  }

  try {
    const session = login(parsed.data.username, parsed.data.password, parsed.data.otp);
    return res.status(200).json({ status: 'authenticated', session });
  } catch (error) {
    if (error instanceof AuthError) {
      return res.status(error.statusCode).json({ error: error.message, code: error.code });
    }
    return res.status(500).json({ error: 'Internal auth error' });
  }
});

authRouter.post('/refresh', (req: Request, res: Response) => {
  const parsed = refreshSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request body', issues: parsed.error.issues });
  }

  try {
    const session = refresh(parsed.data.refreshToken);
    return res.status(200).json({ status: 'refreshed', session });
  } catch (error) {
    if (error instanceof AuthError) {
      return res.status(error.statusCode).json({ error: error.message, code: error.code });
    }
    return res.status(500).json({ error: 'Internal auth error' });
  }
});

if (process.env.NODE_ENV === 'test') {
  authRouter.get('/_test/otp/:username', (req: Request, res: Response) => {
    try {
      const username = Array.isArray(req.params.username)
        ? req.params.username[0]
        : req.params.username;
      const otp = generateTestOtpFor(username);
      return res.status(200).json({ otp });
    } catch {
      return res.status(404).json({ error: 'No OTP seed for user' });
    }
  });
}
