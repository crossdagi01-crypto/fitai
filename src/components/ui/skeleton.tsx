import { cn } from '@/lib/utils';

interface SkeletonProps extends React.ComponentProps<'div'> {
  shimmer?: boolean;
}

function Skeleton({ className, shimmer = true, ...props }: SkeletonProps) {
  return (
    <div
      data-slot='skeleton'
      className={cn(
        'bg-accent/40 rounded-md overflow-hidden relative',
        shimmer ? 'shimmer-gradient' : 'animate-pulse bg-accent',
        className
      )}
      {...props}
    />
  );
}

function SkeletonCircle({ className, ...props }: SkeletonProps) {
  return <Skeleton className={cn('rounded-full shrink-0', className)} {...props} />;
}

function SkeletonPill({ className, ...props }: SkeletonProps) {
  return <Skeleton className={cn('rounded-full', className)} {...props} />;
}

function SkeletonCard({ rows = 3, className = '' }: { rows?: number; className?: string }) {
  return (
    <div className={cn('rounded-2xl border border-border/40 bg-card/40 p-4 space-y-3', className)}>
      <Skeleton className='h-4 w-1/3' />
      <div className='space-y-2'>
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className='h-8 w-full' />
        ))}
      </div>
    </div>
  );
}

export { Skeleton, SkeletonCircle, SkeletonPill, SkeletonCard };
