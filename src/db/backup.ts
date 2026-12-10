import { File, Paths } from 'expo-file-system';

import { DEFAULT_RULER_MODE } from '@/domain/ruler';
import { dayKey } from '@/domain/stats';
import { readMediaBase64, writeMediaBase64 } from '@/lib/files';
import { notifyDataChanged } from '@/store/data';

import { getDb } from './client';
import type { Project, RowEvent, Session } from './types';

type ExtraCounter = {
  id: string;
  project_id: string;
  label: string;
  value: number;
  reset_every: number | null;
};

export type Backup = {
  app: 'knit-counter';
  format: 1;
  exported_at: number;
  projects: Project[];
  sessions: Session[];
  row_events: RowEvent[];
  extra_counters: ExtraCounter[];
  /** Pliki (zdjęcia, wzory) zakodowane base64, klucz = ścieżka względna. */
  files: Record<string, string>;
};

/** Tworzy plik JSON z całą bazą i plikami; zwraca jego URI do udostępnienia. */
export function exportBackup(): string {
  const db = getDb();
  const projects = db.getAllSync<Project>('SELECT * FROM projects');
  const files: Record<string, string> = {};
  for (const p of projects) {
    for (const rel of [p.cover_uri, p.pattern_uri]) {
      if (!rel || files[rel]) continue;
      const data = readMediaBase64(rel);
      if (data) files[rel] = data;
    }
  }
  const backup: Backup = {
    app: 'knit-counter',
    format: 1,
    exported_at: Date.now(),
    projects,
    sessions: db.getAllSync<Session>('SELECT * FROM sessions'),
    row_events: db.getAllSync<RowEvent>('SELECT * FROM row_events'),
    extra_counters: db.getAllSync<ExtraCounter>('SELECT * FROM extra_counters'),
    files,
  };
  const file = new File(Paths.cache, `licznik-rzedow-${dayKey(Date.now())}.json`);
  if (file.exists) file.delete();
  file.create();
  file.writeSync(JSON.stringify(backup));
  return file.uri;
}

export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('To nie jest poprawny plik JSON.');
  }
  const b = data as Partial<Backup>;
  if (b?.app !== 'knit-counter' || b.format !== 1 || !Array.isArray(b.projects)) {
    throw new Error('Ten plik nie jest kopią z Licznika rzędów.');
  }
  return {
    app: 'knit-counter',
    format: 1,
    exported_at: b.exported_at ?? 0,
    projects: b.projects,
    sessions: b.sessions ?? [],
    row_events: b.row_events ?? [],
    extra_counters: b.extra_counters ?? [],
    files: b.files ?? {},
  };
}

/** Zastępuje WSZYSTKIE dane zawartością kopii. */
export function restoreBackup(b: Backup) {
  const db = getDb();
  for (const [rel, data] of Object.entries(b.files)) {
    if (/^media\/[\w.-]+$/.test(rel)) writeMediaBase64(rel, data);
  }
  db.withTransactionSync(() => {
    db.execSync('DELETE FROM row_events; DELETE FROM sessions; DELETE FROM extra_counters; DELETE FROM projects;');
    for (const p of b.projects) {
      db.runSync(
        `INSERT INTO projects (id, name, status, current_row, goal_row, repeat_length, cover_uri, pattern_uri,
           pattern_type, ruler_y, ruler_step, ruler_mode, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        p.id,
        p.name,
        p.status,
        p.current_row,
        p.goal_row,
        p.repeat_length,
        p.cover_uri,
        p.pattern_uri,
        p.pattern_type,
        p.ruler_y,
        p.ruler_step ?? 0,
        p.ruler_mode ?? DEFAULT_RULER_MODE,
        p.notes ?? '',
        p.created_at,
        p.updated_at,
      );
    }
    for (const s of b.sessions) {
      db.runSync(
        'INSERT INTO sessions (id, project_id, started_at, ended_at, rows_added) VALUES (?, ?, ?, ?, ?)',
        s.id,
        s.project_id,
        s.started_at,
        s.ended_at,
        s.rows_added,
      );
    }
    for (const e of b.row_events) {
      db.runSync(
        'INSERT INTO row_events (id, project_id, delta, row_after, at) VALUES (?, ?, ?, ?, ?)',
        e.id,
        e.project_id,
        e.delta,
        e.row_after,
        e.at,
      );
    }
    for (const c of b.extra_counters) {
      db.runSync(
        'INSERT INTO extra_counters (id, project_id, label, value, reset_every) VALUES (?, ?, ?, ?, ?)',
        c.id,
        c.project_id,
        c.label,
        c.value,
        c.reset_every,
      );
    }
  });
  notifyDataChanged();
}
