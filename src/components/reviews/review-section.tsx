'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import {
  IconStar,
  IconStarFilled,
  IconMessage2,
  IconPlus,
  IconLoader,
  IconCheck
} from '@tabler/icons-react';

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: {
    name: string | null;
    image: string | null;
  };
}

interface ReviewSectionProps {
  gymId?: string;
  foodProviderId?: string;
  coachId?: string;
  title?: string;
}

export function ReviewSection({
  gymId,
  foodProviderId,
  coachId,
  title = 'Reviews & Ratings'
}: ReviewSectionProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState<number>(0);
  const [totalReviews, setTotalReviews] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  // Form states
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const fetchReviews = async () => {
    try {
      const params = new URLSearchParams();
      if (gymId) params.append('gymId', gymId);
      if (foodProviderId) params.append('foodProviderId', foodProviderId);
      if (coachId) params.append('coachId', coachId);

      const res = await fetch(`/api/reviews?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to load reviews');
      const data = await res.json();
      if (data.success) {
        setReviews(data.reviews || []);
        setAverageRating(data.averageRating || 0);
        setTotalReviews(data.totalReviews || 0);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [gymId, foodProviderId, coachId]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          comment: comment.trim() || undefined,
          gymId,
          foodProviderId,
          coachId
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit review');

      toast.success('🎉 Review submitted successfully!');
      setComment('');
      setShowForm(false);
      fetchReviews();
    } catch (err: any) {
      toast.error(err.message || 'Error submitting review');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className='border border-border/50 bg-card/40 backdrop-blur-xs shadow-md'>
      <CardHeader className='flex flex-row items-center justify-between pb-4'>
        <div>
          <CardTitle className='text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5'>
            <IconMessage2 size={16} className='text-primary' />
            {title}
          </CardTitle>
          <CardDescription className='text-xs mt-0.5'>
            {totalReviews === 0
              ? 'Be the first to share your experience!'
              : `Based on ${totalReviews} customer feedback review${totalReviews > 1 ? 's' : ''}`}
          </CardDescription>
        </div>

        {/* Action button */}
        {!showForm && (
          <Button
            size='sm'
            variant='outline'
            onClick={() => setShowForm(true)}
            className='text-xs h-8 rounded-xl border-border gap-1 hover:bg-muted/30'
          >
            <IconPlus size={14} />
            Write Review
          </Button>
        )}
      </CardHeader>

      <CardContent className='space-y-6'>
        {/* Rating summary */}
        {totalReviews > 0 && (
          <div className='flex items-center gap-4 bg-muted/10 border border-border/20 p-4 rounded-2xl max-w-sm'>
            <div className='text-center'>
              <span className='text-4xl font-black text-foreground tracking-tight'>
                {averageRating}
              </span>
              <span className='text-xs text-muted-foreground block font-semibold'>out of 5</span>
            </div>
            <div className='h-10 w-[1px] bg-border/40' />
            <div className='space-y-1'>
              <div className='flex items-center gap-0.5 text-amber-500'>
                {Array.from({ length: 5 }).map((_, i) => {
                  const filled = i < Math.round(averageRating);
                  return filled ? (
                    <IconStarFilled key={i} size={15} />
                  ) : (
                    <IconStar key={i} size={15} className='text-muted-foreground/45' />
                  );
                })}
              </div>
              <p className='text-[10px] text-muted-foreground font-semibold'>
                Recommended by clients
              </p>
            </div>
          </div>
        )}

        {/* Review form */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className='overflow-hidden border-b border-border/20 pb-6'
            >
              <form onSubmit={handleSubmitReview} className='space-y-4 pt-1'>
                <div className='space-y-1.5'>
                  <Label className='text-xs font-bold text-foreground'>Your Rating</Label>
                  <div className='flex items-center gap-1'>
                    {Array.from({ length: 5 }).map((_, i) => {
                      const starValue = i + 1;
                      const active =
                        hoverRating !== null ? starValue <= hoverRating : starValue <= rating;
                      return (
                        <button
                          key={i}
                          type='button'
                          onClick={() => setRating(starValue)}
                          onMouseEnter={() => setHoverRating(starValue)}
                          onMouseLeave={() => setHoverRating(null)}
                          className='text-amber-500 transition-transform hover:scale-110 focus:outline-hidden'
                        >
                          {active ? (
                            <IconStarFilled size={24} />
                          ) : (
                            <IconStar size={24} className='text-muted-foreground/45' />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className='space-y-1.5'>
                  <Label htmlFor='comment' className='text-xs font-bold text-foreground'>
                    Review Details
                  </Label>
                  <Textarea
                    id='comment'
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder='Tell us about the facilities, service quality, menu, or coaches...'
                    className='bg-background border-border text-xs rounded-xl'
                  />
                </div>

                <div className='flex items-center gap-2 justify-end'>
                  <Button
                    type='button'
                    variant='ghost'
                    size='sm'
                    onClick={() => setShowForm(false)}
                    className='text-xs rounded-xl h-8 text-muted-foreground'
                  >
                    Cancel
                  </Button>
                  <Button
                    type='submit'
                    disabled={submitting}
                    className='bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs h-8 px-4 gap-1.5 shadow-md shadow-indigo-950/20'
                  >
                    {submitting ? (
                      <IconLoader size={14} className='animate-spin' />
                    ) : (
                      <IconCheck size={14} />
                    )}
                    Submit Review
                  </Button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Reviews list */}
        {loading ? (
          <div className='flex items-center justify-center py-6 gap-2 text-xs text-muted-foreground'>
            <IconLoader size={14} className='animate-spin text-primary' />
            Loading reviews...
          </div>
        ) : reviews.length === 0 ? (
          <p className='text-xs text-muted-foreground italic py-4'>
            No reviews yet. Write the first review!
          </p>
        ) : (
          <div className='space-y-4 max-h-[350px] overflow-y-auto pr-2 scrollbar-thin'>
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className='p-3.5 border border-border/20 bg-background/15 rounded-2xl space-y-2'
              >
                <div className='flex items-center justify-between'>
                  <div className='flex items-center gap-2'>
                    <Avatar className='h-6 w-6'>
                      <AvatarImage src={rev.user.image || undefined} />
                      <AvatarFallback className='bg-primary/20 text-primary font-bold text-[10px]'>
                        {rev.user.name?.charAt(0).toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <span className='text-xs font-bold text-foreground block'>
                        {rev.user.name || 'Anonymous client'}
                      </span>
                      <span className='text-[9px] text-muted-foreground block mt-0.5'>
                        {new Date(rev.createdAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </span>
                    </div>
                  </div>

                  {/* Rating stars display */}
                  <div className='flex items-center gap-0.5 text-amber-500'>
                    {Array.from({ length: 5 }).map((_, i) =>
                      i < rev.rating ? (
                        <IconStarFilled key={i} size={11} />
                      ) : (
                        <IconStar key={i} size={11} className='text-muted-foreground/30' />
                      )
                    )}
                  </div>
                </div>

                {rev.comment && (
                  <p className='text-xs text-muted-foreground pl-8 leading-relaxed font-medium'>
                    {rev.comment}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
