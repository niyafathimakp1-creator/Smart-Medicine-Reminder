import { describe, it } from 'node:test';
import { expect } from './expect.js';
import { Dose } from '../src/models/Dose.js';
import { isoDate, medicinePayload, registerUser } from './helpers.js';

describe('medicine management', () => {
  it('creates a medicine and generates today’s dose rows', async () => {
    const { agent } = await registerUser();

    const created = await agent.post('/api/medicines').send(medicinePayload());
    expect(created.status).toBe(201);
    expect(created.body.medicine).toMatchObject({
      name: 'Metformin',
      dosage: '500 mg',
      type: 'tablet',
      reminders: [
        { label: 'morning', time: '20:00' },
        { label: 'night', time: '21:00' },
      ],
    });

    const doses = await Dose.find({ medicine: created.body.medicine._id }).sort({ scheduledFor: 1 });
    expect(doses.length).toBeGreaterThanOrEqual(2);
    expect(doses.some((dose) => dose.localDate === isoDate(0))).toBe(true);
    expect(new Set(doses.map((dose) => dose.localTime))).toEqual(new Set(['20:00', '21:00']));

    const today = await agent.get('/api/reminders/today');
    expect(today.status).toBe(200);
    expect(today.body.summary.total).toBe(2);
  });

  it('lists medicines with today’s progress and filters', async () => {
    const { agent } = await registerUser();
    await agent.post('/api/medicines').send(medicinePayload({ name: 'Metformin' }));
    await agent.post('/api/medicines').send(
      medicinePayload({ name: 'Amoxicillin', type: 'syrup', startDate: isoDate(-10), endDate: isoDate(-5) }),
    );

    const list = await agent.get('/api/medicines');
    expect(list.status).toBe(200);
    expect(list.body.medicines).toHaveLength(2);
    expect(list.body.pagination.total).toBe(2);

    const search = await agent.get('/api/medicines?search=amox');
    expect(search.body.medicines).toHaveLength(1);
    expect(search.body.medicines[0].name).toBe('Amoxicillin');

    const active = await agent.get('/api/medicines?status=active');
    expect(active.body.medicines).toHaveLength(1);
    expect(active.body.medicines[0].name).toBe('Metformin');

    const syrup = await agent.get('/api/medicines?type=syrup');
    expect(syrup.body.medicines).toHaveLength(1);
  });

  it('validates dates, reminder times and duplicates', async () => {
    const { agent } = await registerUser();

    const badDates = await agent
      .post('/api/medicines')
      .send(medicinePayload({ startDate: isoDate(5), endDate: isoDate(1) }));
    expect(badDates.status).toBe(422);
    expect(badDates.body.fieldErrors.endDate).toMatch(/before the start date/i);

    const noReminders = await agent.post('/api/medicines').send(medicinePayload({ reminders: [] }));
    expect(noReminders.status).toBe(422);
    expect(noReminders.body.fieldErrors.reminders).toBeTruthy();

    const duplicates = await agent.post('/api/medicines').send(
      medicinePayload({
        reminders: [
          { label: 'morning', time: '08:00' },
          { label: 'night', time: '08:00' },
        ],
      }),
    );
    expect(duplicates.status).toBe(422);
    expect(Object.keys(duplicates.body.fieldErrors).some((key) => key.startsWith('reminders'))).toBe(true);

    const badTime = await agent
      .post('/api/medicines')
      .send(medicinePayload({ reminders: [{ label: 'morning', time: '25:99' }] }));
    expect(badTime.status).toBe(422);
  });

  it('updates a medicine and rebuilds future doses', async () => {
    const { agent } = await registerUser();
    const created = await agent.post('/api/medicines').send(medicinePayload());
    const id = created.body.medicine._id;

    const updated = await agent.put(`/api/medicines/${id}`).send(
      medicinePayload({
        name: 'Metformin XR',
        reminders: [{ label: 'custom', customLabel: 'After gym', time: '18:30' }],
      }),
    );
    expect(updated.status).toBe(200);
    expect(updated.body.medicine.name).toBe('Metformin XR');
    expect(updated.body.medicine.reminders).toHaveLength(1);

    const today = await agent.get('/api/reminders/today');
    expect(today.body.summary.total).toBe(1);
    expect(today.body.doses[0].localTime).toBe('18:30');
    expect(today.body.doses[0].label).toBe('After gym');
  });

  it('deletes a medicine and its dose history', async () => {
    const { agent } = await registerUser();
    const created = await agent.post('/api/medicines').send(medicinePayload());
    const id = created.body.medicine._id;

    const deleted = await agent.delete(`/api/medicines/${id}`);
    expect(deleted.status).toBe(200);

    const list = await agent.get('/api/medicines');
    expect(list.body.medicines).toHaveLength(0);

    const remaining = await Dose.countDocuments({ medicine: id });
    expect(remaining).toBe(0);
  });

  it('keeps each account isolated', async () => {
    const owner = await registerUser();
    const stranger = await registerUser();

    const created = await owner.agent.post('/api/medicines').send(medicinePayload());
    const id = created.body.medicine._id;

    const strangerList = await stranger.agent.get('/api/medicines');
    expect(strangerList.body.medicines).toHaveLength(0);

    const strangerGet = await stranger.agent.get(`/api/medicines/${id}`);
    expect(strangerGet.status).toBe(404);

    const strangerUpdate = await stranger.agent.put(`/api/medicines/${id}`).send(medicinePayload({ name: 'Hacked' }));
    expect(strangerUpdate.status).toBe(404);

    const strangerDelete = await stranger.agent.delete(`/api/medicines/${id}`);
    expect(strangerDelete.status).toBe(404);
  });
});
