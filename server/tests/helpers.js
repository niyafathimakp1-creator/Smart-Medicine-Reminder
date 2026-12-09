import './setup.js';
import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();

let counter = 0;

/**
 * A fixed-offset timezone where the local wall clock is currently early
 * morning. Tests can then schedule fixed reminder times later "today"
 * without depending on when the suite happens to run.
 */
export function earlyTimezone() {
  const utcHour = new Date().getUTCHours();
  for (let offset = -12; offset <= 14; offset += 1) {
    const localHour = (utcHour + offset + 24) % 24;
    if (localHour <= 8) {
      if (offset === 0) return 'Etc/GMT0';
      return `Etc/GMT${offset > 0 ? '-' : '+'}${Math.abs(offset)}`;
    }
  }
  return 'Etc/GMT0';
}

/** Register a fresh user with its own cookie jar and return the agent. */
export async function registerUser(overrides = {}) {
  counter += 1;
  const agent = request.agent(app);
  const payload = {
    name: `Test User ${counter}`,
    email: `user${counter}-${Date.now()}@example.com`,
    password: 'Password123',
    timezone: earlyTimezone(),
    ...overrides,
  };
  const response = await agent.post('/api/auth/register').send(payload);
  if (response.status !== 201) {
    throw new Error(`Registration failed (${response.status}): ${JSON.stringify(response.body)}`);
  }
  return { agent, user: response.body.user, credentials: payload };
}

/** ISO date (YYYY-MM-DD) offset by days from today, in UTC. */
export function isoDate(offsetDays = 0) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

/** A valid medicine payload with a customisable reminder list. */
export function medicinePayload(overrides = {}) {
  return {
    name: 'Metformin',
    dosage: '500 mg',
    type: 'tablet',
    startDate: isoDate(-1),
    endDate: isoDate(10),
    expiryDate: isoDate(20),
    notes: 'Take with food',
    reminders: [
      { label: 'morning', time: '20:00' },
      { label: 'night', time: '21:00' },
    ],
    ...overrides,
  };
}
