import LoadingContainer from '@/components/layout/loading-container';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton, SkeletonCircle, SkeletonPill } from '@/components/ui/skeleton';

export default function MealsLoading() {
  return (
    <LoadingContainer>
      <div className='space-y-6 max-w-5xl mx-auto'>
        {/* Header */}
        <div className='flex items-center justify-between'>
          <div className='space-y-2'>
            <Skeleton className='h-8 w-48' />
            <Skeleton className='h-4 w-64' />
          </div>
          <Skeleton className='h-9 w-32 rounded-lg' />
        </div>

        {/* 7-Day calendar strip skeleton */}
        <Card className='bg-card/40 border-border/40 backdrop-blur-xs'>
          <CardContent className='p-3 flex justify-between gap-2 overflow-x-auto'>
            {[...Array(7)].map((_, i) => (
              <div
                key={i}
                className='flex flex-col items-center p-2.5 w-12 gap-2 shrink-0 rounded-xl border border-border/20 bg-muted/5'
              >
                <Skeleton className='h-3.5 w-7' />
                <SkeletonCircle className='h-5 w-5' />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Circular Macro Rings Skeletons Grid */}
        <div className='grid gap-4 grid-cols-2 md:grid-cols-4'>
          {[...Array(4)].map((_, i) => (
            <Card key={i} className='bg-card/40 border-border/40 backdrop-blur-xs'>
              <CardContent className='p-4 flex flex-col items-center justify-center gap-3'>
                {/* SVG circular progress skeleton */}
                <div className='relative w-14 h-14 flex items-center justify-center'>
                  <svg className='absolute inset-0' width='56' height='56' viewBox='0 0 56 56'>
                    <circle
                      cx='28'
                      cy='28'
                      r='22'
                      fill='none'
                      stroke='currentColor'
                      strokeWidth='4.5'
                      className='text-muted/10'
                    />
                  </svg>
                  <Skeleton className='h-4 w-7 rounded' />
                </div>
                <Skeleton className='h-3.5 w-16' />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Meals list */}
        <div className='space-y-4'>
          {[...Array(4)].map((_, i) => (
            <Card key={i} className='bg-card/40 border-border/40 backdrop-blur-xs'>
              <CardContent className='p-4 flex gap-4 items-center justify-between'>
                <div className='flex-1 space-y-2.5'>
                  {/* Category / Icon row */}
                  <div className='flex items-center gap-2'>
                    <SkeletonCircle className='h-4.5 w-4.5' />
                    <Skeleton className='h-3 w-16' />
                    <Skeleton className='h-3 w-12 opacity-50' />
                  </div>
                  {/* Meal description */}
                  <Skeleton className='h-4.5 w-2/3 md:w-1/3' />
                </div>
                {/* Calories info */}
                <div className='flex items-center gap-3 shrink-0'>
                  <div className='text-right space-y-1'>
                    <Skeleton className='h-4.5 w-10 ml-auto' />
                    <Skeleton className='h-2.5 w-8 ml-auto' />
                  </div>
                  <SkeletonCircle className='h-5 w-5 opacity-40' />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </LoadingContainer>
  );
}
