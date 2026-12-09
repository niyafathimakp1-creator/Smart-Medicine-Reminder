import { describe, it } from 'node:test';
import { expect } from './expect.js';
import { isoDate, medicinePayload, registerUser } from './helpers.js';

describe('dashboard statistics', () => {
  it('reports counters, schedule, weekly chart and expiring medicines', async () => {
    const { agent } = await registerUser();
    await agent.post('/api/medicines').send(medicinePayload({ expiryDate: isoDate(20) }));

    const response = await agent.get('/api/dashboard/stats');
    expect(response.status).toBe(200);

    const stats = response.body;
    expect(stats.totalMedicines).toBe(1);
    expect(stats.todayReminders).toBe(2);
    expect(stats.completedDoses).toBe(0);
    expect(stats.missedDoses).toBe(0);
    expect(stats.pendingDoses).toBe(2);
    expect(stats.todaySchedule).toHaveLength(2);
    expect(stats.weekly).toHaveLength(7);
    expect(stats.expiringSoon).toHaveLength(1);
    expect(stats.expiringSoon[0].daysLeft).toBe(20);
    expect(stats.adherenceRate).toBeNull();

    const doseId = stats.todaySchedule[0]._id;
    await agent.patch(`/api/doses/${doseId}/status`).send({ status: 'taken' });

    const after = await agent.get('/api/dashboard/stats');
    expect(after.body.completedDoses).toBe(1);
    expect(after.body.pendingDoses).toBe(1);
    expect(after.body.adherenceRate).toBe(100);
  });

  it('separates expired medicines from expiring-soon ones', async () => {
    const { agent } = await registerUser();
    await agent.post('/api/medicines').send(
      medicinePayload({
        name: 'Old Syrup',
        type: 'syrup',
        startDate: isoDate(-30),
        endDate: isoDate(10),
        expiryDate: isoDate(-1),
        reminders: [{ label: 'morning', time: '08:00' }],
      }),
    );

    const response = await agent.get('/api/dashboard/stats');
    expect(response.body.expiringSoon).toHaveLength(0);
    expect(response.body.expired).toHaveLength(1);
    expect(response.body.expired[0].name).toBe('Old Syrup');
    expect(response.body.expired[0].daysAgo).toBe(1);
  });

  it('requires authentication', async () => {
    const response = await agentlessDashboard();
    expect(response.status).toBe(401);
  });
});

async function agentlessDashboard() {
  const request = (await import('supertest')).default;
  const { app } = await import('./helpers.js');
  return request(app).get('/api/dashboard/stats');
}
