import LoadingContainer from '@/components/layout/loading-container';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function ProfileLoading() {
  return (
    <LoadingContainer>
      <div className='space-y-6 max-w-2xl'>
        {/* Header */}
        <div className='space-y-2'>
          <Skeleton className='h-8 w-44' />
          <Skeleton className='h-4 w-60' />
        </div>

        {/* Account summary row */}
        <Card>
          <CardContent className='p-4 flex items-center gap-4'>
            <Skeleton className='h-14 w-14 rounded-full shrink-0' />
            <div className='flex-1 space-y-2'>
              <Skeleton className='h-4 w-28' />
              <Skeleton className='h-3.5 w-44' />
            </div>
            <Skeleton className='h-6 w-16 rounded-full shrink-0' />
          </CardContent>
        </Card>

        {/* Body Metrics skeleton */}
        <Card>
          <CardHeader className='pb-3'>
            <Skeleton className='h-4 w-32' />
          </CardHeader>
          <CardContent className='space-y-4'>
            <div className='space-y-2'>
              <Skeleton className='h-3.5 w-24' />
              <Skeleton className='h-10 w-full rounded-lg' />
            </div>
            <div className='grid grid-cols-3 gap-3'>
              {[...Array(3)].map((_, i) => (
                <div key={i} className='space-y-2'>
                  <Skeleton className='h-3 w-20' />
                  <Skeleton className='h-10 w-full rounded-lg' />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Fitness goal grid skeleton */}
        <Card>
          <CardHeader className='pb-3'>
            <Skeleton className='h-4 w-28' />
          </CardHeader>
          <CardContent>
            <div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className='h-12 w-full rounded-xl' />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </LoadingContainer>
  );
}
