'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  IconMapPin,
  IconPhone,
  IconWorld,
  IconClock,
  IconArrowLeft,
  IconTools,
  IconSalad,
  IconCheck,
  IconBike,
  IconFlame,
  IconBarbell
} from '@tabler/icons-react';
import { ReviewSection } from '@/components/reviews/review-section';

interface WellnessDetailClientProps {
  id: string;
  type: 'GYM' | 'CAFE';
  data: any;
  initialGymId: string | null;
  initialFoodId: string | null;
}

export function WellnessDetailClient({
  id,
  type,
  data,
  initialGymId,
  initialFoodId
}: WellnessDetailClientProps) {
  const router = useRouter();
  const [userGymId, setUserGymId] = useState<string | null>(initialGymId);
  const [userFoodProviderId, setUserFoodProviderId] = useState<string | null>(initialFoodId);
  const [loading, setLoading] = useState(false);

  const isGym = type === 'GYM';
  const isSelected = isGym ? userGymId === id : userFoodProviderId === id;

  const handleSelectLocation = async () => {
    setLoading(true);
    const nextGymId = isGym ? (userGymId === id ? null : id) : userGymId;
    const nextFoodId = !isGym ? (userFoodProviderId === id ? null : id) : userFoodProviderId;

    try {
      const res = await fetch('/api/user/select-wellness', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selectedGymId: nextGymId,
          selectedFoodProviderId: nextFoodId
        })
      });

      if (!res.ok) throw new Error('Failed to update selection');
      const result = await res.json();
      if (result.success) {
        if (isGym) {
          setUserGymId(nextGymId);
          toast.success(
            nextGymId ? `🎉 Selected ${data.name} as your Gym!` : `Removed gym selection.`
          );
        } else {
          setUserFoodProviderId(nextFoodId);
          toast.success(
            nextFoodId ? `🎉 Selected ${data.name} as your Cafe!` : `Removed cafe selection.`
          );
        }
      }
    } catch (err: any) {
      toast.error(err.message || 'Error updating selection');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='max-w-4xl mx-auto space-y-6'>
      {/* Back to Finder Map Link */}
      <div>
        <Button
          variant='ghost'
          size='sm'
          onClick={() =>
            router.push(isGym ? '/dashboard/finder?type=gym' : '/dashboard/finder?type=cafe')
          }
          className='gap-1.5 -ml-2 text-muted-foreground hover:text-foreground text-xs'
        >
          <IconArrowLeft size={16} />
          Back to Wellness Finder
        </Button>
      </div>

      {/* Hero Banner Area */}
      <div className='relative rounded-3xl overflow-hidden border border-border bg-muted/20 h-64 md:h-80 shadow-md'>
        {data.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={data.imageUrl} alt={data.name} className='w-full h-full object-cover' />
        ) : (
          <div className='w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-indigo-950/45 to-emerald-950/45 text-foreground/40 gap-3'>
            <span className='text-6xl'>{isGym ? '🏋️' : '🥗'}</span>
            <span className='text-xs uppercase tracking-widest font-semibold'>
              {isGym ? 'Gym Space' : 'Clean Cafe'}
            </span>
          </div>
        )}
        <div className='absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex flex-col justify-end p-6 md:p-8'>
          <div className='flex flex-wrap items-end justify-between gap-4'>
            <div className='space-y-2'>
              <Badge
                className={`text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full ${
                  isGym
                    ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                }`}
              >
                {isGym ? 'Verified Gym Space' : `Verified Cafe / ${data.type || 'RESTAURANT'}`}
              </Badge>
              <h1 className='text-2xl md:text-3xl font-black text-white tracking-tight'>
                {data.name}
              </h1>
              <p className='text-xs md:text-sm text-zinc-300 flex items-center gap-1'>
                <IconMapPin size={14} className={isGym ? 'text-indigo-400' : 'text-emerald-400'} />
                {data.address}
              </p>
            </div>

            {/* Action Bindings */}
            <div className='flex items-center gap-2'>
              <Button
                onClick={handleSelectLocation}
                disabled={loading}
                className={`text-xs font-bold px-5 py-5 rounded-2xl shadow-lg border transition-all ${
                  isSelected
                    ? 'bg-red-600/10 text-red-500 border-red-500/20 hover:bg-red-600/20'
                    : isGym
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-0 shadow-indigo-950/50'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white border-0 shadow-emerald-950/50'
                }`}
              >
                {isSelected ? (
                  <>
                    <IconCheck size={16} className='mr-1' />
                    {isGym ? 'Unselect Gym' : 'Unselect Cafe'}
                  </>
                ) : (
                  <>{isGym ? 'Select as My Gym' : 'Select as My Cafe'}</>
                )}
              </Button>
              <Button
                variant='outline'
                className='bg-zinc-900 border-border text-white hover:bg-zinc-800 rounded-2xl h-10 w-10 p-0'
                asChild
              >
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${data.latitude},${data.longitude}`}
                  target='_blank'
                  rel='noreferrer'
                >
                  <IconBike size={18} />
                </a>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Details Grid */}
      <div className='grid gap-6 md:grid-cols-3'>
        {/* Info Column */}
        <div className='md:col-span-1 space-y-6'>
          <Card className='border-border bg-card/60 backdrop-blur-sm shadow-md'>
            <CardHeader>
              <CardTitle className='text-sm font-bold uppercase tracking-wider text-muted-foreground'>
                About the Venue
              </CardTitle>
            </CardHeader>
            <CardContent className='space-y-4 text-sm'>
              <p className='text-muted-foreground leading-relaxed text-xs'>
                {data.description ||
                  'No overview available for this location. We will update soon.'}
              </p>

              <div className='border-t border-border/40 pt-4 space-y-3'>
                <div className='space-y-1'>
                  <span className='text-[10px] uppercase font-bold text-muted-foreground block'>
                    Opening Hours
                  </span>
                  <span className='text-xs font-semibold flex items-center gap-1 text-foreground'>
                    <IconClock size={14} className='text-primary shrink-0' />
                    {isGym ? (
                      <div>
                        <div>Weekdays: {data.openingHours?.weekdays || '6:00 AM - 10:00 PM'}</div>
                        <div className='text-muted-foreground text-[10px] mt-0.5'>
                          Weekends: {data.openingHours?.weekends || '8:00 AM - 8:00 PM'}
                        </div>
                      </div>
                    ) : (
                      data.openingHours?.daily || '8:00 AM - 9:00 PM'
                    )}
                  </span>
                </div>

                <div className='space-y-1'>
                  <span className='text-[10px] uppercase font-bold text-muted-foreground block'>
                    Contact Details
                  </span>
                  {data.contactNumber && (
                    <span className='text-xs font-semibold flex items-center gap-1 text-foreground mb-1'>
                      <IconPhone size={14} className='text-primary shrink-0' /> {data.contactNumber}
                    </span>
                  )}
                  {data.website && (
                    <a
                      href={data.website}
                      target='_blank'
                      rel='noreferrer'
                      className='text-xs font-semibold text-primary hover:underline flex items-center gap-1'
                    >
                      <IconWorld size={14} className='shrink-0' /> Open Website
                    </a>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pricing membership packages for Gym */}
          {isGym && data.pricing && data.pricing.length > 0 && (
            <Card className='border-border bg-card/60 backdrop-blur-sm shadow-md'>
              <CardHeader>
                <CardTitle className='text-sm font-bold uppercase tracking-wider text-muted-foreground'>
                  Membership Plans
                </CardTitle>
              </CardHeader>
              <CardContent className='space-y-2'>
                {data.pricing.map((pr: any, idx: number) => (
                  <div
                    key={idx}
                    className='flex justify-between items-center p-3 rounded-xl border border-border bg-background/20 text-xs'
                  >
                    <span className='font-semibold text-muted-foreground'>{pr.period}</span>
                    <span className='font-bold text-indigo-500'>{pr.price}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Delivery context for Cafe */}
          {!isGym && (
            <Card className='border-border bg-card/60 backdrop-blur-sm shadow-md'>
              <CardHeader>
                <CardTitle className='text-sm font-bold uppercase tracking-wider text-muted-foreground'>
                  Delivery Info
                </CardTitle>
              </CardHeader>
              <CardContent className='space-y-2 text-xs'>
                {data.deliveryEnabled ? (
                  <div className='space-y-1 bg-emerald-500/5 border border-emerald-500/10 p-3 rounded-xl'>
                    <span className='font-bold text-emerald-600 block'>
                      ✓ Delivery Services Active
                    </span>
                    <p className='text-muted-foreground leading-relaxed text-[11px]'>
                      {data.deliveryDetails || 'Offers delivery within range.'}
                    </p>
                  </div>
                ) : (
                  <div className='text-muted-foreground bg-muted/10 p-3 rounded-xl text-center'>
                    ✕ Delivery is not supported. Dine-in or take-out only.
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Offerings Column */}
        <div className='md:col-span-2 space-y-6'>
          {isGym ? (
            <Card className='border-border bg-card/60 backdrop-blur-sm shadow-md'>
              <CardHeader>
                <CardTitle className='text-base font-bold flex items-center gap-1.5'>
                  <IconTools size={18} className='text-indigo-500' />
                  Available Materials & Amenities
                </CardTitle>
                <CardDescription className='text-xs'>
                  Review the equipment, training zones, and machinery available at this facility
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className='grid grid-cols-2 sm:grid-cols-3 gap-2.5'>
                  {data.amenities && data.amenities.length > 0 ? (
                    data.amenities.map((am: string, index: number) => (
                      <div
                        key={index}
                        className='flex items-center gap-2 p-3.5 rounded-2xl border border-border bg-background/25 hover:bg-muted/10 transition-colors'
                      >
                        <IconBarbell size={15} className='text-indigo-500 shrink-0' />
                        <span className='text-xs font-semibold text-foreground line-clamp-1'>
                          {am}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className='col-span-full py-10 text-center text-xs text-muted-foreground'>
                      No materials or amenities registered for this gym.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className='border-border bg-card/60 backdrop-blur-sm shadow-md'>
              <CardHeader>
                <CardTitle className='text-base font-bold flex items-center gap-1.5'>
                  <IconSalad size={18} className='text-emerald-500' />
                  Healthy Clean-Eating Menu
                </CardTitle>
                <CardDescription className='text-xs'>
                  Nutrient-dense clean foods and highlights from the cafe menu
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className='space-y-3'>
                  {data.menuHighlights && data.menuHighlights.length > 0 ? (
                    data.menuHighlights.map((dish: any, index: number) => (
                      <div
                        key={index}
                        className='p-4 rounded-2xl border border-border bg-background/25 hover:bg-muted/10 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3'
                      >
                        <div className='space-y-1.5'>
                          <h4 className='text-sm font-bold text-foreground'>{dish.name}</h4>

                          {/* Macros Row */}
                          <div className='flex flex-wrap items-center gap-3 text-[10px] text-muted-foreground font-semibold'>
                            {dish.kcal && (
                              <span className='flex items-center gap-0.5 bg-orange-500/10 text-orange-500 rounded-md px-2 py-0.5'>
                                <IconFlame size={12} /> {dish.kcal} kcal
                              </span>
                            )}
                            <span className='bg-muted px-1.5 py-0.5 rounded text-foreground'>
                              P: {dish.protein || 0}g
                            </span>
                            <span className='bg-muted px-1.5 py-0.5 rounded text-foreground'>
                              C: {dish.carbs || 0}g
                            </span>
                            <span className='bg-muted px-1.5 py-0.5 rounded text-foreground'>
                              F: {dish.fat || 0}g
                            </span>
                          </div>
                        </div>

                        <div className='text-right shrink-0'>
                          <span className='text-sm font-black text-emerald-500 bg-emerald-500/5 border border-emerald-500/10 px-3 py-1.5 rounded-xl'>
                            {dish.price}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className='py-10 text-center text-xs text-muted-foreground'>
                      No healthy menu highlights registered for this cafe yet.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          <ReviewSection
            gymId={isGym ? id : undefined}
            foodProviderId={!isGym ? id : undefined}
            title={isGym ? 'Gym Reviews & Ratings' : 'Cafe Reviews & Ratings'}
          />
        </div>
      </div>
    </div>
  );
}
