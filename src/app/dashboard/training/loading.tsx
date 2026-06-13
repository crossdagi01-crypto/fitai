import LoadingContainer from '@/components/layout/loading-container';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton, SkeletonCircle, SkeletonPill } from '@/components/ui/skeleton';

export default function TrainingLoading() {
  return (
    <LoadingContainer>
      <div className='space-y-8 max-w-5xl mx-auto'>
        {/* Header */}
        <div className='space-y-2'>
          <Skeleton className='h-8 w-56' />
          <Skeleton className='h-4 w-72' />
        </div>

        {/* Program Overview Skeleton */}
        <div className='grid gap-6 md:grid-cols-3'>
          {/* Main program week sessions (left, spans 2 cols) */}
          <div className='md:col-span-2 space-y-6'>
            <Card>
              <CardHeader className='pb-3 flex flex-row items-center justify-between'>
                <Skeleton className='h-5 w-40' />
                <Skeleton className='h-4 w-24' />
              </CardHeader>
              <CardContent className='space-y-4'>
                {/* 3-4 Session cards */}
                {[...Array(3)].map((_, i) => (
                  <div key={i} className='p-4 rounded-xl border border-border/40 space-y-3'>
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center gap-2'>
                        <SkeletonCircle className='h-6 w-6' />
                        <Skeleton className='h-4 w-32' />
                      </div>
                      <SkeletonPill className='h-5 w-16' />
                    </div>
                    <div className='space-y-2 pl-8'>
                      {[...Array(2)].map((_, j) => (
                        <div key={j} className='flex items-center justify-between'>
                          <Skeleton className='h-3.5 w-48' />
                          <Skeleton className='h-3.5 w-12' />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Muscle volume breakdown & calendar (right, spans 1 col) */}
          <div className='space-y-6'>
            {/* Week completion checklist */}
            <Card>
              <CardHeader className='pb-3'>
                <Skeleton className='h-4 w-28' />
              </CardHeader>
              <CardContent className='grid grid-cols-4 gap-2'>
                {[...Array(8)].map((_, i) => (
                  <div
                    key={i}
                    className='flex flex-col items-center p-2 rounded-lg border bg-muted/10 gap-1'
                  >
                    <Skeleton className='h-3 w-5' />
                    <SkeletonCircle className='h-4 w-4' />
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Muscle volume checklist */}
            <Card>
              <CardHeader className='pb-3'>
                <Skeleton className='h-4 w-36' />
              </CardHeader>
              <CardContent className='space-y-3'>
                {[...Array(5)].map((_, i) => (
                  <div key={i} className='flex items-center justify-between gap-4'>
                    <Skeleton className='h-3 w-16' />
                    <div className='flex-1 flex items-center gap-2'>
                      <Skeleton className='h-2 w-full rounded-full' />
                      <Skeleton className='h-3 w-6 shrink-0' />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Progression charts placeholder */}
        <Card>
          <CardHeader>
            <Skeleton className='h-5 w-44' />
            <Skeleton className='h-3.5 w-64' />
          </CardHeader>
          <CardContent>
            <Skeleton className='h-72 w-full rounded-xl' />
          </CardContent>
        </Card>

        {/* Advanced features placeholder */}
        <div className='grid gap-4 md:grid-cols-2'>
          {[...Array(2)].map((_, i) => (
            <Card key={i}>
              <CardContent className='p-4 flex gap-4 items-center'>
                <SkeletonCircle className='h-12 w-12' />
                <div className='flex-grow space-y-2'>
                  <Skeleton className='h-4 w-32' />
                  <Skeleton className='h-3 w-48' />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </LoadingContainer>
  );
}
