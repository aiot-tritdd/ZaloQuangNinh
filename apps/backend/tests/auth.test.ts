import request from 'supertest';
import app from '../src/app';
import {
  generateTestOtpFor,
  resetAuthStateForTests,
  setAuthNowForTests,
} from '../src/auth/service';

describe('Auth/session controls (ATTT L2 baseline)', () => {
  beforeEach(() => {
    resetAuthStateForTests();
  });

  afterEach(() => {
    setAuthNowForTests(null);
  });

  it('requires MFA for staff credentials and issues session after valid OTP', async () => {
    const now = Date.UTC(2026, 4, 16, 10, 0, 0);
    setAuthNowForTests(now);

    const mfaRequired = await request(app)
      .post('/api/v1/auth/login')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ username: 'staff', password: 'staff-pass' }));
    expect(mfaRequired.status).toBe(401);
    expect(mfaRequired.body.code).toBe('MFA_REQUIRED');

    const otp = generateTestOtpFor('staff');
    const verified = await request(app)
      .post('/api/v1/auth/login')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ username: 'staff', password: 'staff-pass', otp }));
    expect(verified.status).toBe(200);
    expect(verified.body.status).toBe('authenticated');
    expect(verified.body.session.role).toBe('staff');
    expect(verified.body.session.accessToken).toBeTruthy();
  });

  it('locks account after 5 failed login attempts', async () => {
    for (let i = 0; i < 4; i += 1) {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .set('content-type', 'application/json')
        .send(JSON.stringify({ username: 'visitor', password: 'wrong-password' }));
      expect(res.status).toBe(401);
    }

    const fifthFailure = await request(app)
      .post('/api/v1/auth/login')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ username: 'visitor', password: 'wrong-password' }));
    expect(fifthFailure.status).toBe(401);

    const blocked = await request(app)
      .post('/api/v1/auth/login')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ username: 'visitor', password: 'wrong-password' }));
    expect(blocked.status).toBe(423);
    expect(blocked.body.code).toBe('ACCOUNT_LOCKED');
  });

  it('enforces RBAC on system-admin endpoint', async () => {
    const visitorLogin = await request(app)
      .post('/api/v1/auth/login')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ username: 'visitor', password: 'visitor-pass' }));
    expect(visitorLogin.status).toBe(200);

    const denied = await request(app)
      .get('/api/v1/admin/rbac/system')
      .set('authorization', `Bearer ${visitorLogin.body.session.accessToken}`);
    expect(denied.status).toBe(403);

    const now = Date.UTC(2026, 4, 16, 10, 5, 0);
    setAuthNowForTests(now);
    const adminOtp = generateTestOtpFor('sysadmin');
    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ username: 'sysadmin', password: 'sysadmin-pass', otp: adminOtp }));
    expect(adminLogin.status).toBe(200);

    const allowed = await request(app)
      .get('/api/v1/admin/rbac/system')
      .set('authorization', `Bearer ${adminLogin.body.session.accessToken}`);
    expect(allowed.status).toBe(200);
    expect(allowed.body.scope).toBe('system-admin');
  });

  it('expires access tokens after timeout window', async () => {
    const start = Date.UTC(2026, 4, 16, 11, 0, 0);
    setAuthNowForTests(start);
    const otp = generateTestOtpFor('staff');
    const login = await request(app)
      .post('/api/v1/auth/login')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ username: 'staff', password: 'staff-pass', otp }));

    setAuthNowForTests(start + 5 * 60 * 1000);
    const valid = await request(app)
      .get('/api/v1/admin/audit')
      .set('authorization', `Bearer ${login.body.session.accessToken}`);
    expect(valid.status).toBe(200);

    setAuthNowForTests(start + 61 * 60 * 1000);
    const expired = await request(app)
      .get('/api/v1/admin/audit')
      .set('authorization', `Bearer ${login.body.session.accessToken}`);
    expect(expired.status).toBe(401);
    expect(expired.body.code).toBe('SESSION_EXPIRED');
  });
});
