import { Suspense } from 'react';
import TasksPage from '@/component/pages/tasks/TasksPage';
import Skeleton from '@/ui/Skeleton';

export const metadata = { title: 'Tasks · InterioSync' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <TasksPage />
    </Suspense>
  );
}
