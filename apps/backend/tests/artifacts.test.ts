import request from 'supertest';
import app from '../src/app';
import { resetAuthStateForTests } from '../src/auth/service';

let visitorToken: string;

beforeAll(async () => {
  resetAuthStateForTests();
  const login = await request(app)
    .post('/api/v1/auth/login')
    .set('content-type', 'application/json')
    .send(JSON.stringify({ username: 'visitor', password: 'visitor-pass' }));
  visitorToken = login.body.session.accessToken as string;
  expect(visitorToken).toBeTruthy();
});

describe('Artifacts API - QR and audio', () => {
  it('resolves QR code to multilingual artifact manifest', async () => {
    const res = await request(app)
      .get('/api/v1/artifacts/qr/BTQN-A001')
      .set('authorization', `Bearer ${visitorToken}`)
      .set('X-Tenant-Id', 'btqn');

    expect(res.status).toBe(200);
    expect(res.body.artifactId).toBe('a1');
    expect(res.body.translations.vi.title).toBeTruthy();
    expect(res.body.translations.en.title).toBeTruthy();
    expect(res.body.mediaManifest.audio.ja).toContain('/audio_ja.mp3');
    expect(res.body.dublinCore).toBeTruthy();
    expect(res.body.lido).toBeTruthy();
    expect(res.body.cidocCrm).toBeTruthy();
  });

  it('returns presigned VNPT OBS url for requested audio language with cache headers', async () => {
    const res = await request(app)
      .get('/api/v1/artifacts/a1/audio?lang=vi')
      .set('authorization', `Bearer ${visitorToken}`)
      .set('X-Tenant-Id', 'btqn');

    expect(res.status).toBe(200);
    expect(res.body.provider).toBe('vnpt-obs');
    expect(res.body.url).toContain('obs.vnptcloud.vnpt.vn');
    expect(res.body.url).toContain('signature=');
    expect(res.headers['cache-control']).toContain('max-age=600');
    expect(res.headers['vary']).toContain('X-Tenant-Id');
  });

  it('rejects unsupported audio language', async () => {
    const res = await request(app)
      .get('/api/v1/artifacts/a1/audio?lang=fr')
      .set('authorization', `Bearer ${visitorToken}`);

    expect(res.status).toBe(400);
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/v1/artifacts/qr/BTQN-A001');
    expect(res.status).toBe(401);
  });
});
