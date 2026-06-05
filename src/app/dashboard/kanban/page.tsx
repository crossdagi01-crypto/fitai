import KanbanViewPage from '@/features/kanban/components/kanban-view-page';
import { requireDevEnv } from '@/lib/demo-gate';

export const metadata = {
  title: 'Dashboard : Kanban view'
};

export default function page() {
  requireDevEnv();
  return <KanbanViewPage />;
}
