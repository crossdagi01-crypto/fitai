import LoadingContainer from '@/components/layout/loading-container';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton, SkeletonCircle, SkeletonPill } from '@/components/ui/skeleton';

export default function ProgressLoading() {
  return (
    <LoadingContainer>
      <div className='space-y-6 max-w-5xl mx-auto'>
        {/* Header */}
        <div className='flex items-center justify-between'>
          <div className='space-y-2'>
            <Skeleton className='h-8 w-48' />
            <Skeleton className='h-4 w-72' />
          </div>
          <Skeleton className='h-9 w-32 rounded-lg' />
        </div>

        {/* Highlight Stats Row */}
        <div className='grid gap-4 grid-cols-2 md:grid-cols-4'>
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className='p-4 space-y-2.5'>
                <div className='flex items-center justify-between'>
                  <Skeleton className='h-3.5 w-16' />
                  <SkeletonCircle className='h-6 w-6' />
                </div>
                <Skeleton className='h-7 w-20' />
                <Skeleton className='h-3 w-28' />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts & Graphs Grid */}
        <div className='grid gap-6 md:grid-cols-3'>
          {/* Large Chart Card (Weight Trends) - Spans 2 Columns */}
          <div className='md:col-span-2 space-y-6'>
            <Card>
              <CardHeader className='pb-3 flex flex-row items-center justify-between'>
                <div className='space-y-1.5'>
                  <Skeleton className='h-5 w-36' />
                  <Skeleton className='h-3 w-48' />
                </div>
                <div className='flex gap-1'>
                  {[...Array(3)].map((_, i) => (
                    <SkeletonPill key={i} className='h-7 w-12' />
                  ))}
                </div>
              </CardHeader>
              <CardContent>
                <Skeleton className='h-72 w-full rounded-xl' />
              </CardContent>
            </Card>
          </div>

          {/* Sidebar Metrics (Macros & Volume summaries) */}
          <div className='space-y-6'>
            {/* Macro Summary Card */}
            <Card>
              <CardHeader className='pb-3'>
                <Skeleton className='h-4 w-28' />
              </CardHeader>
              <CardContent className='space-y-4'>
                {[...Array(3)].map((_, i) => (
                  <div key={i} className='space-y-1.5'>
                    <div className='flex justify-between text-xs'>
                      <Skeleton className='h-3.5 w-12' />
                      <Skeleton className='h-3.5 w-16' />
                    </div>
                    <Skeleton className='h-2.5 w-full rounded-full' />
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Weekly Volume Card */}
            <Card>
              <CardHeader className='pb-3'>
                <Skeleton className='h-4 w-36' />
              </CardHeader>
              <CardContent>
                <div className='flex items-end justify-between h-32 pt-2'>
                  {[...Array(7)].map((_, i) => (
                    <div key={i} className='flex flex-col items-center gap-2 w-full'>
                      <Skeleton
                        className={`w-4 rounded-t-sm`}
                        style={{ height: `${20 + ((i * 12) % 60)}px` }}
                      />
                      <Skeleton className='h-3 w-5' />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Logs History Table Skeletons */}
        <Card>
          <CardHeader>
            <Skeleton className='h-5 w-40' />
          </CardHeader>
          <CardContent className='space-y-3'>
            <div className='flex justify-between border-b pb-2 text-xs'>
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className='h-4 w-20' />
              ))}
            </div>
            {[...Array(4)].map((_, i) => (
              <div key={i} className='flex justify-between py-2 border-b border-border/5'>
                <Skeleton className='h-4 w-20' />
                <Skeleton className='h-4 w-12' />
                <Skeleton className='h-4 w-12' />
                <Skeleton className='h-4 w-16' />
                <Skeleton className='h-4 w-24' />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </LoadingContainer>
  );
}
