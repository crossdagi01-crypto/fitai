import PageContainer from '@/components/layout/page-container';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function MealsLoading() {
  return (
    <PageContainer>
      <div className='space-y-6 max-w-5xl mx-auto'>
        {/* Header */}
        <div className='flex items-center justify-between'>
          <div className='space-y-2'>
            <Skeleton className='h-8 w-44' />
            <Skeleton className='h-4 w-60' />
          </div>
          <Skeleton className='h-9 w-36 rounded-lg' />
        </div>

        {/* 7-Day calendar strip skeleton */}
        <Card>
          <CardContent className='p-3 flex justify-between gap-2 overflow-x-auto'>
            {[...Array(7)].map((_, i) => (
              <div
                key={i}
                className='flex flex-col items-center p-2.5 w-12 gap-1.5 shrink-0 rounded-xl border bg-muted/20'
              >
                <Skeleton className='h-3 w-6' />
                <Skeleton className='h-5 w-5 rounded-full' />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Diet targets */}
        <div className='grid gap-3 sm:grid-cols-4'>
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className='p-3.5 space-y-2'>
                <Skeleton className='h-3.5 w-16' />
                <Skeleton className='h-6 w-12' />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Meals list */}
        <div className='space-y-4'>
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardContent className='p-4 flex gap-4 items-center'>
                <Skeleton className='h-16 w-16 rounded-xl shrink-0' />
                <div className='flex-1 space-y-2'>
                  <Skeleton className='h-4 w-32' />
                  <Skeleton className='h-3 w-48' />
                </div>
                <Skeleton className='h-8 w-8 rounded-full' />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </PageContainer>
  );
}
