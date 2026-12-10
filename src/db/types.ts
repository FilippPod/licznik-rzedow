import type { RulerMode } from '@/domain/ruler';

export type ProjectStatus = 'active' | 'paused' | 'finished';
export type PatternType = 'pdf' | 'image';

export type Project = {
  id: string;
  name: string;
  status: ProjectStatus;
  current_row: number;
  goal_row: number | null;
  repeat_length: number | null;
  /** Ścieżka względna w katalogu dokumentów apki, np. `media/abc.jpg`. */
  cover_uri: string | null;
  pattern_uri: string | null;
  pattern_type: PatternType | null;
  /** Górna krawędź linijki jako ułamek wysokości dokumentu wzoru; null = linijka ukryta. */
  ruler_y: number | null;
  /** Wysokość jednego rzędu (= wysokość linijki) jako ułamek dokumentu; 0 = jeszcze nieustawiona. */
  ruler_step: number;
  /** Kierunek ruchu linijki przy +1. */
  ruler_mode: RulerMode;
  notes: string;
  created_at: number;
  updated_at: number;
};

export type Session = {
  id: string;
  project_id: string;
  started_at: number;
  ended_at: number;
  rows_added: number;
};

export type RowEvent = {
  id: number;
  project_id: string;
  delta: number;
  row_after: number;
  at: number;
};
