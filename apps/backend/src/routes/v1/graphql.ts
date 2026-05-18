import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { buildSchema, graphql } from 'graphql';
import { authenticate, requireRole } from '../../auth/middleware';
import { analyticsService, type AnalyticsEventType } from '../../services/analytics';
import { artifacts, tours, DEFAULT_TENANT } from './museum';

export const graphqlRouter = Router();
graphqlRouter.use(authenticate);

function tenantId(req: Request): string {
  return req.header('X-Tenant-Id') ?? DEFAULT_TENANT;
}

type RequestAuth = Request & { auth?: { userId: string; role: string } };

function assertStaff(req: Request): void {
  const role = (req as RequestAuth).auth?.role;
  if (!role || (role !== 'staff' && role !== 'content-admin' && role !== 'system-admin')) {
    throw new Error('Forbidden');
  }
}

type GraphQLBody = {
  query: string;
  variables?: Record<string, unknown>;
  operationName?: string;
};

const bodySchema = z.object({
  query: z.string().min(1),
  variables: z.record(z.unknown()).optional(),
  operationName: z.string().min(1).optional(),
});

const schema = buildSchema(`
  type Artifact {
    id: ID!
    tenantId: String!
    name: String!
    era: String!
    description: String!
  }

  type Tour {
    id: ID!
    tenantId: String!
    name: String!
    artifactIds: [String!]!
    durationMin: Int!
  }

  type DashboardKpis {
    eventsTotal: Int!
    uniqueSessionsApprox: Int!
  }

  type DashboardPrivacy {
    mode: String!
    storesRawPII: Boolean!
    decree13Compliant: Boolean!
  }

  type MetricPair {
    key: String!
    value: Int!
  }

  type AnalyticsDashboard {
    tenantId: String!
    kpis: DashboardKpis!
    totalsByType: [MetricPair!]!
    languageBreakdown: [MetricPair!]!
    topArtifacts: [MetricPair!]!
    zoneCounts: [MetricPair!]!
    clientContexts: [MetricPair!]!
    privacy: DashboardPrivacy!
  }

  type AnalyticsEventAccepted {
    status: String!
    tenantId: String!
    mode: String!
  }

  input TrackEventInput {
    type: String!
    locale: String
    artifactId: String
    zone: String
    sessionId: String
  }

  type Query {
    artifacts: [Artifact!]!
    artifact(id: ID!): Artifact
    tours: [Tour!]!
    analyticsDashboard: AnalyticsDashboard!
  }

  type Mutation {
    trackAnalyticsEvent(input: TrackEventInput!): AnalyticsEventAccepted!
  }
`);

const ALLOWED_EVENTS: AnalyticsEventType[] = [
  'artifact.view',
  'audio.play',
  'tour.completed',
  'ticket.purchased',
  'chatbot.query',
];

function toPairs(input: Record<string, number>): { key: string; value: number }[] {
  return Object.entries(input)
    .map(([key, value]) => ({ key, value }))
    .sort((a, b) => b.value - a.value || a.key.localeCompare(b.key));
}

const root = {
  artifacts: (_args: unknown, req: Request) => {
    const tid = tenantId(req);
    return [...artifacts.values()].filter((item) => item.tenantId === tid);
  },
  artifact: ({ id }: { id: string }, req: Request) => {
    const item = artifacts.get(id);
    if (!item || item.tenantId !== tenantId(req)) {
      return null;
    }
    return item;
  },
  tours: (_args: unknown, req: Request) => {
    const tid = tenantId(req);
    return [...tours.values()].filter((item) => item.tenantId === tid);
  },
  analyticsDashboard: (_args: unknown, req: Request) => {
    assertStaff(req);
    const dashboard = analyticsService.dashboard(tenantId(req));
    return {
      tenantId: dashboard.tenantId,
      kpis: dashboard.kpis,
      totalsByType: toPairs(dashboard.totalsByType),
      languageBreakdown: toPairs(dashboard.languageBreakdown),
      topArtifacts: toPairs(dashboard.topArtifacts),
      zoneCounts: toPairs(dashboard.zoneCounts),
      clientContexts: toPairs(dashboard.clientContexts),
      privacy: dashboard.privacy,
    };
  },
  trackAnalyticsEvent: ({ input }: { input: Record<string, unknown> }, req: Request) => {
    const type = String(input.type ?? '');
    if (!ALLOWED_EVENTS.includes(type as AnalyticsEventType)) {
      throw new Error('Unsupported analytics event type');
    }

    const auth = (req as RequestAuth).auth;

    analyticsService.ingest({
      tenantId: tenantId(req),
      type: type as AnalyticsEventType,
      locale: typeof input.locale === 'string' ? input.locale : undefined,
      artifactId: typeof input.artifactId === 'string' ? input.artifactId : undefined,
      zone: typeof input.zone === 'string' ? input.zone : undefined,
      sessionKey: typeof input.sessionId === 'string' ? input.sessionId : auth?.userId,
      clientContext: req.header('X-Client-Context') ?? 'graphql',
    });

    return {
      status: 'accepted',
      tenantId: tenantId(req),
      mode: 'anonymized-only',
    };
  },
};

graphqlRouter.post('/', requireRole('visitor'), async (req: Request, res: Response) => {
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid GraphQL payload', issues: parsed.error.issues });
  }

  const body = parsed.data as GraphQLBody;

  const result = await graphql({
    schema,
    source: body.query,
    rootValue: root,
    variableValues: body.variables,
    operationName: body.operationName,
    contextValue: req,
  });

  return res.status(result.errors?.length ? 400 : 200).json(result);
});
