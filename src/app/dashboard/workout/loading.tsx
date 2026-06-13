import LoadingContainer from '@/components/layout/loading-container';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function WorkoutLoading() {
  return (
    <LoadingContainer>
      <div className='space-y-6 max-w-5xl mx-auto'>
        {/* Header */}
        <div className='flex items-center justify-between'>
          <div className='space-y-2'>
            <Skeleton className='h-8 w-48' />
            <Skeleton className='h-4 w-60' />
          </div>
          <Skeleton className='h-9 w-32 rounded-lg' />
        </div>

        {/* Workout page sections */}
        <div className='grid gap-6 md:grid-cols-3'>
          {/* Main sets logging split */}
          <div className='md:col-span-2 space-y-4'>
            {[...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardContent className='p-4 space-y-3'>
                  <div className='flex items-center justify-between'>
                    <div className='space-y-1.5'>
                      <Skeleton className='h-4 w-40' />
                      <Skeleton className='h-3 w-28' />
                    </div>
                    <Skeleton className='h-8 w-8 rounded-full' />
                  </div>
                  <div className='space-y-2'>
                    {[...Array(2)].map((_, j) => (
                      <div key={j} className='flex items-center gap-3'>
                        <Skeleton className='h-8 w-12 rounded' />
                        <Skeleton className='h-8 flex-1 rounded' />
                        <Skeleton className='h-8 flex-1 rounded' />
                        <Skeleton className='h-8 w-8 rounded-full' />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Muscle map sidebar */}
          <div className='space-y-4'>
            <Card>
              <CardContent className='p-4 space-y-3'>
                <Skeleton className='h-5 w-28' />
                <Skeleton className='h-[250px] w-full rounded-xl' />
              </CardContent>
            </Card>
            <Card>
              <CardContent className='p-4 space-y-2'>
                <Skeleton className='h-4 w-24' />
                <Skeleton className='h-3 w-full' />
                <Skeleton className='h-3 w-3/4' />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </LoadingContainer>
  );
}
