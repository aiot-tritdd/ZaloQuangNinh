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

describe('Analytics API', () => {
  it('accepts anonymized events and returns aggregate dashboard for staff', async () => {
    const eventOne = await request(app)
      .post('/api/v1/analytics/events')
      .set('authorization', `Bearer ${visitorToken}`)
      .set('X-Client-Context', 'zalo-miniapp')
      .set('content-type', 'application/json')
      .send(
        JSON.stringify({
          type: 'artifact.view',
          locale: 'vi',
          artifactId: 'a1',
          sessionId: 'sess-0001',
        }),
      );

    expect(eventOne.status).toBe(202);
    expect(eventOne.body.analytics.mode).toBe('anonymized-only');

    const eventTwo = await request(app)
      .post('/api/v1/analytics/events')
      .set('authorization', `Bearer ${visitorToken}`)
      .set('X-Client-Context', 'zalo-miniapp')
      .set('content-type', 'application/json')
      .send(
        JSON.stringify({
          type: 'audio.play',
          locale: 'en',
          artifactId: 'a1',
          zone: 'z2',
          sessionId: 'sess-0002',
        }),
      );

    expect(eventTwo.status).toBe(202);

    const dashboard = await request(app)
      .get('/api/v1/analytics/dashboard')
      .set('authorization', `Bearer ${staffToken}`);

    expect(dashboard.status).toBe(200);
    expect(dashboard.body.data.kpis.eventsTotal).toBe(2);
    expect(dashboard.body.data.kpis.uniqueSessionsApprox).toBe(2);
    expect(dashboard.body.data.totalsByType['artifact.view']).toBe(1);
    expect(dashboard.body.data.languageBreakdown.vi).toBe(1);
    expect(dashboard.body.data.privacy.storesRawPII).toBe(false);
  });

  it('forbids visitor role from dashboard', async () => {
    const dashboard = await request(app)
      .get('/api/v1/analytics/dashboard')
      .set('authorization', `Bearer ${visitorToken}`);

    expect(dashboard.status).toBe(403);
  });
});
