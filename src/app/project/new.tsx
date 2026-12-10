import { router } from 'expo-router';

import { ProjectForm } from '@/components/ProjectForm';
import { projectsRepo } from '@/db/projectsRepo';

export default function NewProjectScreen() {
  return (
    <ProjectForm
      submitLabel="Utwórz projekt"
      onSubmit={(v) => {
        const id = projectsRepo.create(v);
        router.dismiss();
        router.push(`/project/${id}`);
      }}
    />
  );
}
