// Workspaces page — replaced Clerk OrganizationList with FitLife team view
import PageContainer from '@/components/layout/page-container';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { requireDevEnv } from '@/lib/demo-gate';

export default function WorkspacesPage() {
  requireDevEnv();
  return (
    <PageContainer>
      <h1 className='mb-4 text-2xl font-bold'>My Account</h1>
      <Card>
        <CardHeader>
          <CardTitle>Profile Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <p className='text-muted-foreground text-sm'>
            Update your profile settings and account information.
          </p>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
