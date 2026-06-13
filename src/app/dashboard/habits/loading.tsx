import LoadingContainer from '@/components/layout/loading-container';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton, SkeletonCircle, SkeletonPill } from '@/components/ui/skeleton';

export default function HabitsLoading() {
  return (
    <LoadingContainer>
      <div className='space-y-6 max-w-5xl mx-auto'>
        {/* Header */}
        <div className='space-y-2'>
          <Skeleton className='h-8 w-64' />
          <Skeleton className='h-4 w-96' />
        </div>

        {/* 2-Column Layout Grid */}
        <div className='grid gap-6 lg:grid-cols-3'>
          {/* Left / Main Column (Checkin + History) - Spans 2 Cols */}
          <div className='lg:col-span-2 space-y-6'>
            {/* Habits Checkin Card Skeleton */}
            <Card>
              <CardHeader className='pb-3 flex flex-row items-center justify-between'>
                <div className='space-y-1'>
                  <Skeleton className='h-5 w-48' />
                  <Skeleton className='h-3 w-64' />
                </div>
                <SkeletonPill className='h-5 w-24' />
              </CardHeader>
              <CardContent className='space-y-6'>
                {/* 4 Habit sliders placeholders */}
                {[...Array(4)].map((_, i) => (
                  <div
                    key={i}
                    className='space-y-3 p-4 rounded-xl border border-border/20 bg-muted/5'
                  >
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center gap-2'>
                        <SkeletonCircle className='h-5 w-5' />
                        <Skeleton className='h-4 w-28' />
                      </div>
                      <Skeleton className='h-4 w-12' />
                    </div>
                    <Skeleton className='h-3 w-full rounded-full' />
                    <div className='flex justify-between text-[10px]'>
                      <Skeleton className='h-3 w-8' />
                      <Skeleton className='h-3 w-8' />
                    </div>
                  </div>
                ))}
                <Skeleton className='h-10 w-full rounded-xl' />
              </CardContent>
            </Card>

            {/* Habits History Calendar Strip Skeleton */}
            <Card>
              <CardHeader>
                <Skeleton className='h-5 w-36' />
              </CardHeader>
              <CardContent className='space-y-4'>
                <div className='flex justify-between gap-1 overflow-x-auto pb-2'>
                  {[...Array(14)].map((_, i) => (
                    <div
                      key={i}
                      className='flex flex-col items-center p-2 rounded-lg border bg-muted/10 gap-1.5 shrink-0 w-10'
                    >
                      <Skeleton className='h-3 w-4' />
                      <SkeletonCircle className='h-5 w-5' />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column (Gamification + Challenges) */}
          <div className='space-y-6'>
            {/* Gamification progress card */}
            <Card>
              <CardContent className='p-6 space-y-5'>
                {/* Level and streak info */}
                <div className='flex items-center gap-4 border-b border-border/10 pb-4'>
                  <SkeletonCircle className='h-14 w-14' />
                  <div className='space-y-2 flex-grow'>
                    <Skeleton className='h-4.5 w-24' />
                    <Skeleton className='h-3.5 w-16' />
                  </div>
                </div>
                {/* XP progression bar */}
                <div className='space-y-2'>
                  <div className='flex justify-between text-xs'>
                    <Skeleton className='h-3.5 w-28' />
                    <Skeleton className='h-3.5 w-16' />
                  </div>
                  <Skeleton className='h-3 w-full rounded-full' />
                </div>
                {/* Streak stats */}
                <div className='grid grid-cols-2 gap-3 pt-2 text-center'>
                  {[...Array(2)].map((_, i) => (
                    <div key={i} className='p-3 rounded-xl border bg-muted/5 space-y-1'>
                      <Skeleton className='h-5 w-8 mx-auto' />
                      <Skeleton className='h-3 w-16 mx-auto' />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Daily Challenges card */}
            <Card>
              <CardHeader className='pb-3'>
                <Skeleton className='h-5 w-32' />
              </CardHeader>
              <CardContent className='space-y-3.5'>
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className='flex items-start gap-3 p-3 rounded-xl border border-border/30 bg-card/60'
                  >
                    <SkeletonCircle className='h-5 w-5 mt-0.5' />
                    <div className='space-y-1.5 flex-1'>
                      <Skeleton className='h-3.5 w-36' />
                      <Skeleton className='h-2.5 w-24' />
                    </div>
                    <SkeletonPill className='h-5 w-12 shrink-0' />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </LoadingContainer>
  );
}
