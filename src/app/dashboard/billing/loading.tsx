import LoadingContainer from '@/components/layout/loading-container';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function BillingLoading() {
  return (
    <LoadingContainer>
      <div className='space-y-6 max-w-5xl mx-auto'>
        {/* Header */}
        <div className='space-y-2'>
          <Skeleton className='h-8 w-48' />
          <Skeleton className='h-4 w-64' />
        </div>

        {/* Free plan box placeholder */}
        <Card className='border-dashed'>
          <CardContent className='p-4 flex items-center justify-between'>
            <div className='space-y-2'>
              <Skeleton className='h-5 w-24' />
              <Skeleton className='h-3 w-48' />
            </div>
            <Skeleton className='h-6 w-16 rounded-full' />
          </CardContent>
        </Card>

        {/* Pricing columns grid */}
        <div className='grid gap-4 sm:grid-cols-3'>
          {[...Array(3)].map((_, i) => (
            <Card key={i} className='h-[420px]'>
              <CardContent className='p-5 flex flex-col justify-between h-full'>
                <div className='space-y-4'>
                  <Skeleton className='h-6 w-20 rounded-full' />
                  <Skeleton className='h-10 w-24' />
                  <div className='space-y-2.5 pt-4'>
                    {[...Array(4)].map((_, j) => (
                      <div key={j} className='flex items-center gap-2'>
                        <Skeleton className='h-4 w-4 rounded-full shrink-0' />
                        <Skeleton className='h-3 w-full' />
                      </div>
                    ))}
                  </div>
                </div>
                <Skeleton className='h-10 w-full rounded-lg' />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </LoadingContainer>
  );
}
