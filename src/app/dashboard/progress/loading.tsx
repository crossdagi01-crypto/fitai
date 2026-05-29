import PageContainer from '@/components/layout/page-container';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function ProgressLoading() {
  return (
    <PageContainer>
      <div className='space-y-6 max-w-7xl mx-auto'>
        {/* Header */}
        <div className='flex items-center justify-between'>
          <div className='space-y-2'>
            <Skeleton className='h-8 w-48' />
            <Skeleton className='h-4 w-64' />
          </div>
          <Skeleton className='h-9 w-28 rounded-lg' />
        </div>

        {/* Stats grid */}
        <div className='grid gap-4 sm:grid-cols-3'>
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardContent className='p-4 space-y-3'>
                <div className='flex items-center justify-between'>
                  <Skeleton className='h-4 w-24' />
                  <Skeleton className='h-8 w-8 rounded-full' />
                </div>
                <Skeleton className='h-8 w-16' />
                <Skeleton className='h-3 w-32' />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Chart tabs */}
        <div className='space-y-4'>
          <div className='flex gap-2 border-b pb-2'>
            <Skeleton className='h-8 w-24 rounded' />
            <Skeleton className='h-8 w-24 rounded' />
            <Skeleton className='h-8 w-24 rounded' />
          </div>
          <Card>
            <CardHeader>
              <Skeleton className='h-5 w-32' />
              <Skeleton className='h-4 w-48' />
            </CardHeader>
            <CardContent>
              <Skeleton className='h-[350px] w-full rounded-xl' />
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
