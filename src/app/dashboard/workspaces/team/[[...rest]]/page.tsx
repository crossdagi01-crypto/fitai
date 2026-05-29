// Team page — removed Clerk OrganizationProfile
import PageContainer from '@/components/layout/page-container';
import { redirect } from 'next/navigation';

export default function TeamPage() {
  redirect('/dashboard/overview');
}
