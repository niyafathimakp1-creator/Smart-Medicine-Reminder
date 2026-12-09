import { describe, it } from 'node:test';
import { expect } from './expect.js';
import { Dose } from '../src/models/Dose.js';
import { markOverdueDosesMissed } from '../src/services/scheduleService.js';
import { medicinePayload, registerUser } from './helpers.js';

async function setupDose(agent) {
  await agent.post('/api/medicines').send(
    medicinePayload({ reminders: [{ label: 'morning', time: '20:00' }] }),
  );
  const today = await agent.get('/api/reminders/today');
  return today.body.doses[0];
}

describe('dose tracking and reminders', () => {
  it('returns today’s schedule with a summary', async () => {
    const { agent } = await registerUser();
    await setupDose(agent);

    const response = await agent.get('/api/reminders/today');
    expect(response.status).toBe(200);
    expect(response.body.summary).toEqual({ total: 1, taken: 0, missed: 0, pending: 1 });
    expect(response.body.doses[0]).toMatchObject({ status: 'pending', localTime: '20:00' });
    expect(response.body.doses[0].medicine.name).toBe('Metformin');
  });

  it('marks a dose taken, missed and resets it', async () => {
    const { agent } = await registerUser();
    const dose = await setupDose(agent);

    const taken = await agent.patch(`/api/doses/${dose._id}/status`).send({ status: 'taken' });
    expect(taken.status).toBe(200);
    expect(taken.body.dose.status).toBe('taken');
    expect(taken.body.dose.takenAt).toBeTruthy();

    let today = await agent.get('/api/reminders/today');
    expect(today.body.summary).toMatchObject({ taken: 1, pending: 0 });

    const missed = await agent.patch(`/api/doses/${dose._id}/status`).send({ status: 'missed' });
    expect(missed.body.dose.status).toBe('missed');
    expect(missed.body.dose.missedAt).toBeTruthy();

    const reset = await agent.patch(`/api/doses/${dose._id}/status`).send({ status: 'pending' });
    expect(reset.body.dose.status).toBe('pending');
    expect(reset.body.dose.takenAt).toBeNull();
    expect(reset.body.dose.missedAt).toBeNull();

    const invalid = await agent.patch(`/api/doses/${dose._id}/status`).send({ status: 'skipped' });
    expect(invalid.status).toBe(422);
  });

  it('auto-marks overdue pending doses as missed', async () => {
    const { agent, user } = await registerUser();
    const dose = await setupDose(agent);

    await Dose.updateOne(
      { _id: dose._id },
      { $set: { scheduledFor: new Date(Date.now() - 3 * 60 * 60 * 1000) } },
    );

    const missedCount = await markOverdueDosesMissed({ userId: user._id });
    expect(missedCount).toBe(1);

    const history = await agent.get('/api/doses/history?status=missed');
    expect(history.body.items).toHaveLength(1);
    expect(history.body.items[0].autoMissed).toBe(true);
  });

  it('lists history with status counts that ignore the selected status tab', async () => {
    const { agent } = await registerUser();
    const dose = await setupDose(agent);

    await agent.patch(`/api/doses/${dose._id}/status`).send({ status: 'taken' });

    const filtered = await agent.get('/api/doses/history?status=taken');
    expect(filtered.status).toBe(200);
    expect(filtered.body.items).toHaveLength(1);
    expect(filtered.body.summary).toMatchObject({ total: 1, taken: 1, missed: 0, pending: 0 });

    const all = await agent.get('/api/doses/history');
    expect(all.body.items).toHaveLength(1);
    expect(all.body.pagination).toMatchObject({ page: 1, total: 1 });

    const search = await agent.get('/api/doses/history?search=metfor');
    expect(search.body.items).toHaveLength(1);

    const noMatch = await agent.get('/api/doses/history?search=aspirin');
    expect(noMatch.body.items).toHaveLength(0);
  });

  it('returns doses that are due right now for notifications', async () => {
    const { agent } = await registerUser();
    const dose = await setupDose(agent);

    await Dose.updateOne({ _id: dose._id }, { $set: { scheduledFor: new Date() } });

    const due = await agent.get('/api/reminders/due?lookbackMinutes=10&aheadMinutes=2');
    expect(due.status).toBe(200);
    expect(due.body.doses.some((item) => item._id === dose._id)).toBe(true);

    const upcoming = await agent.get('/api/reminders/upcoming?hours=24');
    expect(upcoming.status).toBe(200);
    expect(Array.isArray(upcoming.body.doses)).toBe(true);
  });

  it('does not let another user change or delete a dose', async () => {
    const owner = await registerUser();
    const stranger = await registerUser();
    const dose = await setupDose(owner.agent);

    const patch = await stranger.agent.patch(`/api/doses/${dose._id}/status`).send({ status: 'taken' });
    expect(patch.status).toBe(404);

    const remove = await stranger.agent.delete(`/api/doses/${dose._id}`);
    expect(remove.status).toBe(404);

    const history = await stranger.agent.get('/api/doses/history');
    expect(history.body.items).toHaveLength(0);
  });
});
