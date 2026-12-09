import { describe, it } from 'node:test';
import { expect } from './expect.js';
import request from 'supertest';
import { app, registerUser } from './helpers.js';

describe('push notification registration', () => {
  it('exposes the VAPID public key without authentication', async () => {
    const response = await request(app).get('/api/push/public-key');
    expect(response.status).toBe(200);
    expect(response.body.enabled).toBe(true);
    expect(typeof response.body.publicKey).toBe('string');
    expect(response.body.publicKey.length).toBeGreaterThan(20);
  });

  it('stores a subscription for the signed-in user and can remove it', async () => {
    const { agent } = await registerUser();

    const subscribe = await agent.post('/api/push/subscribe').send({
      endpoint: 'https://example.com/push/abc123',
      keys: { p256dh: 'test-p256dh-key', auth: 'test-auth-key' },
    });
    expect(subscribe.status).toBe(201);

    const unsubscribe = await agent.delete('/api/push/subscribe').send({ endpoint: 'https://example.com/push/abc123' });
    expect(unsubscribe.status).toBe(200);
    expect(unsubscribe.body.removed).toBe(true);
  });

  it('validates subscription payloads', async () => {
    const { agent } = await registerUser();
    const response = await agent.post('/api/push/subscribe').send({ endpoint: 'not-a-url', keys: {} });
    expect(response.status).toBe(422);
    expect(response.body.fieldErrors.endpoint).toBeTruthy();
  });

  it('rejects subscriptions when signed out', async () => {
    const response = await request(app).post('/api/push/subscribe').send({
      endpoint: 'https://example.com/push/nope',
      keys: { p256dh: 'x', auth: 'y' },
    });
    expect(response.status).toBe(401);
  });
});
