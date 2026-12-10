import { openDatabaseAsync, openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import { useSettings } from '@/store/settings';

import { migrate } from './migrations';

const DB_NAME = 'knit-counter.db';
let instance: SQLiteDatabase | null = null;

/**
 * Wywoływane raz przy starcie. Na telefonie baza otwiera się od razu, ale w
 * przeglądarce (podgląd web) SQLite działa w workerze, który trzeba najpierw
 * „rozgrzać” asynchronicznie – dopiero potem działają wywołania synchroniczne.
 */
export async function initDb(): Promise<void> {
  if (instance) return;
  await openDatabaseAsync(DB_NAME);
  getDb();
  useSettings.getState().hydrate();
}

/** Jedno połączenie na całą apkę; przy pierwszym użyciu odpala migracje. */
export function getDb(): SQLiteDatabase {
  if (!instance) {
    const db = openDatabaseSync(DB_NAME);
    db.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    migrate(db);
    instance = db;
  }
  return instance;
}

export function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
