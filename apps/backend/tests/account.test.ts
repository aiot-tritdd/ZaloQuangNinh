import request from 'supertest';
import app from '../src/app';
import { generateTestOtpFor, resetAuthStateForTests } from '../src/auth/service';
import { resetAccountStateForTests } from '../src/services/account';

describe('Data subject rights endpoints', () => {
  beforeEach(() => {
    resetAuthStateForTests();
    resetAccountStateForTests();
  });

  it('exports account data for authenticated users', async () => {
    const login = await request(app)
      .post('/api/v1/auth/login')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ username: 'visitor', password: 'visitor-pass' }));

    const res = await request(app)
      .get('/api/v1/account/data-export')
      .set('authorization', `Bearer ${login.body.session.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.data.profile.userId).toBe('u-visitor-01');
    expect(res.body.data.privacy.analyticsStorage).toBe('anonymized');
    expect(res.body.data.privacy.decree13Compliant).toBe(true);
  });

  it('requires auth for data export', async () => {
    const res = await request(app).get('/api/v1/account/data-export');
    expect(res.status).toBe(401);
  });

  it('queues account deletion only when confirm=true', async () => {
    const otp = generateTestOtpFor('staff');
    const login = await request(app)
      .post('/api/v1/auth/login')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ username: 'staff', password: 'staff-pass', otp }));

    const invalid = await request(app)
      .delete('/api/v1/account/delete')
      .set('authorization', `Bearer ${login.body.session.accessToken}`)
      .set('content-type', 'application/json')
      .send(JSON.stringify({ confirm: false }));
    expect(invalid.status).toBe(400);

    const accepted = await request(app)
      .delete('/api/v1/account/delete')
      .set('authorization', `Bearer ${login.body.session.accessToken}`)
      .set('content-type', 'application/json')
      .send(JSON.stringify({ confirm: true, reason: 'user request' }));

    expect(accepted.status).toBe(202);
    expect(accepted.body.status).toBe('queued');
    expect(accepted.body.requestId).toBeTruthy();
    expect(accepted.body.analytics.mode).toBe('anonymized-only');

    const idempotent = await request(app)
      .delete('/api/v1/account/delete')
      .set('authorization', `Bearer ${login.body.session.accessToken}`)
      .set('content-type', 'application/json')
      .send(JSON.stringify({ confirm: true }));
    expect(idempotent.status).toBe(202);
    expect(idempotent.body.requestId).toBe(accepted.body.requestId);
  });
});
