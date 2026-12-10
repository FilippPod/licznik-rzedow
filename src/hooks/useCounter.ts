import { counterRepo } from '@/db/counterRepo';
import type { Project } from '@/db/types';
import { repeatInfo } from '@/domain/repeats';
import { haptics } from '@/lib/haptics';

/** Akcje licznika z wibracjami – wspólne dla ekranu licznika i pływającego licznika. */
export function counterActions(project: Pick<Project, 'id' | 'goal_row' | 'repeat_length'>) {
  return {
    increment() {
      const next = counterRepo.change(project.id, 1);
      if (next === null) return;
      const rep = repeatInfo(next, project.repeat_length);
      const finishedRepeat = rep && rep.rowInRepeat === project.repeat_length;
      if (next === project.goal_row || finishedRepeat) haptics.success();
      else haptics.increment();
    },
    decrement() {
      if (counterRepo.change(project.id, -1) !== null) haptics.decrement();
    },
    undo() {
      if (counterRepo.undo(project.id) !== null) haptics.decrement();
    },
  };
}
