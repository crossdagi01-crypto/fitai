'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  IconMapPin,
  IconPhone,
  IconWorld,
  IconPlus,
  IconTrash,
  IconClock,
  IconSalad,
  IconTools,
  IconLoader
} from '@tabler/icons-react';

interface PartnerPortalClientProps {
  initialProfile: any;
  role: 'GYM' | 'CAFE';
}

export default function PartnerPortalClient({ initialProfile, role }: PartnerPortalClientProps) {
  const [profile, setProfile] = useState(initialProfile);
  const [loading, setLoading] = useState(false);

  // Gym-specific state
  const [newAmenity, setNewAmenity] = useState('');
  const [newPricePeriod, setNewPricePeriod] = useState('');
  const [newPriceValue, setNewPriceValue] = useState('');

  // Cafe-specific state
  const [newDishName, setNewDishName] = useState('');
  const [newDishPrice, setNewDishPrice] = useState('');
  const [newDishKcal, setNewDishKcal] = useState('');
  const [newDishProtein, setNewDishProtein] = useState('');
  const [newDishCarbs, setNewDishCarbs] = useState('');
  const [newDishFat, setNewDishFat] = useState('');

  const handleFieldChange = (field: string, value: any) => {
    setProfile((prev: any) => ({ ...prev, [field]: value }));
  };

  // Amenities operations
  const handleAddAmenity = () => {
    if (!newAmenity.trim()) return;
    const current = profile.amenities || [];
    if (current.includes(newAmenity.trim())) {
      toast.error('Amenity already exists.');
      return;
    }
    handleFieldChange('amenities', [...current, newAmenity.trim()]);
    setNewAmenity('');
  };

  const handleRemoveAmenity = (index: number) => {
    const current = [...(profile.amenities || [])];
    current.splice(index, 1);
    handleFieldChange('amenities', current);
  };

  // Pricing operations
  const handleAddPrice = () => {
    if (!newPricePeriod.trim() || !newPriceValue.trim()) return;
    const current = Array.isArray(profile.pricing) ? profile.pricing : [];
    handleFieldChange('pricing', [
      ...current,
      { period: newPricePeriod.trim(), price: newPriceValue.trim() }
    ]);
    setNewPricePeriod('');
    setNewPriceValue('');
  };

  const handleRemovePrice = (index: number) => {
    const current = Array.isArray(profile.pricing) ? [...profile.pricing] : [];
    current.splice(index, 1);
    handleFieldChange('pricing', current);
  };

  // Dish operations
  const handleAddDish = () => {
    if (!newDishName.trim() || !newDishPrice.trim()) {
      toast.error('Dish name and price are required.');
      return;
    }
    const current = Array.isArray(profile.menuHighlights) ? profile.menuHighlights : [];
    const newDish = {
      name: newDishName.trim(),
      price: newDishPrice.trim(),
      kcal: newDishKcal ? Number(newDishKcal) : null,
      protein: newDishProtein ? Number(newDishProtein) : 0,
      carbs: newDishCarbs ? Number(newDishCarbs) : 0,
      fat: newDishFat ? Number(newDishFat) : 0
    };
    handleFieldChange('menuHighlights', [...current, newDish]);
    setNewDishName('');
    setNewDishPrice('');
    setNewDishKcal('');
    setNewDishProtein('');
    setNewDishCarbs('');
    setNewDishFat('');
  };

  const handleRemoveDish = (index: number) => {
    const current = Array.isArray(profile.menuHighlights) ? [...profile.menuHighlights] : [];
    current.splice(index, 1);
    handleFieldChange('menuHighlights', current);
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/locations/my-profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile)
      });
      const data = await res.json();
      if (data.success) {
        setProfile(data.profile);
        toast.success('🎉 Profile saved successfully!');
      } else {
        toast.error(data.error || 'Failed to save profile.');
      }
    } catch {
      toast.error('Network error. Failed to save.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='grid gap-6 lg:grid-cols-3 max-w-6xl mx-auto'>
      {/* Profile Overview Card */}
      <div className='lg:col-span-1 space-y-6'>
        <Card className='border-border bg-card/60 backdrop-blur-sm shadow-md'>
          <CardHeader className='pb-3'>
            <div className='h-24 w-24 rounded-2xl overflow-hidden border border-border/80 bg-muted/30 flex items-center justify-center text-3xl mb-4'>
              {role === 'GYM' ? '🏋️' : '🥗'}
            </div>
            <CardTitle className='text-xl font-bold leading-tight'>{profile.name}</CardTitle>
            <CardDescription className='text-xs flex items-center gap-1 mt-1'>
              <IconMapPin size={13} className='text-primary shrink-0' /> {profile.address}
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-4 pt-3 border-t border-border/40 text-sm'>
            <div className='space-y-1'>
              <span className='text-[10px] uppercase font-bold text-muted-foreground'>
                Coordinates
              </span>
              <p className='text-xs font-mono text-muted-foreground'>
                {profile.latitude.toFixed(5)}, {profile.longitude.toFixed(5)}
              </p>
            </div>
            <div className='space-y-1'>
              <span className='text-[10px] uppercase font-bold text-muted-foreground'>Status</span>
              <div>
                <Badge
                  variant={profile.isActive ? 'default' : 'secondary'}
                  className={
                    profile.isActive
                      ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                      : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                  }
                >
                  {profile.isActive ? 'Approved / Visible' : 'Pending Verification'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Editor Details Panels */}
      <div className='lg:col-span-2 space-y-6'>
        {/* Core Profile details */}
        <Card className='border-border bg-card/60 backdrop-blur-sm shadow-md'>
          <CardHeader>
            <CardTitle className='text-base font-bold'>Profile Details</CardTitle>
            <CardDescription className='text-xs'>
              Update your public contact info and descriptions
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-4'>
            <div className='space-y-1.5'>
              <label className='text-xs font-bold text-muted-foreground'>About Description</label>
              <Textarea
                placeholder='Write a brief intro about your business, philosophy, and specializations...'
                value={profile.description || ''}
                onChange={(e) => handleFieldChange('description', e.target.value)}
                className='min-h-24 bg-background/50 border-border text-sm'
              />
            </div>

            <div className='grid gap-4 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <label className='text-xs font-bold text-muted-foreground flex items-center gap-1'>
                  <IconPhone size={13} /> Phone Number
                </label>
                <Input
                  placeholder='+251-912-345678'
                  value={profile.contactNumber || ''}
                  onChange={(e) => handleFieldChange('contactNumber', e.target.value)}
                  className='bg-background/50 border-border text-sm'
                />
              </div>
              <div className='space-y-1.5'>
                <label className='text-xs font-bold text-muted-foreground flex items-center gap-1'>
                  <IconWorld size={13} /> Website URL
                </label>
                <Input
                  placeholder='https://mywebsite.com'
                  value={profile.website || ''}
                  onChange={(e) => handleFieldChange('website', e.target.value)}
                  className='bg-background/50 border-border text-sm'
                />
              </div>
            </div>

            <div className='space-y-1.5'>
              <label className='text-xs font-bold text-muted-foreground flex items-center gap-1'>
                <IconClock size={13} /> Opening Hours Description
              </label>
              <Input
                placeholder='e.g. Weekdays: 6AM - 10PM, Weekends: 8AM - 8PM'
                value={
                  typeof profile.openingHours === 'string'
                    ? profile.openingHours
                    : profile.openingHours?.daily || profile.openingHours?.weekdays || ''
                }
                onChange={(e) => handleFieldChange('openingHours', e.target.value)}
                className='bg-background/50 border-border text-sm'
              />
            </div>

            <div className='space-y-1.5'>
              <label className='text-xs font-bold text-muted-foreground'>Image Banner URL</label>
              <Input
                placeholder='https://images.unsplash.com/photo-...'
                value={profile.imageUrl || ''}
                onChange={(e) => handleFieldChange('imageUrl', e.target.value)}
                className='bg-background/50 border-border text-sm'
              />
            </div>
          </CardContent>
        </Card>

        {/* Offerings Edit Box (Gym amenities vs Cafe menuHighlights) */}
        {role === 'GYM' ? (
          <Card className='border-border bg-card/60 backdrop-blur-sm shadow-md'>
            <CardHeader>
              <CardTitle className='text-base font-bold flex items-center gap-1'>
                <IconTools size={16} /> Available Amenities & Materials
              </CardTitle>
              <CardDescription className='text-xs'>
                Add gym equipment and facilities available at your venue
              </CardDescription>
            </CardHeader>
            <CardContent className='space-y-6'>
              {/* Add amenity */}
              <div className='flex gap-2'>
                <Input
                  placeholder='e.g. Free Weights, Power Racks, Cable Crossover, Swimming Pool'
                  value={newAmenity}
                  onChange={(e) => setNewAmenity(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddAmenity();
                  }}
                  className='bg-background/50 border-border text-sm'
                />
                <Button onClick={handleAddAmenity} size='sm'>
                  <IconPlus size={16} />
                </Button>
              </div>

              {/* Badges List */}
              <div className='flex flex-wrap gap-2'>
                {(profile.amenities || []).map((am: string, index: number) => (
                  <Badge
                    key={index}
                    variant='secondary'
                    className='pr-1.5 bg-indigo-500/10 text-indigo-500 border border-indigo-500/10 text-xs py-1'
                  >
                    {am}
                    <button
                      onClick={() => handleRemoveAmenity(index)}
                      className='ml-1 text-indigo-500 hover:text-red-500 focus:outline-none'
                    >
                      ✕
                    </button>
                  </Badge>
                ))}
                {(profile.amenities || []).length === 0 && (
                  <p className='text-xs text-muted-foreground'>No amenities listed yet.</p>
                )}
              </div>

              {/* Pricing Packages list */}
              <div className='pt-6 border-t border-border/40 space-y-4'>
                <h4 className='text-sm font-bold'>Membership Pricing Plans</h4>
                <div className='grid gap-2 sm:grid-cols-3'>
                  <Input
                    placeholder='e.g. 1 Month, 1 Year'
                    value={newPricePeriod}
                    onChange={(e) => setNewPricePeriod(e.target.value)}
                    className='bg-background/50 border-border text-xs'
                  />
                  <Input
                    placeholder='e.g. 1,500 ETB, 12,000 ETB'
                    value={newPriceValue}
                    onChange={(e) => setNewPriceValue(e.target.value)}
                    className='bg-background/50 border-border text-xs'
                  />
                  <Button
                    onClick={handleAddPrice}
                    size='sm'
                    variant='outline'
                    className='text-xs h-9'
                  >
                    Add Plan
                  </Button>
                </div>

                <div className='space-y-2'>
                  {(Array.isArray(profile.pricing) ? profile.pricing : []).map(
                    (pr: any, index: number) => (
                      <div
                        key={index}
                        className='flex justify-between items-center p-2.5 rounded-xl border border-border bg-background/30 text-xs'
                      >
                        <span>{pr.period}</span>
                        <div className='flex items-center gap-3'>
                          <span className='font-bold text-indigo-500'>{pr.price}</span>
                          <button
                            onClick={() => handleRemovePrice(index)}
                            className='text-muted-foreground hover:text-red-500'
                          >
                            <IconTrash size={14} />
                          </button>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className='border-border bg-card/60 backdrop-blur-sm shadow-md'>
            <CardHeader>
              <CardTitle className='text-base font-bold flex items-center gap-1'>
                <IconSalad size={16} /> Healthy Menu Items
              </CardTitle>
              <CardDescription className='text-xs'>
                Add clean foods and highlights available on your menu including exact macros
              </CardDescription>
            </CardHeader>
            <CardContent className='space-y-6'>
              {/* Cafe delivery option */}
              <div className='flex items-center gap-4 bg-muted/20 p-3 rounded-xl border border-border text-xs'>
                <input
                  type='checkbox'
                  id='deliveryEnabled'
                  checked={profile.deliveryEnabled || false}
                  onChange={(e) => handleFieldChange('deliveryEnabled', e.target.checked)}
                  className='rounded border-border text-primary'
                />
                <div className='flex-1'>
                  <label
                    htmlFor='deliveryEnabled'
                    className='font-bold text-foreground cursor-pointer'
                  >
                    Enable Cafe Delivery Services
                  </label>
                  <Input
                    placeholder='Describe delivery scope, e.g. Free delivery within 3km, Delivery via DeliverAddis'
                    value={profile.deliveryDetails || ''}
                    onChange={(e) => handleFieldChange('deliveryDetails', e.target.value)}
                    disabled={!profile.deliveryEnabled}
                    className='mt-1.5 bg-background/50 border-border text-xs h-8'
                  />
                </div>
              </div>

              {/* Add dish form */}
              <div className='space-y-3 p-4 rounded-xl border border-border/80 bg-background/25'>
                <h4 className='text-xs uppercase font-bold text-muted-foreground'>
                  Add New Food Item
                </h4>
                <div className='grid gap-3 sm:grid-cols-2'>
                  <Input
                    placeholder='Dish Name (e.g. Avocado Quinoa Salad)'
                    value={newDishName}
                    onChange={(e) => setNewDishName(e.target.value)}
                    className='bg-background/50 border-border text-xs'
                  />
                  <Input
                    placeholder='Price (e.g. 350 ETB)'
                    value={newDishPrice}
                    onChange={(e) => setNewDishPrice(e.target.value)}
                    className='bg-background/50 border-border text-xs'
                  />
                </div>
                <div className='grid gap-2 grid-cols-4'>
                  <Input
                    placeholder='Kcal'
                    type='number'
                    value={newDishKcal}
                    onChange={(e) => setNewDishKcal(e.target.value)}
                    className='bg-background/50 border-border text-xs'
                  />
                  <Input
                    placeholder='Prot (g)'
                    type='number'
                    value={newDishProtein}
                    onChange={(e) => setNewDishProtein(e.target.value)}
                    className='bg-background/50 border-border text-xs'
                  />
                  <Input
                    placeholder='Carb (g)'
                    type='number'
                    value={newDishCarbs}
                    onChange={(e) => setNewDishCarbs(e.target.value)}
                    className='bg-background/50 border-border text-xs'
                  />
                  <Input
                    placeholder='Fat (g)'
                    type='number'
                    value={newDishFat}
                    onChange={(e) => setNewDishFat(e.target.value)}
                    className='bg-background/50 border-border text-xs'
                  />
                </div>
                <Button onClick={handleAddDish} size='sm' className='w-full text-xs'>
                  Add Food to Menu
                </Button>
              </div>

              {/* Dishes List */}
              <div className='space-y-2.5'>
                <h4 className='text-xs uppercase font-bold text-muted-foreground'>
                  Active Menu Items
                </h4>
                {(Array.isArray(profile.menuHighlights) ? profile.menuHighlights : []).map(
                  (dish: any, index: number) => (
                    <div
                      key={index}
                      className='p-3 rounded-xl border border-border bg-card flex justify-between items-center text-xs'
                    >
                      <div className='space-y-1'>
                        <div className='flex items-center gap-2'>
                          <span className='font-bold text-foreground'>{dish.name}</span>
                          <span className='text-emerald-500 font-semibold'>{dish.price}</span>
                        </div>
                        <div className='flex gap-3 text-[10px] text-muted-foreground'>
                          {dish.kcal && <span>{dish.kcal} kcal</span>}
                          <span>
                            P: <strong>{dish.protein || 0}g</strong>
                          </span>
                          <span>
                            C: <strong>{dish.carbs || 0}g</strong>
                          </span>
                          <span>
                            F: <strong>{dish.fat || 0}g</strong>
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemoveDish(index)}
                        className='text-muted-foreground hover:text-red-500'
                      >
                        <IconTrash size={14} />
                      </button>
                    </div>
                  )
                )}
                {(Array.isArray(profile.menuHighlights) ? profile.menuHighlights : []).length ===
                  0 && (
                  <p className='text-xs text-muted-foreground text-center py-6'>
                    No foods added to menu yet.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Save Button */}
        <div className='flex justify-end gap-3'>
          <Button onClick={handleSaveProfile} disabled={loading} className='px-8 shadow-md'>
            {loading && <IconLoader className='mr-1 h-4 w-4 animate-spin' />}
            Save Dashboard Changes
          </Button>
        </div>
      </div>
    </div>
  );
}
