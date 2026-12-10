import { DEFAULT_RULER_MODE, moveRuler } from '@/domain/ruler';
import { nextSessionAction } from '@/domain/session';
import { notifyDataChanged } from '@/store/data';

import { getDb, uuid } from './client';
import type { Project, RowEvent, Session } from './types';

/** Nowa pozycja linijki po zmianie rzędu – o jeden rząd w kierunku ustawionym w projekcie. */
function movedRuler(p: Project, delta: number): number | null {
  return moveRuler(p.ruler_y, p.ruler_step, p.ruler_mode ?? DEFAULT_RULER_MODE, delta);
}

export const counterRepo = {
  /**
   * Zmienia rząd o +1 / −1 w jednej transakcji: projekt, wpis w `row_events`,
   * sesja. Zwraca nowy numer rzędu albo null, gdy nic się nie zmieniło (−1 na zerze).
   */
  change(projectId: string, delta: 1 | -1, now = Date.now()): number | null {
    const db = getDb();
    let result: number | null = null;
    db.withTransactionSync(() => {
      const p = db.getFirstSync<Project>('SELECT * FROM projects WHERE id = ?', projectId);
      if (!p) return;
      const next = p.current_row + delta;
      if (next < 0) return;

      db.runSync(
        'UPDATE projects SET current_row = ?, ruler_y = ?, updated_at = ? WHERE id = ?',
        next,
        movedRuler(p, delta),
        now,
        projectId,
      );
      db.runSync(
        'INSERT INTO row_events (project_id, delta, row_after, at) VALUES (?, ?, ?, ?)',
        projectId,
        delta,
        next,
        now,
      );

      const last = db.getFirstSync<Session>(
        'SELECT * FROM sessions WHERE project_id = ? ORDER BY started_at DESC LIMIT 1',
        projectId,
      );
      const action = nextSessionAction(
        last ? { id: last.id, started_at: last.started_at, ended_at: last.ended_at ?? last.started_at } : null,
        now,
      );
      if (action.type === 'extend') {
        db.runSync(
          'UPDATE sessions SET ended_at = ?, rows_added = rows_added + ? WHERE id = ?',
          now,
          delta,
          action.id,
        );
      } else {
        db.runSync(
          'INSERT INTO sessions (id, project_id, started_at, ended_at, rows_added) VALUES (?, ?, ?, ?, ?)',
          uuid(),
          projectId,
          now,
          now,
          delta,
        );
      }
      result = next;
    });
    if (result !== null) notifyDataChanged();
    return result;
  },

  /** Cofa ostatnią akcję (+1 albo −1). Zwraca rząd po cofnięciu lub null. */
  undo(projectId: string): number | null {
    const db = getDb();
    let result: number | null = null;
    db.withTransactionSync(() => {
      const ev = db.getFirstSync<RowEvent>(
        'SELECT * FROM row_events WHERE project_id = ? ORDER BY id DESC LIMIT 1',
        projectId,
      );
      const p = db.getFirstSync<Project>('SELECT * FROM projects WHERE id = ?', projectId);
      if (!ev || !p) return;
      const prev = Math.max(0, p.current_row - ev.delta);
      db.runSync(
        'UPDATE projects SET current_row = ?, ruler_y = ?, updated_at = ? WHERE id = ?',
        prev,
        movedRuler(p, -ev.delta),
        Date.now(),
        projectId,
      );
      db.runSync('DELETE FROM row_events WHERE id = ?', ev.id);
      db.runSync(
        `UPDATE sessions SET rows_added = rows_added - ?
         WHERE id = (SELECT id FROM sessions WHERE project_id = ? AND started_at <= ?
                     ORDER BY started_at DESC LIMIT 1)`,
        ev.delta,
        projectId,
        ev.at,
      );
      result = prev;
    });
    if (result !== null) notifyDataChanged();
    return result;
  },

  canUndo(projectId: string): boolean {
    return (
      getDb().getFirstSync<{ n: number }>(
        'SELECT COUNT(*) AS n FROM row_events WHERE project_id = ?',
        projectId,
      )?.n !== 0
    );
  },
};
