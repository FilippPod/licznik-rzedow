import { rowsInRange, streakDays, totalSessionTime, weekRange } from '@/domain/stats';

import { getDb } from './client';

export type WeekStats = {
  timeMs: number;
  rows: number;
  streak: number;
};

export const statsRepo = {
  week(now = Date.now()): WeekStats {
    const db = getDb();
    const [from, to] = weekRange(now);
    const sessions = db.getAllSync<{ started_at: number; ended_at: number }>(
      'SELECT started_at, COALESCE(ended_at, started_at) AS ended_at FROM sessions WHERE COALESCE(ended_at, started_at) >= ? AND started_at < ?',
      from,
      to,
    );
    const events = db.getAllSync<{ delta: number; at: number }>(
      'SELECT delta, at FROM row_events WHERE at >= ? AND at < ?',
      from,
      to,
    );
    // Do serii wystarczą dni z dodatnim przyrostem – bierzemy max. ostatni rok.
    const activity = db.getAllSync<{ at: number }>(
      'SELECT at FROM row_events WHERE delta > 0 AND at >= ?',
      now - 400 * 24 * 3600 * 1000,
    );
    return {
      timeMs: totalSessionTime(sessions, from, to),
      rows: rowsInRange(events, from, to),
      streak: streakDays(
        activity.map((a) => a.at),
        now,
      ),
    };
  },

  /** Łączny czas dziergania projektu. */
  projectTime(projectId: string): number {
    const row = getDb().getFirstSync<{ total: number | null }>(
      'SELECT SUM(COALESCE(ended_at, started_at) - started_at) AS total FROM sessions WHERE project_id = ?',
      projectId,
    );
    return row?.total ?? 0;
  },
};
