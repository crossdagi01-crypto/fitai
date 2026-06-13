import LoadingContainer from '@/components/layout/loading-container';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton, SkeletonCircle, SkeletonPill } from '@/components/ui/skeleton';

export default function DashboardLoading() {
  return (
    <LoadingContainer>
      <div className='space-y-6 max-w-5xl mx-auto'>
        {/* Greeting Header */}
        <div className='space-y-2'>
          <Skeleton className='h-8 w-56' />
          <Skeleton className='h-4 w-72' />
        </div>

        {/* Dashboard Ad Banner Placeholder */}
        <Skeleton className='h-20 w-full rounded-2xl' />

        {/* Metric Cards Row */}
        <div className='grid grid-cols-2 gap-4 sm:grid-cols-4'>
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

        {/* Main 3-Column Layout Grid */}
        <div className='grid gap-6 lg:grid-cols-3'>
          {/* Left Column (Coach Message, Today Workout, Today Meals) - Spans 2 Cols */}
          <div className='space-y-6 lg:col-span-2'>
            {/* Coach Message Card Skeleton */}
            <Card>
              <CardContent className='p-5 flex gap-4 items-start'>
                <SkeletonCircle className='h-12 w-12 shrink-0' />
                <div className='flex-1 space-y-2.5'>
                  <div className='flex items-center justify-between'>
                    <Skeleton className='h-4 w-32' />
                    <Skeleton className='h-3 w-16 opacity-60' />
                  </div>
                  <Skeleton className='h-3.5 w-full' />
                  <Skeleton className='h-3.5 w-5/6' />
                </div>
              </CardContent>
            </Card>

            {/* Today Workout Card Skeleton */}
            <Card>
              <CardHeader className='pb-3 flex flex-row items-center justify-between'>
                <div className='space-y-1.5'>
                  <Skeleton className='h-5 w-44' />
                  <Skeleton className='h-3.5 w-60' />
                </div>
                <SkeletonPill className='h-6 w-24' />
              </CardHeader>
              <CardContent className='space-y-3.5'>
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className='flex items-center justify-between p-3 rounded-xl border border-border/20 bg-muted/5'
                  >
                    <div className='flex items-center gap-3'>
                      <SkeletonCircle className='h-7 w-7' />
                      <div className='space-y-1.5'>
                        <Skeleton className='h-4 w-36' />
                        <Skeleton className='h-3 w-20' />
                      </div>
                    </div>
                    <Skeleton className='h-4 w-12' />
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Today Meals Card Skeleton */}
            <Card>
              <CardHeader className='pb-3 flex flex-row items-center justify-between'>
                <div className='space-y-1.5'>
                  <Skeleton className='h-5 w-36' />
                  <Skeleton className='h-3.5 w-56' />
                </div>
                <SkeletonPill className='h-6 w-20' />
              </CardHeader>
              <CardContent className='space-y-3'>
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className='flex items-center justify-between py-2 border-b border-border/5'
                  >
                    <div className='flex items-center gap-2.5'>
                      <SkeletonCircle className='h-6 w-6' />
                      <Skeleton className='h-4 w-40' />
                    </div>
                    <Skeleton className='h-4 w-12' />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Right Column (Macros, Volume map, Gamification, Habits) - Spans 1 Col */}
          <div className='space-y-6'>
            {/* Macro Progress Card Skeleton */}
            <Card>
              <CardHeader className='pb-3'>
                <Skeleton className='h-5 w-36' />
              </CardHeader>
              <CardContent className='space-y-4'>
                {/* Total Calories Bar */}
                <div className='space-y-2 border-b border-border/10 pb-4'>
                  <div className='flex justify-between'>
                    <Skeleton className='h-4 w-16' />
                    <Skeleton className='h-4 w-24' />
                  </div>
                  <Skeleton className='h-4.5 w-full rounded-full' />
                </div>
                {/* 3 mini macros bars */}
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

            {/* Weekly Muscle Map Card Skeleton */}
            <Card>
              <CardHeader className='pb-3'>
                <Skeleton className='h-5 w-40' />
              </CardHeader>
              <CardContent className='flex justify-center py-4'>
                {/* Visual placeholder for high-lighter map */}
                <Skeleton className='h-44 w-32 rounded-xl' />
              </CardContent>
            </Card>

            {/* Gamification Card Skeleton */}
            <Card>
              <CardContent className='p-4 space-y-4'>
                <div className='flex items-center gap-3 border-b border-border/10 pb-3'>
                  <SkeletonCircle className='h-10 w-10' />
                  <div className='space-y-1.5 flex-grow'>
                    <Skeleton className='h-4 w-20' />
                    <Skeleton className='h-3 w-16' />
                  </div>
                </div>
                <div className='space-y-1.5'>
                  <Skeleton className='h-2.5 w-full rounded-full' />
                </div>
              </CardContent>
            </Card>

            {/* Daily Habits check-in Card Skeleton */}
            <Card>
              <CardHeader className='pb-3'>
                <Skeleton className='h-5 w-36' />
              </CardHeader>
              <CardContent className='space-y-3'>
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className='flex items-center gap-3 p-2 border border-border/20 rounded-lg'
                  >
                    <SkeletonCircle className='h-5 w-5' />
                    <div className='space-y-1 flex-1'>
                      <Skeleton className='h-3.5 w-24' />
                    </div>
                    <SkeletonPill className='h-5 w-10' />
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
