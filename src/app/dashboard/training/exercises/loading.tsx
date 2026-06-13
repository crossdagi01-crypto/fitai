import LoadingContainer from '@/components/layout/loading-container';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton, SkeletonPill } from '@/components/ui/skeleton';

export default function ExercisesLoading() {
  return (
    <LoadingContainer>
      <div className='space-y-6 max-w-5xl mx-auto'>
        {/* Header */}
        <div className='space-y-2'>
          <Skeleton className='h-8 w-44' />
          <Skeleton className='h-4 w-96' />
        </div>

        {/* Search & Filters Bar */}
        <div className='flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center bg-card p-4 rounded-2xl border border-border/60'>
          <Skeleton className='h-10 w-full md:max-w-md rounded-xl' />
          <div className='flex gap-1 h-10 w-full md:w-[450px] p-1 bg-muted/20 border border-border/30 rounded-xl'>
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className='flex-1 h-full rounded-lg' />
            ))}
          </div>
        </div>

        {/* Exercises Grid */}
        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'>
          {[...Array(8)].map((_, i) => (
            <Card key={i} className='h-full flex flex-col justify-between overflow-hidden'>
              <CardHeader className='p-4 pb-2 space-y-2'>
                <div className='flex items-center justify-between'>
                  <SkeletonPill className='h-5 w-24' />
                  <SkeletonPill className='h-5 w-16' />
                </div>
                <Skeleton className='h-5 w-40 mt-1' />
              </CardHeader>
              <CardContent className='p-4 pt-2 space-y-4'>
                <div className='flex flex-wrap gap-1.5'>
                  {[...Array(3)].map((_, j) => (
                    <SkeletonPill key={j} className='h-4.5 w-12' />
                  ))}
                </div>
                <div className='pt-2 border-t border-border/10'>
                  <Skeleton className='h-8 w-full rounded-xl' />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </LoadingContainer>
  );
}
