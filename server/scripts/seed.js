/**
 * Seed a demo account with a realistic medicine cabinet and dose history.
 * Usage: npm run seed --workspace server
 */
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Medicine } from '../src/models/Medicine.js';
import { Dose } from '../src/models/Dose.js';
import { buildDoseDocs, syncUserSchedule } from '../src/services/scheduleService.js';
import { addDays, todayInTimeZone } from '../src/utils/date.js';

const DEMO_EMAIL = 'demo@smartmedicine.app';
const DEMO_PASSWORD = 'Demo1234';

async function seed() {
  await connectDatabase();
  console.log('Connected to MongoDB.');

  await User.deleteOne({ email: DEMO_EMAIL });
  const user = await User.create({
    name: 'Demo User',
    email: DEMO_EMAIL,
    passwordHash: await User.hashPassword(DEMO_PASSWORD),
    timezone: 'UTC',
  });

  await Medicine.deleteMany({ user: user._id });
  await Dose.deleteMany({ user: user._id });

  const today = todayInTimeZone(user.timezone);

  const medicines = await Medicine.create([
    {
      user: user._id,
      name: 'Metformin',
      dosage: '500 mg',
      type: 'tablet',
      startDate: addDays(today, -10),
      endDate: addDays(today, 30),
      expiryDate: addDays(today, 20),
      notes: 'Take with food.',
      reminders: [
        { label: 'morning', time: '08:00' },
        { label: 'night', time: '20:00' },
      ],
    },
    {
      user: user._id,
      name: 'Vitamin D3',
      dosage: '1000 IU',
      type: 'capsule',
      startDate: addDays(today, -20),
      endDate: addDays(today, 60),
      expiryDate: addDays(today, 5),
      notes: '',
      reminders: [{ label: 'afternoon', time: '13:30' }],
    },
    {
      user: user._id,
      name: 'Amoxicillin',
      dosage: '250 mg / 5 ml',
      type: 'syrup',
      startDate: addDays(today, -14),
      endDate: addDays(today, -4),
      expiryDate: addDays(today, 200),
      notes: 'Completed course.',
      reminders: [
        { label: 'morning', time: '09:00' },
        { label: 'afternoon', time: '15:00' },
        { label: 'night', time: '21:00' },
      ],
    },
  ]);

  await syncUserSchedule(user);

  // Back-fill the last week so the dashboard and history look lived-in.
  // buildDoseDocs is used directly because normal generation deliberately
  // avoids inventing doses from before a medicine was created.
  const historyStart = addDays(today, -6);
  const historyDocs = medicines.flatMap((medicine) => buildDoseDocs(medicine, user, historyStart, today));
  if (historyDocs.length > 0) {
    await Dose.bulkWrite(
      historyDocs.map((dose) => ({
        updateOne: {
          filter: { medicine: dose.medicine, scheduledFor: dose.scheduledFor },
          update: { $setOnInsert: dose },
          upsert: true,
        },
      })),
      { ordered: false },
    );
  }

  // Most past doses were taken; one in nine was missed.
  const past = await Dose.find({ user: user._id, scheduledFor: { $lt: new Date() } }).sort({
    scheduledFor: 1,
  });
  for (let index = 0; index < past.length; index += 1) {
    const dose = past[index];
    if (index % 9 === 8) {
      dose.status = 'missed';
      dose.missedAt = dose.scheduledFor;
      dose.takenAt = null;
    } else {
      dose.status = 'taken';
      dose.takenAt = dose.scheduledFor;
      dose.missedAt = null;
    }
    dose.autoMissed = false;
    await dose.save();
  }

  console.log(`\n✅ Demo data ready (${medicines.length} medicines).`);
  console.log(`   Email:    ${DEMO_EMAIL}`);
  console.log(`   Password: ${DEMO_PASSWORD}\n`);

  await disconnectDatabase();
}

seed().catch(async (error) => {
  console.error('Seed failed:', error);
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});
