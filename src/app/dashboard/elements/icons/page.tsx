import IconsViewPage from '@/features/elements/components/icons-view-page';
import { requireDevEnv } from '@/lib/demo-gate';

export const metadata = {
  title: 'Dashboard : Icons'
};

export default function page() {
  requireDevEnv();
  return <IconsViewPage />;
}
