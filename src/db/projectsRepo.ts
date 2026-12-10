import { DEFAULT_RULER_MODE } from '@/domain/ruler';
import { deleteMedia } from '@/lib/files';
import { notifyDataChanged } from '@/store/data';

import { getDb, uuid } from './client';
import type { Project, ProjectStatus } from './types';

export type ProjectInput = {
  name: string;
  current_row?: number;
  goal_row?: number | null;
  repeat_length?: number | null;
  cover_uri?: string | null;
  pattern_uri?: string | null;
  pattern_type?: Project['pattern_type'];
  status?: ProjectStatus;
  notes?: string;
};

export type ProjectPatch = Partial<Omit<Project, 'id' | 'created_at'>>;

const EDITABLE: (keyof ProjectPatch)[] = [
  'name',
  'status',
  'current_row',
  'goal_row',
  'repeat_length',
  'cover_uri',
  'pattern_uri',
  'pattern_type',
  'ruler_y',
  'ruler_step',
  'ruler_mode',
  'notes',
  'updated_at',
];

export const projectsRepo = {
  list(status?: ProjectStatus | 'all'): Project[] {
    const db = getDb();
    if (!status || status === 'all') {
      return db.getAllSync<Project>('SELECT * FROM projects ORDER BY updated_at DESC');
    }
    return db.getAllSync<Project>(
      'SELECT * FROM projects WHERE status = ? ORDER BY updated_at DESC',
      status,
    );
  },

  get(id: string): Project | null {
    return getDb().getFirstSync<Project>('SELECT * FROM projects WHERE id = ?', id);
  },

  /** Ostatnio używany aktywny projekt – do karty „Kontynuuj dzierganie”. */
  lastActive(): Project | null {
    return getDb().getFirstSync<Project>(
      "SELECT * FROM projects WHERE status = 'active' ORDER BY updated_at DESC LIMIT 1",
    );
  },

  count(): number {
    return getDb().getFirstSync<{ n: number }>('SELECT COUNT(*) AS n FROM projects')?.n ?? 0;
  },

  create(input: ProjectInput): string {
    const id = uuid();
    const now = Date.now();
    getDb().runSync(
      `INSERT INTO projects
        (id, name, status, current_row, goal_row, repeat_length, cover_uri, pattern_uri, pattern_type, ruler_mode, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      input.name.trim(),
      input.status ?? 'active',
      Math.max(0, input.current_row ?? 0),
      input.goal_row ?? null,
      input.repeat_length ?? null,
      input.cover_uri ?? null,
      input.pattern_uri ?? null,
      input.pattern_type ?? null,
      DEFAULT_RULER_MODE,
      input.notes ?? '',
      now,
      now,
    );
    notifyDataChanged();
    return id;
  },

  update(id: string, patch: ProjectPatch, { touch = true } = {}) {
    const fields = EDITABLE.filter((k) => k in patch && k !== 'updated_at');
    const values: (string | number | null)[] = fields.map(
      (k) => (patch[k] ?? null) as string | number | null,
    );
    if (touch) {
      fields.push('updated_at');
      values.push(Date.now());
    }
    if (fields.length === 0) return;
    const sets = fields.map((k) => `${k} = ?`).join(', ');
    getDb().runSync(`UPDATE projects SET ${sets} WHERE id = ?`, ...values, id);
    notifyDataChanged();
  },

  setStatus(id: string, status: ProjectStatus) {
    this.update(id, { status });
  },

  remove(id: string) {
    const p = this.get(id);
    getDb().runSync('DELETE FROM projects WHERE id = ?', id);
    if (p) {
      deleteMedia(p.cover_uri);
      deleteMedia(p.pattern_uri);
    }
    notifyDataChanged();
  },
};
