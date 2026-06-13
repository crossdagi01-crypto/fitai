import LoadingContainer from '@/components/layout/loading-container';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton, SkeletonCircle } from '@/components/ui/skeleton';

export default function CoachLoading() {
  return (
    <LoadingContainer>
      <div className='max-w-5xl mx-auto h-[calc(100vh-12rem)] flex gap-6'>
        {/* Left coach sidebar (Desktop) */}
        <Card className='hidden md:flex flex-col w-72 shrink-0 overflow-hidden h-full'>
          <CardContent className='p-4 space-y-6 flex-1 flex flex-col justify-between'>
            <div className='space-y-6'>
              {/* Profile showcase */}
              <div className='flex flex-col items-center text-center space-y-3 pt-4 border-b border-border/10 pb-6'>
                <SkeletonCircle className='h-20 w-20' />
                <Skeleton className='h-5 w-36' />
                <Skeleton className='h-3.5 w-24' />
              </div>
              {/* Quick links / traits */}
              <div className='space-y-3'>
                <Skeleton className='h-4 w-20' />
                {[...Array(3)].map((_, i) => (
                  <div key={i} className='flex items-center gap-3'>
                    <SkeletonCircle className='h-4 w-4' />
                    <Skeleton className='h-3 w-32' />
                  </div>
                ))}
              </div>
            </div>
            {/* Sidebar bottom */}
            <Skeleton className='h-9 w-full rounded-xl' />
          </CardContent>
        </Card>

        {/* Chat Area (Right / Full) */}
        <Card className='flex-1 flex flex-col h-full overflow-hidden'>
          {/* Chat Header */}
          <div className='p-4 border-b border-border/40 flex items-center justify-between'>
            <div className='flex items-center gap-3'>
              <SkeletonCircle className='h-10 w-10 md:hidden' />
              <div className='space-y-1.5'>
                <Skeleton className='h-4 w-32' />
                <Skeleton className='h-3 w-20' />
              </div>
            </div>
            <Skeleton className='h-8 w-24 rounded-lg' />
          </div>

          {/* Chat Feed */}
          <div className='flex-1 p-4 overflow-y-auto space-y-6 bg-muted/5'>
            {/* Message bubble left */}
            <div className='flex items-start gap-3 max-w-[80%]'>
              <SkeletonCircle className='h-8 w-8 mt-1' />
              <div className='space-y-2 bg-card p-3 rounded-2xl rounded-tl-none border border-border/20 flex-1'>
                <Skeleton className='h-3 w-full' />
                <Skeleton className='h-3 w-5/6' />
              </div>
            </div>

            {/* Message bubble right */}
            <div className='flex items-start gap-3 max-w-[80%] ml-auto justify-end'>
              <div className='space-y-2 bg-primary/10 p-3 rounded-2xl rounded-tr-none border border-primary/20 flex-1'>
                <Skeleton className='h-3 w-full' />
                <Skeleton className='h-3 w-2/3' />
              </div>
            </div>

            {/* Message bubble left */}
            <div className='flex items-start gap-3 max-w-[80%]'>
              <SkeletonCircle className='h-8 w-8 mt-1' />
              <div className='space-y-2 bg-card p-3 rounded-2xl rounded-tl-none border border-border/20 flex-1'>
                <Skeleton className='h-3 w-full' />
                <Skeleton className='h-3 w-4/5' />
                <Skeleton className='h-3 w-3/4' />
              </div>
            </div>
          </div>

          {/* Chat Input Area */}
          <div className='p-4 border-t border-border/40 bg-card/40 flex items-center gap-3'>
            <Skeleton className='h-10 flex-grow rounded-xl' />
            <Skeleton className='h-10 w-10 shrink-0 rounded-xl' />
          </div>
        </Card>
      </div>
    </LoadingContainer>
  );
}
