import PageContainer from '@/components/layout/page-container';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function SkeletonCard({ rows = 3, className = '' }: { rows?: number; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader className='pb-3'>
        <Skeleton className='h-4 w-32' />
      </CardHeader>
      <CardContent className='space-y-3'>
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className='h-10 w-full' />
        ))}
      </CardContent>
    </Card>
  );
}

export default function DashboardLoading() {
  return (
    <PageContainer>
      <div className='space-y-6'>
        {/* Header */}
        <div className='space-y-2'>
          <Skeleton className='h-8 w-56' />
          <Skeleton className='h-4 w-40' />
        </div>
        {/* Stat cards */}
        <div className='grid grid-cols-2 gap-4 sm:grid-cols-4'>
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className='p-4 space-y-2'>
                <Skeleton className='h-6 w-6 rounded' />
                <Skeleton className='h-7 w-20' />
                <Skeleton className='h-3 w-24' />
              </CardContent>
            </Card>
          ))}
        </div>
        {/* Main grid */}
        <div className='grid gap-6 lg:grid-cols-3'>
          <div className='space-y-6 lg:col-span-2'>
            <SkeletonCard rows={2} />
            <SkeletonCard rows={4} />
            <SkeletonCard rows={3} />
          </div>
          <div className='space-y-6'>
            <SkeletonCard rows={4} />
            <SkeletonCard rows={6} />
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
