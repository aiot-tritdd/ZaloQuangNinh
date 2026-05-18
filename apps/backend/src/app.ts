import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { healthRouter } from './routes/v1/health';
import { paymentsRouter } from './routes/v1/payments';
import { authRouter } from './routes/v1/auth';
import { adminRouter } from './routes/v1/admin';
import { museumRouter } from './routes/v1/museum';
import { accountRouter } from './routes/v1/account';
import { analyticsRouter } from './routes/v1/analytics';
import { graphqlRouter } from './routes/v1/graphql';
import { artifactRouter } from './routes/v1/artifacts';
import { auditLogger } from './middleware/audit';
import type { Request, Response } from 'express';

const CORS_ORIGINS = (process.env.CORS_ORIGINS ?? 'https://zaloapp.com,https://baotan-qn.vn').split(',');

const app = express();

app.use(helmet());
app.use(cors({ origin: CORS_ORIGINS, credentials: true }));
app.use(
  express.json({
    verify: (req: Request, _res: Response, buf: Buffer) => {
      (req as Request & { rawBody?: string }).rawBody = buf.toString('utf8');
    },
  }),
);

app.use(auditLogger);

app.use('/api/v1/health', healthRouter);
app.use('/api/v1/payments', paymentsRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/museum', museumRouter);
app.use('/api/v1/account', accountRouter);
app.use('/api/v1/analytics', analyticsRouter);
app.use('/api/v1/graphql', graphqlRouter);
app.use('/api/v1/artifacts', artifactRouter);

export default app;
