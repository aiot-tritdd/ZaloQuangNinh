import request from 'supertest';
import app from '../src/app';
import { generateTestOtpFor, resetAuthStateForTests } from '../src/auth/service';
import { analyticsService } from '../src/services/analytics';

let visitorToken: string;
let staffToken: string;

beforeEach(async () => {
  resetAuthStateForTests();
  analyticsService.resetForTests();

  const visitorLogin = await request(app)
    .post('/api/v1/auth/login')
    .set('content-type', 'application/json')
    .send(JSON.stringify({ username: 'visitor', password: 'visitor-pass' }));
  visitorToken = visitorLogin.body.session.accessToken as string;

  const staffOtp = generateTestOtpFor('staff');
  const staffLogin = await request(app)
    .post('/api/v1/auth/login')
    .set('content-type', 'application/json')
    .send(JSON.stringify({ username: 'staff', password: 'staff-pass', otp: staffOtp }));
  staffToken = staffLogin.body.session.accessToken as string;
});

describe('GraphQL API gateway', () => {
  it('returns tenant-scoped artifacts', async () => {
    const query = `query { artifacts { id tenantId name } }`;

    const res = await request(app)
      .post('/api/v1/graphql')
      .set('authorization', `Bearer ${visitorToken}`)
      .set('X-Tenant-Id', 'btqn')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ query }));

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.artifacts)).toBe(true);
    expect(res.body.data.artifacts.length).toBeGreaterThanOrEqual(5);
    expect(res.body.data.artifacts[0].tenantId).toBe('btqn');
  });

  it('tracks anonymized event via mutation and exposes dashboard query', async () => {
    const mutation = `
      mutation Track($input: TrackEventInput!) {
        trackAnalyticsEvent(input: $input) { status tenantId mode }
      }
    `;

    const tracked = await request(app)
      .post('/api/v1/graphql')
      .set('authorization', `Bearer ${visitorToken}`)
      .set('X-Client-Context', 'zalo-miniapp')
      .set('content-type', 'application/json')
      .send(
        JSON.stringify({
          query: mutation,
          variables: {
            input: {
              type: 'chatbot.query',
              locale: 'vi',
              sessionId: 'sess-graphql-1',
            },
          },
        }),
      );

    expect(tracked.status).toBe(200);
    expect(tracked.body.data.trackAnalyticsEvent.mode).toBe('anonymized-only');

    const query = `
      query {
        analyticsDashboard {
          tenantId
          kpis { eventsTotal uniqueSessionsApprox }
          totalsByType { key value }
          privacy { storesRawPII decree13Compliant }
        }
      }
    `;

    const dashboard = await request(app)
      .post('/api/v1/graphql')
      .set('authorization', `Bearer ${staffToken}`)
      .set('content-type', 'application/json')
      .send(JSON.stringify({ query }));

    expect(dashboard.status).toBe(200);
    expect(dashboard.body.data.analyticsDashboard.kpis.eventsTotal).toBe(1);
    expect(dashboard.body.data.analyticsDashboard.kpis.uniqueSessionsApprox).toBe(1);
    expect(dashboard.body.data.analyticsDashboard.privacy.storesRawPII).toBe(false);
  });

  it('requires authentication', async () => {
    const res = await request(app)
      .post('/api/v1/graphql')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ query: 'query { artifacts { id } }' }));

    expect(res.status).toBe(401);
  });

  it('forbids visitor from analyticsDashboard query', async () => {
    const res = await request(app)
      .post('/api/v1/graphql')
      .set('authorization', `Bearer ${visitorToken}`)
      .set('content-type', 'application/json')
      .send(
        JSON.stringify({
          query: 'query { analyticsDashboard { tenantId } }',
        }),
      );

    expect(res.status).toBe(400);
    expect(String(res.body.errors?.[0]?.message ?? '')).toContain('Forbidden');
  });
});
