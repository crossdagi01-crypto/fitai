import PageContainer from '@/components/layout/page-container';
import { requireDevEnv } from '@/lib/demo-gate';
import DemoForm from '@/components/forms/demo-form';

export const metadata = {
  title: 'Dashboard: Basic Form'
};

export default function Page() {
  requireDevEnv();
  return (
    <PageContainer
      pageTitle='Basic Form'
      pageDescription='A comprehensive form demo with all field types.'
    >
      <DemoForm />
    </PageContainer>
  );
}
