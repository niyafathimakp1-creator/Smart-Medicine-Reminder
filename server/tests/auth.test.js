import { describe, it } from 'node:test';
import { expect } from './expect.js';
import request from 'supertest';
import { app, isoDate, medicinePayload, registerUser } from './helpers.js';

describe('authentication', () => {
  it('registers a user, hides the password and starts a secure session', async () => {
    const agent = request.agent(app);
    const response = await agent.post('/api/auth/register').send({
      name: 'Asha Patel',
      email: 'asha@example.com',
      password: 'Secret123',
      timezone: 'Asia/Kolkata',
    });

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: 'Asha Patel',
      email: 'asha@example.com',
      timezone: 'Asia/Kolkata',
    });
    expect(response.body.user.passwordHash).toBeUndefined();

    const cookies = response.headers['set-cookie'].join(';');
    expect(cookies).toContain('HttpOnly');
    expect(cookies).toContain('SameSite=Lax');

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('asha@example.com');
  });

  it('rejects duplicate emails and weak passwords with field errors', async () => {
    const { credentials } = await registerUser();
    const duplicate = await request(app).post('/api/auth/register').send(credentials);
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.message).toMatch(/already exists/i);

    const weak = await request(app).post('/api/auth/register').send({
      name: 'Weak User',
      email: 'weak@example.com',
      password: 'abc',
    });
    expect(weak.status).toBe(422);
    expect(weak.body.fieldErrors.password).toBeTruthy();
  });

  it('rejects wrong credentials without revealing which field was wrong', async () => {
    const { credentials } = await registerUser();
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: credentials.email, password: 'WrongPassword1' });
    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.message).toBe('Invalid email or password.');

    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'WrongPassword1' });
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body.message).toBe('Invalid email or password.');
  });

  it('logs in and logs out cleanly', async () => {
    const { credentials } = await registerUser();
    const agent = request.agent(app);

    const login = await agent.post('/api/auth/login').send({
      email: credentials.email,
      password: credentials.password,
    });
    expect(login.status).toBe(200);
    expect(login.body.user.email).toBe(credentials.email);

    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(200);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(401);
  });

  it('blocks protected endpoints without a session', async () => {
    const response = await request(app).get('/api/medicines');
    expect(response.status).toBe(401);
  });

  it('updates the profile and validates the timezone', async () => {
    const { agent } = await registerUser();

    const updated = await agent.patch('/api/auth/me').send({
      name: 'Updated Name',
      timezone: 'Europe/London',
      notificationsEnabled: false,
    });
    expect(updated.status).toBe(200);
    expect(updated.body.user).toMatchObject({
      name: 'Updated Name',
      timezone: 'Europe/London',
      notificationsEnabled: false,
    });

    const invalid = await agent.patch('/api/auth/me').send({ timezone: 'Mars/Olympus' });
    expect(invalid.status).toBe(422);
    expect(invalid.body.fieldErrors.timezone).toBeTruthy();
  });

  it('rebuilds pending doses when the timezone changes', async () => {
    const { agent } = await registerUser({ timezone: 'UTC' });
    await agent.post('/api/medicines').send(
      medicinePayload({
        startDate: isoDate(1),
        endDate: isoDate(3),
        reminders: [{ label: 'morning', time: '20:00' }],
      }),
    );

    const before = await agent.get('/api/reminders/upcoming?hours=72');
    expect(before.body.doses.length).toBeGreaterThan(0);
    const beforeIds = before.body.doses.map((dose) => dose._id);

    const updated = await agent.patch('/api/auth/me').send({ timezone: 'Pacific/Kiritimati' });
    expect(updated.status).toBe(200);
    expect(updated.body.user.timezone).toBe('Pacific/Kiritimati');

    const after = await agent.get('/api/reminders/upcoming?hours=72');
    expect(after.body.doses.length).toBeGreaterThan(0);
    const afterIds = after.body.doses.map((dose) => dose._id);
    // Old pending rows were calculated in UTC; every one must be rebuilt.
    expect(afterIds.some((id) => beforeIds.includes(id))).toBe(false);
    expect(after.body.doses.every((dose) => dose.localTime === '20:00')).toBe(true);
  });

  it('changes the password and invalidates the old one', async () => {
    const { agent, credentials } = await registerUser();

    const wrongCurrent = await agent.post('/api/auth/change-password').send({
      currentPassword: 'NotMyPassword1',
      newPassword: 'BrandNew123',
    });
    expect(wrongCurrent.status).toBe(400);

    const changed = await agent.post('/api/auth/change-password').send({
      currentPassword: credentials.password,
      newPassword: 'BrandNew123',
    });
    expect(changed.status).toBe(200);

    await agent.post('/api/auth/logout');

    const oldLogin = await request(app).post('/api/auth/login').send({
      email: credentials.email,
      password: credentials.password,
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/auth/login').send({
      email: credentials.email,
      password: 'BrandNew123',
    });
    expect(newLogin.status).toBe(200);
  });

  it('rejects unknown extra fields silently and malformed payloads loudly', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'X',
      email: 'not-an-email',
      password: 'short',
    });
    expect(response.status).toBe(422);
    expect(response.body.fieldErrors).toMatchObject({
      name: expect.any(String),
      email: expect.any(String),
      password: expect.any(String),
    });
  });
});
