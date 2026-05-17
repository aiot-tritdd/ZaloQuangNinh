import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { healthRouter } from './routes/v1/health';
import { paymentsRouter } from './routes/v1/payments';
import { authRouter } from './routes/v1/auth';
import { adminRouter } from './routes/v1/admin';
import { museumRouter } from './routes/v1/museum';
import type { Request, Response } from 'express';

const app = express();

app.use(helmet());
app.use(cors());
app.use(
  express.json({
    verify: (req: Request, _res: Response, buf: Buffer) => {
      (req as Request & { rawBody?: string }).rawBody = buf.toString('utf8');
    },
  }),
);

app.use('/api/v1/health', healthRouter);
app.use('/api/v1/payments', paymentsRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/museum', museumRouter);

export default app;
