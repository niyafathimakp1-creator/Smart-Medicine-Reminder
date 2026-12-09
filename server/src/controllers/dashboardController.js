import { asyncHandler } from '../utils/asyncHandler.js';
import { syncUserSchedule } from '../services/scheduleService.js';
import { getDashboardStats } from '../services/statsService.js';

export const dashboard = asyncHandler(async (req, res) => {
  await syncUserSchedule(req.user);
  const stats = await getDashboardStats(req.user);
  res.json(stats);
});
