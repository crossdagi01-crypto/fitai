'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { CoachProfile } from '@/lib/ai/persona-engine';
import { CustomIcons } from '@/components/custom-icons';

interface ReviewLike {
  coachMessage: string | null;
  status: string;
  deliveredAt: Date | null;
}

interface Props {
  coach: CoachProfile;
  review: ReviewLike | null;
  userName: string;
}

export function CoachMessageCard({ coach, review, userName }: Props) {
  const CoachIcon = CustomIcons.Coach;

  return (
    <Card className='border-0 bg-gradient-to-r from-[#4F8EF7]/10 to-[#7B5EA7]/10'>
      <CardHeader className='pb-3'>
        <CardTitle className='flex items-center gap-3 text-base'>
          <div className='flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7] text-white'>
            <CoachIcon size={20} />
          </div>
          <div>
            <div className='font-semibold'>{coach.name}</div>
            <div className='text-muted-foreground text-xs font-normal'>{coach.title}</div>
          </div>
          <div className='ml-auto flex items-center gap-1.5'>
            <span className='h-2 w-2 animate-pulse rounded-full bg-green-500' />
            <span className='text-xs text-green-600 dark:text-green-400'>Active</span>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {review?.coachMessage ? (
          <div className='space-y-3'>
            <blockquote className='border-l-2 border-[#4F8EF7] pl-4 text-sm leading-relaxed italic'>
              &ldquo;{review.coachMessage}&rdquo;
            </blockquote>
            {review.deliveredAt && (
              <p className='text-muted-foreground text-xs'>
                Reviewed{' '}
                {new Date(review.deliveredAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric'
                })}
              </p>
            )}
          </div>
        ) : review?.status === 'UNDER_REVIEW' ? (
          <div className='flex items-center gap-3 text-sm text-muted-foreground'>
            <div className='flex gap-1'>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className='h-2 w-2 animate-bounce rounded-full bg-[#4F8EF7]'
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
            Coach {coach.name.split(' ')[0]} is reviewing your plan...
          </div>
        ) : (
          <p className='text-sm text-muted-foreground'>
            Hi {userName}! Your plan is being prepared. Coach {coach.name.split(' ')[0]} will review
            it shortly and send you a personalized message.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
