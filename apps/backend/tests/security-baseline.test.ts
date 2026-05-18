import request from 'supertest';
import app from '../src/app';

describe('Security baseline regression checks', () => {
  it('returns core helmet hardening headers', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-dns-prefetch-control']).toBe('off');
    expect(typeof res.headers['x-frame-options']).toBe('string');
  });

  it('allows configured CORS origin and blocks unknown origin', async () => {
    const allowed = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://zaloapp.com');
    expect(allowed.headers['access-control-allow-origin']).toBe('https://zaloapp.com');

    const denied = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://evil.example');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('rejects oversized JSON payloads (request size guard)', async () => {
    const bigString = 'A'.repeat(130_000);
    const oversized = JSON.stringify({ username: bigString, password: 'x' });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('content-type', 'application/json')
      .send(oversized);

    expect(res.status).toBe(413);
  });
});
