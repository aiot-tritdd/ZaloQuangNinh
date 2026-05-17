import request from 'supertest';
import app from '../src/app';
import { resetAuthStateForTests } from '../src/auth/service';

let visitorToken: string;

beforeAll(async () => {
  resetAuthStateForTests();
  const res = await request(app)
    .post('/api/v1/auth/login')
    .set('content-type', 'application/json')
    .send(JSON.stringify({ username: 'visitor', password: 'visitor-pass' }));
  visitorToken = res.body.session?.accessToken as string;
  expect(visitorToken).toBeTruthy();
});

describe('Museum API — artifacts (seed data)', () => {
  it('GET /artifacts returns 5 seeded artifacts for default tenant', async () => {
    const res = await request(app)
      .get('/api/v1/museum/artifacts')
      .set('Authorization', `Bearer ${visitorToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(5);
    expect(res.body.data[0]).toMatchObject({
      name: 'Trống đồng Đông Sơn',
      era: expect.any(String),
    });
  });

  it('GET /artifacts/:id returns a single artifact', async () => {
    const res = await request(app)
      .get('/api/v1/museum/artifacts/a1')
      .set('Authorization', `Bearer ${visitorToken}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe('a1');
  });

  it('GET /artifacts/:id 404s for unknown artifact', async () => {
    const res = await request(app)
      .get('/api/v1/museum/artifacts/does-not-exist')
      .set('Authorization', `Bearer ${visitorToken}`);
    expect(res.status).toBe(404);
  });
});

describe('Museum API — tours (seed data)', () => {
  it('GET /tours returns 2 seeded tours', async () => {
    const res = await request(app)
      .get('/api/v1/museum/tours')
      .set('Authorization', `Bearer ${visitorToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
  });

  it('GET /tours/:id returns tour detail', async () => {
    const res = await request(app)
      .get('/api/v1/museum/tours/t1')
      .set('Authorization', `Bearer ${visitorToken}`);
    expect(res.status).toBe(200);
    expect(res.body.artifactIds).toEqual(['a1', 'a2', 'a3']);
  });

  it('POST /tours/:id/complete fires tour.completed event', async () => {
    const res = await request(app)
      .post('/api/v1/museum/tours/t1/complete')
      .set('Authorization', `Bearer ${visitorToken}`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('completed');
    expect(res.body.tourId).toBe('t1');
  });
});

describe('Museum API — auth protection', () => {
  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/v1/museum/artifacts');
    expect(res.status).toBe(401);
  });
});
