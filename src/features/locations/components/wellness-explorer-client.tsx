'use client';

import { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import WellnessMap from '@/components/map/wellness-map';
import { toast } from 'sonner';
import {
  IconSearch,
  IconMapPin,
  IconPhone,
  IconWorld,
  IconClock,
  IconBarbell,
  IconTools,
  IconSalad,
  IconBike,
  IconChevronRight
} from '@tabler/icons-react';

interface Location {
  id: string;
  name: string;
  description: string | null;
  address: string;
  latitude: number;
  longitude: number;
  contactNumber: string | null;
  website: string | null;
  imageUrl: string | null;
  amenities?: string[];
  pricing?: any;
  type?: string;
  deliveryEnabled?: boolean;
  deliveryDetails?: string | null;
  menuHighlights?: any;
  openingHours?: any;
  isActive: boolean;
}

export function WellnessExplorerClient() {
  const searchParams = useSearchParams();
  const initialType = searchParams.get('type') || 'all';

  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>(initialType.toUpperCase()); // ALL, GYM, CAFE, RESTAURANT, JUICE_BAR
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [selectedLoc, setSelectedLoc] = useState<Location | null>(null);

  const [userGymId, setUserGymId] = useState<string | null>(null);
  const [userFoodProviderId, setUserFoodProviderId] = useState<string | null>(null);

  // Fetch selections on load
  useEffect(() => {
    fetch('/api/user/select-wellness')
      .then((res) => res.json())
      .then((data) => {
        if (data.profile) {
          setUserGymId(data.profile.selectedGymId);
          setUserFoodProviderId(data.profile.selectedFoodProviderId);
        }
      })
      .catch((err) => console.error('Error fetching selections:', err));
  }, []);

  const handleSelectLocation = async (loc: Location) => {
    const isGym = !loc.type;
    const nextGymId = isGym ? (userGymId === loc.id ? null : loc.id) : userGymId;
    const nextFoodId = !isGym
      ? userFoodProviderId === loc.id
        ? null
        : loc.id
      : userFoodProviderId;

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
      const data = await res.json();
      if (data.success) {
        if (isGym) {
          setUserGymId(nextGymId);
          toast.success(
            nextGymId ? `🎉 Selected ${loc.name} as your Gym!` : `Removed gym selection.`
          );
        } else {
          setUserFoodProviderId(nextFoodId);
          toast.success(
            nextFoodId ? `🎉 Selected ${loc.name} as your Cafe!` : `Removed cafe selection.`
          );
        }
      }
    } catch (err: any) {
      toast.error(err.message || 'Error updating selection');
    }
  };

  // Fetch all locations
  useEffect(() => {
    const fetchLocations = async () => {
      setLoading(true);
      try {
        const [gymsRes, foodsRes] = await Promise.all([
          fetch('/api/locations/gyms'),
          fetch('/api/locations/food-providers')
        ]);
        if (!gymsRes.ok || !foodsRes.ok) throw new Error('Failed to load explorer data');
        const gyms = await gymsRes.json();
        const foods = await foodsRes.json();

        // Standardize the listing
        const combined = [
          ...gyms.map((g: any) => ({ ...g, type: undefined })), // Gyms do not have 'type' field, used to identify
          ...foods
        ];
        setLocations(combined);
      } catch (err) {
        console.error('[EXPLORER_LOAD_ERROR]', err);
      } finally {
        setLoading(false);
      }
    };

    fetchLocations();
  }, []);

  // Update tab if query parameter changes
  useEffect(() => {
    const typeParam = searchParams.get('type');
    if (typeParam) {
      setCategoryFilter(typeParam.toUpperCase());
    }
  }, [searchParams]);

  // Filtered Locations list in sidebar
  const filteredList = useMemo(() => {
    return locations.filter((loc) => {
      // 1. Filter by category
      if (categoryFilter === 'GYM' && loc.type) return false;
      if (categoryFilter === 'CAFE' && loc.type !== 'CAFE') return false;
      if (categoryFilter === 'RESTAURANT' && loc.type !== 'RESTAURANT') return false;
      if (categoryFilter === 'JUICE_BAR' && loc.type !== 'JUICE_BAR') return false;
      if (categoryFilter === 'HEALTH_STORE' && loc.type !== 'HEALTH_STORE') return false;
      if (categoryFilter === 'FOOD' && !loc.type) return false; // Food providers only

      // 2. Filter by search query
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchesName = loc.name.toLowerCase().includes(query);
        const matchesAddress = loc.address.toLowerCase().includes(query);
        const matchesDesc = loc.description?.toLowerCase().includes(query);
        const matchesAmenity = loc.amenities?.some((am) => am.toLowerCase().includes(query));

        return matchesName || matchesAddress || matchesDesc || matchesAmenity;
      }

      return true;
    });
  }, [locations, categoryFilter, search]);

  const handleCardClick = (loc: Location) => {
    setFocusedId(loc.id);
  };

  return (
    <div className='flex flex-col lg:flex-row h-[calc(100vh-var(--header-height)-12px)] overflow-hidden gap-4 -mx-4 -my-3'>
      {/* Sidebar - Search and Directory list */}
      <div className='w-full lg:w-[420px] shrink-0 bg-card border-r border-border flex flex-col h-full z-20'>
        <div className='p-4 border-b border-border space-y-4'>
          <div>
            <h1 className='text-xl font-bold tracking-tight bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent'>
              Wellness Explorer
            </h1>
            <p className='text-xs text-muted-foreground mt-0.5'>
              Locate premium gyms and healthy cafes on map
            </p>
          </div>

          {/* Search bar */}
          <div className='relative flex items-center bg-muted/50 rounded-xl border border-border px-3.5 py-2'>
            <IconSearch className='h-4.5 w-4.5 text-muted-foreground mr-2' />
            <Input
              placeholder='Search names, addresses, or amenities...'
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className='border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 px-0 h-6 text-sm placeholder:text-muted-foreground'
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className='text-muted-foreground hover:text-foreground text-xs font-semibold'
              >
                Clear
              </button>
            )}
          </div>

          {/* Category Tabs filter */}
          <div className='overflow-x-auto pb-1 -mx-2 px-2 scrollbar-thin'>
            <div className='flex gap-1.5 min-w-max'>
              {[
                { value: 'ALL', label: 'All Places' },
                { value: 'GYM', label: 'Gyms' },
                { value: 'FOOD', label: 'Healthy Foods' },
                { value: 'CAFE', label: 'Cafes' },
                { value: 'JUICE_BAR', label: 'Juice Bars' }
              ].map((tab) => (
                <Button
                  key={tab.value}
                  size='sm'
                  variant={categoryFilter === tab.value ? 'default' : 'outline'}
                  onClick={() => {
                    setCategoryFilter(tab.value);
                    setFocusedId(null);
                  }}
                  className={`rounded-full px-4 text-xs font-medium ${
                    categoryFilter === tab.value
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'border-border text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.value === 'GYM' && <IconBarbell className='w-3.5 h-3.5 mr-1 inline' />}
                  {tab.value === 'FOOD' && <IconSalad className='w-3.5 h-3.5 mr-1 inline' />}
                  {tab.label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Scrollable Results list */}
        <ScrollArea className='flex-1 p-4'>
          {loading ? (
            <div className='flex flex-col items-center justify-center py-20 gap-3'>
              <div className='w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin' />
              <p className='text-xs text-muted-foreground'>Searching directories...</p>
            </div>
          ) : filteredList.length === 0 ? (
            <div className='text-center py-20 text-muted-foreground'>
              <p className='text-sm font-semibold'>No wellness spots match your filter.</p>
              <p className='text-xs mt-1'>Try relaxing your search terms.</p>
            </div>
          ) : (
            <div className='space-y-3 pb-6'>
              {filteredList.map((loc) => {
                const isGym = !loc.type;
                const isSelected = focusedId === loc.id;

                return (
                  <Card
                    key={loc.id}
                    onClick={() => handleCardClick(loc)}
                    className={`cursor-pointer transition-all duration-300 border bg-card/60 hover:bg-muted/30 ${
                      isSelected
                        ? 'border-primary shadow-md bg-muted/40 translate-x-1'
                        : 'border-border/60'
                    }`}
                  >
                    <CardContent className='p-3.5 space-y-2.5'>
                      <div className='flex items-start justify-between gap-2'>
                        <div className='space-y-0.5'>
                          <h3 className='font-bold text-sm text-foreground leading-tight hover:text-primary transition-colors'>
                            {loc.name}
                          </h3>
                          <p className='text-xs text-muted-foreground line-clamp-1 flex items-center gap-0.5'>
                            <IconMapPin size={12} className='shrink-0 text-primary' /> {loc.address}
                          </p>
                        </div>
                        <Badge
                          variant='secondary'
                          className={`text-[9px] font-bold uppercase shrink-0 px-2 py-0.5 rounded-full ${
                            isGym
                              ? 'bg-indigo-500/10 text-indigo-500 border border-indigo-500/20'
                              : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                          }`}
                        >
                          {isGym ? 'GYM' : loc.type}
                        </Badge>
                      </div>

                      {loc.description && (
                        <p className='text-[11px] text-muted-foreground line-clamp-2 leading-relaxed'>
                          {loc.description}
                        </p>
                      )}

                      {/* Info details row */}
                      <div className='flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-border/40 text-[10px] text-muted-foreground'>
                        <span className='flex items-center gap-0.5'>
                          <IconClock size={11} />
                          {isGym ? loc.openingHours?.weekdays : loc.openingHours?.daily}
                        </span>

                        <Button
                          variant='ghost'
                          size='sm'
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedLoc(loc);
                          }}
                          className='h-6 text-[10px] text-primary hover:text-primary-hover font-semibold px-2 gap-0.5'
                        >
                          View Details <IconChevronRight size={10} />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Main Map Content - dynamic full height */}
      <div className='flex-1 h-full min-h-[350px] lg:min-h-0 relative z-10'>
        <WellnessMap
          locations={filteredList}
          focusedLocationId={focusedId}
          onLocationSelect={(loc) => setFocusedId(loc.id)}
          height='100%'
        />
      </div>

      {/* Detailed Info Modal */}
      <Dialog
        open={!!selectedLoc}
        onOpenChange={(open) => {
          if (!open) setSelectedLoc(null);
        }}
      >
        {selectedLoc && (
          <DialogContent className='max-w-lg bg-card border border-border text-foreground overflow-hidden'>
            <DialogHeader className='pb-3 border-b border-border'>
              <div className='flex items-center gap-2.5 mb-1.5'>
                <Badge
                  className={`text-[10px] font-bold uppercase ${
                    !selectedLoc.type
                      ? 'bg-indigo-500/10 text-indigo-500'
                      : 'bg-emerald-500/10 text-emerald-500'
                  }`}
                >
                  {!selectedLoc.type ? 'GYM' : selectedLoc.type}
                </Badge>
              </div>
              <DialogTitle className='text-xl font-bold'>{selectedLoc.name}</DialogTitle>
              <DialogDescription className='text-xs text-muted-foreground flex items-center gap-1 mt-1'>
                <IconMapPin size={13} className='text-primary' /> {selectedLoc.address}
              </DialogDescription>
            </DialogHeader>

            <div className='space-y-4 py-3 max-h-[60vh] overflow-y-auto pr-1'>
              {/* Image Banner */}
              {selectedLoc.imageUrl && (
                <div className='relative h-44 w-full rounded-xl overflow-hidden border border-border'>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedLoc.imageUrl}
                    alt={selectedLoc.name}
                    className='object-cover w-full h-full'
                  />
                </div>
              )}

              {/* Description */}
              <div className='space-y-1'>
                <h4 className='text-xs font-bold uppercase tracking-wider text-muted-foreground'>
                  About
                </h4>
                <p className='text-sm leading-relaxed text-muted-foreground'>
                  {selectedLoc.description || 'No detailed description available.'}
                </p>
              </div>

              {/* Specific info rows */}
              <div className='grid grid-cols-2 gap-3 text-xs bg-muted/30 border border-border/80 p-3 rounded-xl'>
                <div className='space-y-0.5'>
                  <span className='text-muted-foreground block text-[10px] uppercase font-semibold'>
                    Opening Hours
                  </span>
                  <span className='font-medium flex items-center gap-1'>
                    <IconClock size={13} className='text-primary' />
                    {!selectedLoc.type ? (
                      <div>
                        <div className='text-[11px]'>
                          Mon-Fri: {selectedLoc.openingHours?.weekdays}
                        </div>
                        <div className='text-[11px]'>
                          Sat-Sun: {selectedLoc.openingHours?.weekends}
                        </div>
                      </div>
                    ) : (
                      selectedLoc.openingHours?.daily
                    )}
                  </span>
                </div>
                <div className='space-y-0.5'>
                  <span className='text-muted-foreground block text-[10px] uppercase font-semibold'>
                    Contact Info
                  </span>
                  {selectedLoc.contactNumber && (
                    <span className='font-medium flex items-center gap-1 mb-1'>
                      <IconPhone size={13} className='text-primary' /> {selectedLoc.contactNumber}
                    </span>
                  )}
                  {selectedLoc.website && (
                    <a
                      href={selectedLoc.website}
                      target='_blank'
                      rel='noreferrer'
                      className='text-indigo-500 hover:underline flex items-center gap-1 font-medium'
                    >
                      <IconWorld size={13} /> Open Website
                    </a>
                  )}
                </div>
              </div>

              {/* Gym-specific section: Amenities & Pricing */}
              {!selectedLoc.type && (
                <>
                  {selectedLoc.amenities && selectedLoc.amenities.length > 0 && (
                    <div className='space-y-1.5'>
                      <h4 className='text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1'>
                        <IconTools size={14} /> Available Amenities
                      </h4>
                      <div className='flex flex-wrap gap-1.5'>
                        {selectedLoc.amenities.map((am) => (
                          <Badge
                            key={am}
                            variant='secondary'
                            className='bg-indigo-500/10 text-indigo-500 border border-indigo-500/10 text-xs px-2.5 py-0.5'
                          >
                            {am}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedLoc.pricing && selectedLoc.pricing.length > 0 && (
                    <div className='space-y-1.5'>
                      <h4 className='text-xs font-bold uppercase tracking-wider text-muted-foreground'>
                        Membership Pricing
                      </h4>
                      <div className='grid grid-cols-2 gap-2'>
                        {selectedLoc.pricing.map((pr: any, idx: number) => (
                          <div
                            key={idx}
                            className='flex justify-between items-center p-2 rounded-lg border border-border bg-card'
                          >
                            <span className='text-xs font-medium text-muted-foreground'>
                              {pr.period}
                            </span>
                            <span className='text-xs font-bold text-indigo-500'>{pr.price}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Food-specific section: Delivery & Menu highlights */}
              {selectedLoc.type && (
                <>
                  <div className='space-y-1 bg-emerald-500/5 border border-emerald-500/10 p-3 rounded-xl text-xs'>
                    <span className='text-[10px] uppercase font-bold text-emerald-600 block'>
                      Delivery Services
                    </span>
                    {selectedLoc.deliveryEnabled ? (
                      <div className='space-y-0.5'>
                        <div className='font-semibold text-emerald-600'>✓ Delivery Available</div>
                        <p className='text-muted-foreground text-[11px]'>
                          {selectedLoc.deliveryDetails}
                        </p>
                      </div>
                    ) : (
                      <div className='text-muted-foreground'>
                        ✕ Delivery is not offered by this venue. Dine-in or take-out only.
                      </div>
                    )}
                  </div>

                  {selectedLoc.menuHighlights && selectedLoc.menuHighlights.length > 0 && (
                    <div className='space-y-1.5'>
                      <h4 className='text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1'>
                        <IconSalad size={14} /> Healthy Menu Highlights
                      </h4>
                      <div className='space-y-2'>
                        {selectedLoc.menuHighlights.map((dish: any, idx: number) => (
                          <div
                            key={idx}
                            className='p-2.5 rounded-lg border border-border bg-card space-y-1.5'
                          >
                            <div className='flex justify-between items-center'>
                              <span className='text-xs font-bold text-foreground'>{dish.name}</span>
                              <span className='text-xs font-semibold text-emerald-600'>
                                {dish.price}
                              </span>
                            </div>
                            <div className='flex items-center gap-4 text-[10px] text-muted-foreground font-medium'>
                              {dish.kcal && (
                                <span className='bg-muted px-1.5 py-0.5 rounded text-foreground'>
                                  {dish.kcal} kcal
                                </span>
                              )}
                              <span>
                                P: <strong className='text-foreground'>{dish.protein || 0}g</strong>
                              </span>
                              <span>
                                C: <strong className='text-foreground'>{dish.carbs || 0}g</strong>
                              </span>
                              <span>
                                F: <strong className='text-foreground'>{dish.fat || 0}g</strong>
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <DialogFooter className='pt-2 border-t border-border flex flex-col sm:flex-row gap-2'>
              <Button
                variant={
                  (
                    !selectedLoc.type
                      ? userGymId === selectedLoc.id
                      : userFoodProviderId === selectedLoc.id
                  )
                    ? 'destructive'
                    : 'default'
                }
                onClick={() => handleSelectLocation(selectedLoc)}
                className='flex-1 text-xs font-bold py-2'
              >
                {!selectedLoc.type
                  ? userGymId === selectedLoc.id
                    ? 'Unselect Gym'
                    : 'Select Gym'
                  : userFoodProviderId === selectedLoc.id
                    ? 'Unselect Cafe'
                    : 'Select Cafe'}
              </Button>
              <Button variant='outline' className='flex-1 text-xs font-bold py-2' asChild>
                <a href={`/dashboard/finder/${selectedLoc.id}`}>Know More</a>
              </Button>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${selectedLoc.latitude},${selectedLoc.longitude}`}
                target='_blank'
                rel='noreferrer'
                className='flex-1 text-center bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1.5 border border-border'
              >
                Directions
              </a>
              <Button
                variant='ghost'
                onClick={() => setSelectedLoc(null)}
                className='flex-1 text-xs py-2'
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
