import { router, useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';

import { EmptyState } from '@/components/cards';
import { ProjectForm } from '@/components/ProjectForm';
import { Button } from '@/components/ui';
import { projectsRepo } from '@/db/projectsRepo';

export default function EditProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Formularz czyta projekt raz – edycja nie powinna „skakać” przy zmianach w tle.
  const project = projectsRepo.get(id);

  if (!project) {
    return <EmptyState icon="alert-circle-outline" title="Nie ma takiego projektu" body="Mógł zostać usunięty." />;
  }

  const remove = () =>
    Alert.alert(
      'Usunąć projekt?',
      `„${project.name}” zniknie razem z historią rzędów, zdjęciem i wzorem. Tego nie da się cofnąć.`,
      [
        { text: 'Anuluj', style: 'cancel' },
        {
          text: 'Usuń',
          style: 'destructive',
          onPress: () => {
            projectsRepo.remove(project.id);
            router.dismissAll();
          },
        },
      ],
    );

  return (
    <ProjectForm
      initial={project}
      submitLabel="Zapisz zmiany"
      onSubmit={(v) => {
        const { current_row: _ignored, ...patch } = v;
        projectsRepo.update(project.id, patch);
        router.back();
      }}
      footer={<Button variant="danger" icon="trash-outline" title="Usuń projekt" onPress={remove} />}
    />
  );
}
