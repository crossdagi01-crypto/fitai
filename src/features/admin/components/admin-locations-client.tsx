'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { toast } from 'sonner';
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconSearch,
  IconLoader,
  IconMapPin,
  IconBarbell,
  IconSalad,
  IconPhone,
  IconWorld,
  IconClock,
  IconShieldCheck
} from '@tabler/icons-react';

interface Gym {
  id: string;
  name: string;
  description: string | null;
  address: string;
  latitude: number;
  longitude: number;
  contactNumber: string | null;
  website: string | null;
  imageUrl: string | null;
  amenities: string[];
  pricing: any; // [{ period, price }]
  openingHours: any; // { weekdays, weekends }
  isActive: boolean;
  createdAt: string;
  averageRating?: number;
  totalReviews?: number;
}

interface FoodProvider {
  id: string;
  name: string;
  description: string | null;
  address: string;
  latitude: number;
  longitude: number;
  contactNumber: string | null;
  website: string | null;
  imageUrl: string | null;
  type: string; // RESTAURANT, CAFE, JUICE_BAR, HEALTH_STORE
  deliveryEnabled: boolean;
  deliveryDetails: string | null;
  menuHighlights: any; // [{ name, price, kcal, protein, carbs, fat }]
  openingHours: any; // { daily }
  isActive: boolean;
  createdAt: string;
  averageRating?: number;
  totalReviews?: number;
}

export function AdminLocationsClient() {
  const [activeTab, setActiveTab] = useState<'gyms' | 'foods'>('gyms');
  const [gyms, setGyms] = useState<Gym[]>([]);
  const [foods, setFoods] = useState<FoodProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Dialog Controls
  const [gymOpen, setGymOpen] = useState(false);
  const [foodOpen, setFoodOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    type: 'gym' | 'food';
    name: string;
  } | null>(null);
  const [approveOpen, setApproveOpen] = useState(false);
  const [approveTarget, setApproveTarget] = useState<{
    id: string;
    type: 'GYM' | 'CAFE';
    name: string;
  } | null>(null);
  const [initialEmail, setInitialEmail] = useState('');
  const [initialPassword, setInitialPassword] = useState('');

  // --- Gym Form States ---
  const [selectedGym, setSelectedGym] = useState<Gym | null>(null);
  const [gymName, setGymName] = useState('');
  const [gymDesc, setGymDesc] = useState('');
  const [gymAddress, setGymAddress] = useState('');
  const [gymLat, setGymLat] = useState<number>(9.03);
  const [gymLng, setGymLng] = useState<number>(38.74);
  const [gymPhone, setGymPhone] = useState('');
  const [gymWeb, setGymWeb] = useState('');
  const [gymImg, setGymImg] = useState('');
  const [gymActive, setGymActive] = useState(true);

  // Amenities list tags helper
  const [gymAmenities, setGymAmenities] = useState<string[]>([]);
  const [newAmenity, setNewAmenity] = useState('');

  // Pricing list helper
  const [gymPricing, setGymPricing] = useState<{ period: string; price: string }[]>([]);
  const [newPeriod, setNewPeriod] = useState('');
  const [newPrice, setNewPrice] = useState('');

  // Opening Hours
  const [gymHoursWeekdays, setGymHoursWeekdays] = useState('6:00 AM - 10:00 PM');
  const [gymHoursWeekends, setGymHoursWeekends] = useState('8:00 AM - 8:00 PM');

  // --- Food Provider Form States ---
  const [selectedFood, setSelectedFood] = useState<FoodProvider | null>(null);
  const [foodName, setFoodName] = useState('');
  const [foodDesc, setFoodDesc] = useState('');
  const [foodAddress, setFoodAddress] = useState('');
  const [foodLat, setFoodLat] = useState<number>(9.03);
  const [foodLng, setFoodLng] = useState<number>(38.74);
  const [foodPhone, setFoodPhone] = useState('');
  const [foodWeb, setFoodWeb] = useState('');
  const [foodImg, setFoodImg] = useState('');
  const [foodType, setFoodType] = useState('RESTAURANT');
  const [foodDelivery, setFoodDelivery] = useState(false);
  const [foodDeliveryDetails, setFoodDeliveryDetails] = useState('');
  const [foodActive, setFoodActive] = useState(true);
  const [foodHoursDaily, setFoodHoursDaily] = useState('8:00 AM - 9:00 PM');

  // Menu Highlights helper
  const [menuHighlights, setMenuHighlights] = useState<
    { name: string; price: string; kcal?: number; protein?: number; carbs?: number; fat?: number }[]
  >([]);
  const [dishName, setDishName] = useState('');
  const [dishPrice, setDishPrice] = useState('');
  const [dishKcal, setDishKcal] = useState('');
  const [dishProt, setDishProt] = useState('');
  const [dishCarb, setDishCarb] = useState('');
  const [dishFat, setDishFat] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [gymsRes, foodsRes] = await Promise.all([
        fetch('/api/admin/locations/gyms'),
        fetch('/api/admin/locations/food-providers')
      ]);

      if (!gymsRes.ok || !foodsRes.ok) throw new Error('Failed to fetch directories');

      const gymsData = await gymsRes.json();
      const foodsData = await foodsRes.json();
      setGyms(gymsData);
      setFoods(foodsData);
    } catch (err: any) {
      toast.error(err.message || 'Error fetching location configurations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // --- Gym Resets & Actions ---
  const resetGymForm = () => {
    setSelectedGym(null);
    setGymName('');
    setGymDesc('');
    setGymAddress('');
    setGymLat(9.03);
    setGymLng(38.74);
    setGymPhone('');
    setGymWeb('');
    setGymImg('');
    setGymAmenities([]);
    setGymPricing([]);
    setGymActive(true);
    setGymHoursWeekdays('6:00 AM - 10:00 PM');
    setGymHoursWeekends('8:00 AM - 8:00 PM');
  };

  const openEditGym = (gym: Gym) => {
    setSelectedGym(gym);
    setGymName(gym.name);
    setGymDesc(gym.description || '');
    setGymAddress(gym.address);
    setGymLat(gym.latitude);
    setGymLng(gym.longitude);
    setGymPhone(gym.contactNumber || '');
    setGymWeb(gym.website || '');
    setGymImg(gym.imageUrl || '');
    setGymAmenities(gym.amenities || []);
    setGymPricing(gym.pricing || []);
    setGymActive(gym.isActive);
    setGymHoursWeekdays(gym.openingHours?.weekdays || '6:00 AM - 10:00 PM');
    setGymHoursWeekends(gym.openingHours?.weekends || '8:00 AM - 8:00 PM');
    setGymOpen(true);
  };

  const handleAddAmenity = () => {
    if (newAmenity.trim() && !gymAmenities.includes(newAmenity.trim())) {
      setGymAmenities([...gymAmenities, newAmenity.trim()]);
      setNewAmenity('');
    }
  };

  const handleRemoveAmenity = (index: number) => {
    setGymAmenities(gymAmenities.filter((_, i) => i !== index));
  };

  const handleAddPricing = () => {
    if (newPeriod.trim() && newPrice.trim()) {
      setGymPricing([...gymPricing, { period: newPeriod.trim(), price: newPrice.trim() }]);
      setNewPeriod('');
      setNewPrice('');
    }
  };

  const handleRemovePricing = (index: number) => {
    setGymPricing(gymPricing.filter((_, i) => i !== index));
  };

  const handleSaveGym = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gymName.trim() || !gymAddress.trim()) {
      toast.error('Gym Name and Address are required');
      return;
    }

    setSubmitting(true);
    const bodyData = {
      name: gymName,
      description: gymDesc || null,
      address: gymAddress,
      latitude: gymLat,
      longitude: gymLng,
      contactNumber: gymPhone || null,
      website: gymWeb || null,
      imageUrl: gymImg || null,
      amenities: gymAmenities,
      pricing: gymPricing,
      openingHours: { weekdays: gymHoursWeekdays, weekends: gymHoursWeekends },
      isActive: gymActive
    };

    try {
      const url = selectedGym
        ? `/api/admin/locations/gyms/${selectedGym.id}`
        : '/api/admin/locations/gyms';
      const method = selectedGym ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to save gym details');
      }

      toast.success(selectedGym ? 'Gym updated successfully' : 'Gym added successfully');
      setGymOpen(false);
      resetGymForm();
      fetchData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // --- Food Resets & Actions ---
  const resetFoodForm = () => {
    setSelectedFood(null);
    setFoodName('');
    setFoodDesc('');
    setFoodAddress('');
    setFoodLat(9.03);
    setFoodLng(38.74);
    setFoodPhone('');
    setFoodWeb('');
    setFoodImg('');
    setFoodType('RESTAURANT');
    setFoodDelivery(false);
    setFoodDeliveryDetails('');
    setMenuHighlights([]);
    setFoodActive(true);
    setFoodHoursDaily('8:00 AM - 9:00 PM');
  };

  const openEditFood = (food: FoodProvider) => {
    setSelectedFood(food);
    setFoodName(food.name);
    setFoodDesc(food.description || '');
    setFoodAddress(food.address);
    setFoodLat(food.latitude);
    setFoodLng(food.longitude);
    setFoodPhone(food.contactNumber || '');
    setFoodWeb(food.website || '');
    setFoodImg(food.imageUrl || '');
    setFoodType(food.type);
    setFoodDelivery(food.deliveryEnabled);
    setFoodDeliveryDetails(food.deliveryDetails || '');
    setMenuHighlights(food.menuHighlights || []);
    setFoodActive(food.isActive);
    setFoodHoursDaily(food.openingHours?.daily || '8:00 AM - 9:00 PM');
    setFoodOpen(true);
  };

  const handleAddDish = () => {
    if (dishName.trim() && dishPrice.trim()) {
      setMenuHighlights([
        ...menuHighlights,
        {
          name: dishName.trim(),
          price: dishPrice.trim(),
          kcal: dishKcal ? parseInt(dishKcal) : undefined,
          protein: dishProt ? parseFloat(dishProt) : undefined,
          carbs: dishCarb ? parseFloat(dishCarb) : undefined,
          fat: dishFat ? parseFloat(dishFat) : undefined
        }
      ]);
      setDishName('');
      setDishPrice('');
      setDishKcal('');
      setDishProt('');
      setDishCarb('');
      setDishFat('');
    }
  };

  const handleRemoveDish = (index: number) => {
    setMenuHighlights(menuHighlights.filter((_, i) => i !== index));
  };

  const handleSaveFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodName.trim() || !foodAddress.trim()) {
      toast.error('Provider Name and Address are required');
      return;
    }

    setSubmitting(true);
    const bodyData = {
      name: foodName,
      description: foodDesc || null,
      address: foodAddress,
      latitude: foodLat,
      longitude: foodLng,
      contactNumber: foodPhone || null,
      website: foodWeb || null,
      imageUrl: foodImg || null,
      type: foodType,
      deliveryEnabled: foodDelivery,
      deliveryDetails: foodDeliveryDetails || null,
      menuHighlights,
      openingHours: { daily: foodHoursDaily },
      isActive: foodActive
    };

    try {
      const url = selectedFood
        ? `/api/admin/locations/food-providers/${selectedFood.id}`
        : '/api/admin/locations/food-providers';
      const method = selectedFood ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to save food provider');
      }

      toast.success(
        selectedFood ? 'Food provider updated successfully' : 'Food provider added successfully'
      );
      setFoodOpen(false);
      resetFoodForm();
      fetchData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // --- Deletion Handler ---
  const triggerDelete = (id: string, type: 'gym' | 'food', name: string) => {
    setDeleteTarget({ id, type, name });
    setDeleteOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);

    try {
      const url =
        deleteTarget.type === 'gym'
          ? `/api/admin/locations/gyms/${deleteTarget.id}`
          : `/api/admin/locations/food-providers/${deleteTarget.id}`;

      const res = await fetch(url, { method: 'DELETE' });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to delete directory entry');
      }

      toast.success(
        `${deleteTarget.type === 'gym' ? 'Gym' : 'Food provider'} deleted successfully`
      );
      setDeleteOpen(false);
      setDeleteTarget(null);
      fetchData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveTarget || !initialEmail || !initialPassword) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/locations/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId: approveTarget.id,
          type: approveTarget.type,
          initialEmail,
          initialPassword
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to approve location');
      }

      toast.success(
        `${approveTarget.type === 'GYM' ? 'Gym' : 'Cafe'} approved and partner account created successfully!`
      );
      setApproveOpen(false);
      setApproveTarget(null);
      setInitialEmail('');
      setInitialPassword('');
      fetchData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Filters
  const filteredGyms = gyms.filter(
    (g) =>
      g.name.toLowerCase().includes(search.toLowerCase()) ||
      g.address.toLowerCase().includes(search.toLowerCase())
  );
  const filteredFoods = foods.filter(
    (f) =>
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.address.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
        <div>
          <h1 className='text-2xl font-bold tracking-tight text-foreground'>Locations Directory</h1>
          <p className='text-sm text-muted-foreground mt-1'>
            Manage gyms, fitness hubs, healthy eating restaurants, and wellness cafes integrated in
            discovery maps.
          </p>
        </div>

        <div className='flex items-center gap-2'>
          {activeTab === 'gyms' ? (
            <Dialog
              open={gymOpen}
              onOpenChange={(open) => {
                setGymOpen(open);
                if (!open) resetGymForm();
              }}
            >
              <DialogTrigger asChild>
                <Button className='bg-indigo-600 hover:bg-indigo-500 text-white gap-2 shadow-lg shadow-indigo-950/20'>
                  <IconPlus className='h-4.5 w-4.5' />
                  Add Gym
                </Button>
              </DialogTrigger>
              <DialogContent className='max-w-2xl max-h-[85vh] overflow-y-auto bg-card border border-border text-foreground'>
                <DialogHeader>
                  <DialogTitle className='text-lg font-bold text-indigo-500'>
                    {selectedGym ? 'Edit Gym Details' : 'Add New Gym'}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSaveGym} className='space-y-4 py-2'>
                  <div className='grid grid-cols-2 gap-4'>
                    <div className='space-y-2'>
                      <Label htmlFor='gym-name'>Gym Name *</Label>
                      <Input
                        id='gym-name'
                        value={gymName}
                        onChange={(e) => setGymName(e.target.value)}
                        placeholder='e.g. Iron Paradise'
                        required
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label htmlFor='gym-phone'>Contact Phone</Label>
                      <Input
                        id='gym-phone'
                        value={gymPhone}
                        onChange={(e) => setGymPhone(e.target.value)}
                        placeholder='+251 9...'
                      />
                    </div>
                  </div>

                  <div className='space-y-2'>
                    <Label htmlFor='gym-address'>Address Location *</Label>
                    <Input
                      id='gym-address'
                      value={gymAddress}
                      onChange={(e) => setGymAddress(e.target.value)}
                      placeholder='Bole Road, Addis Ababa'
                      required
                    />
                  </div>

                  <div className='grid grid-cols-3 gap-4'>
                    <div className='space-y-2'>
                      <Label htmlFor='gym-lat'>Latitude *</Label>
                      <Input
                        id='gym-lat'
                        type='number'
                        step='any'
                        value={gymLat}
                        onChange={(e) => setGymLat(parseFloat(e.target.value))}
                        required
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label htmlFor='gym-lng'>Longitude *</Label>
                      <Input
                        id='gym-lng'
                        type='number'
                        step='any'
                        value={gymLng}
                        onChange={(e) => setGymLng(parseFloat(e.target.value))}
                        required
                      />
                    </div>
                    <div className='space-y-2 flex flex-col justify-end'>
                      <div className='flex items-center space-x-2 pb-2'>
                        <Checkbox
                          id='gym-active'
                          checked={gymActive}
                          onCheckedChange={(checked) => setGymActive(!!checked)}
                        />
                        <Label htmlFor='gym-active' className='cursor-pointer'>
                          Active / Visible
                        </Label>
                      </div>
                    </div>
                  </div>

                  <div className='space-y-2'>
                    <Label htmlFor='gym-desc'>Description</Label>
                    <Textarea
                      id='gym-desc'
                      value={gymDesc}
                      onChange={(e) => setGymDesc(e.target.value)}
                      placeholder='Provide information about the machinery, target customers, classes...'
                      className='min-h-[70px]'
                    />
                  </div>

                  <div className='grid grid-cols-2 gap-4'>
                    <div className='space-y-2'>
                      <Label htmlFor='gym-web'>Website URL</Label>
                      <Input
                        id='gym-web'
                        value={gymWeb}
                        onChange={(e) => setGymWeb(e.target.value)}
                        placeholder='https://...'
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label htmlFor='gym-img'>Image URL</Label>
                      <Input
                        id='gym-img'
                        value={gymImg}
                        onChange={(e) => setGymImg(e.target.value)}
                        placeholder='https://unsplash.com/...'
                      />
                    </div>
                  </div>

                  {/* Hours */}
                  <div className='grid grid-cols-2 gap-4'>
                    <div className='space-y-2'>
                      <Label htmlFor='gym-hours-wd'>Weekdays Hours</Label>
                      <Input
                        id='gym-hours-wd'
                        value={gymHoursWeekdays}
                        onChange={(e) => setGymHoursWeekdays(e.target.value)}
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label htmlFor='gym-hours-we'>Weekends Hours</Label>
                      <Input
                        id='gym-hours-we'
                        value={gymHoursWeekends}
                        onChange={(e) => setGymHoursWeekends(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Amenities Tags */}
                  <div className='space-y-2'>
                    <Label>Amenities Directory</Label>
                    <div className='flex gap-2'>
                      <Input
                        value={newAmenity}
                        onChange={(e) => setNewAmenity(e.target.value)}
                        placeholder='e.g. Swimming Pool'
                      />
                      <Button type='button' onClick={handleAddAmenity} variant='secondary'>
                        Add
                      </Button>
                    </div>
                    <div className='flex flex-wrap gap-1.5 mt-2'>
                      {gymAmenities.map((am, i) => (
                        <Badge
                          key={i}
                          variant='secondary'
                          className='flex items-center gap-1 bg-indigo-500/10 text-indigo-500 border border-indigo-500/20'
                        >
                          {am}
                          <button
                            type='button'
                            onClick={() => handleRemoveAmenity(i)}
                            className='hover:text-red-500 font-bold ml-1'
                          >
                            ×
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Pricing Schedule */}
                  <div className='space-y-2'>
                    <Label>Pricing Options</Label>
                    <div className='grid grid-cols-3 gap-2'>
                      <Input
                        value={newPeriod}
                        onChange={(e) => setNewPeriod(e.target.value)}
                        placeholder='Monthly / Annual'
                        className='col-span-1'
                      />
                      <Input
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                        placeholder='1500 ETB / $50'
                        className='col-span-1'
                      />
                      <Button
                        type='button'
                        onClick={handleAddPricing}
                        variant='secondary'
                        className='w-full col-span-1'
                      >
                        Add Price
                      </Button>
                    </div>
                    {gymPricing.length > 0 && (
                      <Table className='border border-border rounded-lg mt-2'>
                        <TableHeader>
                          <TableRow className='hover:bg-transparent'>
                            <TableHead className='py-2 text-[10px] font-bold'>
                              Billing Cycle
                            </TableHead>
                            <TableHead className='py-2 text-[10px] font-bold'>Cost</TableHead>
                            <TableHead className='py-2 text-right text-[10px] font-bold'></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {gymPricing.map((pr, idx) => (
                            <TableRow key={idx} className='hover:bg-transparent'>
                              <TableCell className='py-1.5 text-xs'>{pr.period}</TableCell>
                              <TableCell className='py-1.5 text-xs font-semibold'>
                                {pr.price}
                              </TableCell>
                              <TableCell className='py-1.5 text-right'>
                                <Button
                                  type='button'
                                  variant='ghost'
                                  size='icon'
                                  onClick={() => handleRemovePricing(idx)}
                                  className='h-6 w-6 text-red-500'
                                >
                                  ×
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </div>

                  <DialogFooter className='pt-4'>
                    <Button type='button' variant='outline' onClick={() => setGymOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      type='submit'
                      disabled={submitting}
                      className='bg-indigo-600 hover:bg-indigo-500 text-white'
                    >
                      {submitting && <IconLoader className='mr-2 h-4 w-4 animate-spin' />}
                      Save Gym
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          ) : (
            <Dialog
              open={foodOpen}
              onOpenChange={(open) => {
                setFoodOpen(open);
                if (!open) resetFoodForm();
              }}
            >
              <DialogTrigger asChild>
                <Button className='bg-emerald-600 hover:bg-emerald-500 text-white gap-2 shadow-lg shadow-emerald-950/20'>
                  <IconPlus className='h-4.5 w-4.5' />
                  Add Food Provider
                </Button>
              </DialogTrigger>
              <DialogContent className='max-w-2xl max-h-[85vh] overflow-y-auto bg-card border border-border text-foreground'>
                <DialogHeader>
                  <DialogTitle className='text-lg font-bold text-emerald-500'>
                    {selectedFood ? 'Edit Food Provider' : 'Add Food Provider'}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSaveFood} className='space-y-4 py-2'>
                  <div className='grid grid-cols-2 gap-4'>
                    <div className='space-y-2'>
                      <Label htmlFor='food-name'>Provider Name *</Label>
                      <Input
                        id='food-name'
                        value={foodName}
                        onChange={(e) => setFoodName(e.target.value)}
                        placeholder='e.g. Green Leaf Cafe'
                        required
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label htmlFor='food-type'>Food Establishment Type</Label>
                      <select
                        id='food-type'
                        value={foodType}
                        onChange={(e) => setFoodType(e.target.value)}
                        className='flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500'
                      >
                        <option value='RESTAURANT'>Restaurant</option>
                        <option value='CAFE'>Cafe / Espresso</option>
                        <option value='JUICE_BAR'>Juice & Smoothie Bar</option>
                        <option value='HEALTH_STORE'>Health & Grocery Store</option>
                      </select>
                    </div>
                  </div>

                  <div className='space-y-2'>
                    <Label htmlFor='food-address'>Address Location *</Label>
                    <Input
                      id='food-address'
                      value={foodAddress}
                      onChange={(e) => setFoodAddress(e.target.value)}
                      placeholder='Bole Atlas, Addis Ababa'
                      required
                    />
                  </div>

                  <div className='grid grid-cols-3 gap-4'>
                    <div className='space-y-2'>
                      <Label htmlFor='food-lat'>Latitude *</Label>
                      <Input
                        id='food-lat'
                        type='number'
                        step='any'
                        value={foodLat}
                        onChange={(e) => setFoodLat(parseFloat(e.target.value))}
                        required
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label htmlFor='food-lng'>Longitude *</Label>
                      <Input
                        id='food-lng'
                        type='number'
                        step='any'
                        value={foodLng}
                        onChange={(e) => setFoodLng(parseFloat(e.target.value))}
                        required
                      />
                    </div>
                    <div className='space-y-2 flex flex-col justify-end'>
                      <div className='flex items-center space-x-2 pb-2'>
                        <Checkbox
                          id='food-active'
                          checked={foodActive}
                          onCheckedChange={(checked) => setFoodActive(!!checked)}
                        />
                        <Label htmlFor='food-active' className='cursor-pointer'>
                          Active / Visible
                        </Label>
                      </div>
                    </div>
                  </div>

                  <div className='space-y-2'>
                    <Label htmlFor='food-desc'>Description</Label>
                    <Textarea
                      id='food-desc'
                      value={foodDesc}
                      onChange={(e) => setFoodDesc(e.target.value)}
                      placeholder='Brief summary of diet philosophies (low carb, keto, vegan)...'
                      className='min-h-[70px]'
                    />
                  </div>

                  <div className='grid grid-cols-2 gap-4'>
                    <div className='space-y-2'>
                      <Label htmlFor='food-web'>Website URL</Label>
                      <Input
                        id='food-web'
                        value={foodWeb}
                        onChange={(e) => setFoodWeb(e.target.value)}
                        placeholder='https://...'
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label htmlFor='food-img'>Image URL</Label>
                      <Input
                        id='food-img'
                        value={foodImg}
                        onChange={(e) => setFoodImg(e.target.value)}
                        placeholder='https://...'
                      />
                    </div>
                  </div>

                  <div className='grid grid-cols-2 gap-4'>
                    <div className='space-y-2'>
                      <Label htmlFor='food-phone'>Contact Phone</Label>
                      <Input
                        id='food-phone'
                        value={foodPhone}
                        onChange={(e) => setFoodPhone(e.target.value)}
                        placeholder='+251 9...'
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label htmlFor='food-hours'>Opening Hours (Daily)</Label>
                      <Input
                        id='food-hours'
                        value={foodHoursDaily}
                        onChange={(e) => setFoodHoursDaily(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Delivery Specifics */}
                  <div className='border border-border/80 bg-muted/20 p-3.5 rounded-xl space-y-3'>
                    <div className='flex items-center space-x-2'>
                      <Checkbox
                        id='food-delivery'
                        checked={foodDelivery}
                        onCheckedChange={(checked) => setFoodDelivery(!!checked)}
                      />
                      <Label htmlFor='food-delivery' className='font-semibold cursor-pointer'>
                        Delivery Available
                      </Label>
                    </div>
                    {foodDelivery && (
                      <div className='space-y-1.5 animate-fadeIn'>
                        <Label htmlFor='food-del-details' className='text-xs'>
                          Delivery Details / Fees
                        </Label>
                        <Input
                          id='food-del-details'
                          value={foodDeliveryDetails}
                          onChange={(e) => setFoodDeliveryDetails(e.target.value)}
                          placeholder='e.g. Free delivery within Bole, 80 ETB standard fee elsewhere.'
                        />
                      </div>
                    )}
                  </div>

                  {/* Menu Highlights List */}
                  <div className='space-y-2'>
                    <Label className='block mb-1'>Diet / Menu Highlights</Label>
                    <div className='grid grid-cols-6 gap-2 bg-muted/10 p-3 rounded-lg border border-border'>
                      <Input
                        value={dishName}
                        onChange={(e) => setDishName(e.target.value)}
                        placeholder='Dish Name'
                        className='col-span-2 text-xs'
                      />
                      <Input
                        value={dishPrice}
                        onChange={(e) => setDishPrice(e.target.value)}
                        placeholder='Price'
                        className='col-span-1 text-xs'
                      />
                      <Input
                        value={dishKcal}
                        type='number'
                        onChange={(e) => setDishKcal(e.target.value)}
                        placeholder='kcal'
                        className='col-span-1 text-xs'
                      />
                      <Input
                        value={dishProt}
                        type='number'
                        onChange={(e) => setDishProt(e.target.value)}
                        placeholder='P (g)'
                        className='col-span-1 text-xs'
                      />
                      <Button
                        type='button'
                        onClick={handleAddDish}
                        variant='secondary'
                        className='col-span-1 text-xs py-1 h-9'
                      >
                        Add
                      </Button>

                      <div className='col-span-6 grid grid-cols-2 gap-2 mt-1'>
                        <Input
                          value={dishCarb}
                          type='number'
                          onChange={(e) => setDishCarb(e.target.value)}
                          placeholder='Carbs (g)'
                          className='text-xs'
                        />
                        <Input
                          value={dishFat}
                          type='number'
                          onChange={(e) => setDishFat(e.target.value)}
                          placeholder='Fat (g)'
                          className='text-xs'
                        />
                      </div>
                    </div>

                    {menuHighlights.length > 0 && (
                      <Table className='border border-border rounded-lg mt-2'>
                        <TableHeader>
                          <TableRow className='hover:bg-transparent'>
                            <TableHead className='py-2 text-[10px] font-bold'>Dish Name</TableHead>
                            <TableHead className='py-2 text-[10px] font-bold text-center'>
                              Calories
                            </TableHead>
                            <TableHead className='py-2 text-[10px] font-bold text-center'>
                              Protein/C/F
                            </TableHead>
                            <TableHead className='py-2 text-[10px] font-bold'>Price</TableHead>
                            <TableHead className='py-2 text-right'></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {menuHighlights.map((dish, dIdx) => (
                            <TableRow key={dIdx} className='hover:bg-transparent'>
                              <TableCell className='py-1.5 text-xs font-semibold'>
                                {dish.name}
                              </TableCell>
                              <TableCell className='py-1.5 text-xs text-center'>
                                {dish.kcal ? `${dish.kcal} kcal` : '-'}
                              </TableCell>
                              <TableCell className='py-1.5 text-xs text-center text-muted-foreground'>
                                {dish.protein || 0}g / {dish.carbs || 0}g / {dish.fat || 0}g
                              </TableCell>
                              <TableCell className='py-1.5 text-xs'>{dish.price}</TableCell>
                              <TableCell className='py-1.5 text-right'>
                                <Button
                                  type='button'
                                  variant='ghost'
                                  size='icon'
                                  onClick={() => handleRemoveDish(dIdx)}
                                  className='h-6 w-6 text-red-500'
                                >
                                  ×
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </div>

                  <DialogFooter className='pt-4'>
                    <Button type='button' variant='outline' onClick={() => setFoodOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      type='submit'
                      disabled={submitting}
                      className='bg-emerald-600 hover:bg-emerald-500 text-white'
                    >
                      {submitting && <IconLoader className='mr-2 h-4 w-4 animate-spin' />}
                      Save Food Provider
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className='flex items-center space-x-2 bg-card border border-border p-3.5 rounded-xl shadow-sm'>
        <IconSearch className='h-5 w-5 text-muted-foreground' />
        <Input
          placeholder='Filter active directories by name or address...'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className='border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 px-1 text-sm placeholder:text-muted-foreground'
        />
      </div>

      {/* Tabs list */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => {
          setActiveTab(v as any);
          setSearch('');
        }}
        className='w-full'
      >
        <TabsList className='bg-muted p-1 rounded-xl w-[260px] mb-4'>
          <TabsTrigger
            value='gyms'
            className='flex items-center gap-1.5 py-2 rounded-lg text-sm w-1/2'
          >
            <IconBarbell size={16} /> Gyms Directory
          </TabsTrigger>
          <TabsTrigger
            value='foods'
            className='flex items-center gap-1.5 py-2 rounded-lg text-sm w-1/2'
          >
            <IconSalad size={16} /> Healthy Foods
          </TabsTrigger>
        </TabsList>

        <TabsContent value='gyms' className='outline-none mt-0'>
          <Card className='border-border bg-card overflow-hidden shadow-sm'>
            {loading ? (
              <div className='flex flex-col items-center justify-center py-16 gap-3'>
                <IconLoader className='h-8 w-8 animate-spin text-indigo-500' />
                <p className='text-sm text-muted-foreground'>Loading gyms records...</p>
              </div>
            ) : filteredGyms.length === 0 ? (
              <div className='text-center py-16'>
                <p className='text-muted-foreground text-sm font-medium'>
                  No gyms directories found.
                </p>
              </div>
            ) : (
              <div className='overflow-x-auto'>
                <Table>
                  <TableHeader className='bg-muted/30 border-b border-border'>
                    <TableRow className='hover:bg-transparent border-border'>
                      <TableHead className='font-semibold py-4'>Gym Name</TableHead>
                      <TableHead className='font-semibold'>Rating</TableHead>
                      <TableHead className='font-semibold'>Address Location</TableHead>
                      <TableHead className='font-semibold'>Contact Info</TableHead>
                      <TableHead className='font-semibold'>Amenities</TableHead>
                      <TableHead className='font-semibold'>Status</TableHead>
                      <TableHead className='font-semibold text-right pr-6'>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredGyms.map((g) => (
                      <TableRow
                        key={g.id}
                        className='border-b border-border hover:bg-muted/10 transition-colors'
                      >
                        <TableCell className='py-4 font-semibold text-foreground'>
                          {g.name}
                        </TableCell>
                        <TableCell className='text-xs font-bold text-amber-500'>
                          ⭐ {g.averageRating !== undefined ? g.averageRating.toFixed(1) : '5.0'}
                          <span className='text-[10px] text-muted-foreground font-normal ml-1'>
                            ({g.totalReviews || 0})
                          </span>
                        </TableCell>
                        <TableCell className='text-muted-foreground text-sm max-w-[200px] truncate'>
                          <span className='flex items-center gap-1'>
                            <IconMapPin size={14} className='text-indigo-500' /> {g.address}
                          </span>
                          <span className='block text-[10px] text-muted-foreground mt-0.5'>
                            ({g.latitude.toFixed(4)}, {g.longitude.toFixed(4)})
                          </span>
                        </TableCell>
                        <TableCell className='text-sm'>
                          {g.contactNumber && (
                            <div className='flex items-center gap-1'>
                              <IconPhone size={12} /> {g.contactNumber}
                            </div>
                          )}
                          {g.website && (
                            <div className='flex items-center gap-1 text-[11px] text-indigo-500'>
                              <IconWorld size={12} />{' '}
                              <a
                                href={g.website}
                                target='_blank'
                                rel='noreferrer'
                                className='underline'
                              >
                                {g.website.replace('https://', '')}
                              </a>
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className='flex flex-wrap gap-1 max-w-[200px]'>
                            {g.amenities.slice(0, 3).map((am) => (
                              <Badge
                                key={am}
                                variant='secondary'
                                className='bg-muted text-muted-foreground text-[9px] px-1 py-0'
                              >
                                {am}
                              </Badge>
                            ))}
                            {g.amenities.length > 3 && (
                              <span className='text-[9px] text-muted-foreground font-semibold'>
                                +{g.amenities.length - 3} more
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={
                              g.isActive
                                ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                : 'bg-muted text-muted-foreground border border-border'
                            }
                          >
                            {g.isActive ? 'ACTIVE' : 'INACTIVE'}
                          </Badge>
                        </TableCell>
                        <TableCell className='text-right pr-6'>
                          <div className='flex items-center justify-end gap-1.5'>
                            {!g.isActive && (
                              <Button
                                variant='outline'
                                size='sm'
                                onClick={() => {
                                  setApproveTarget({ id: g.id, type: 'GYM', name: g.name });
                                  setApproveOpen(true);
                                }}
                                className='h-8 px-2 bg-emerald-600 hover:bg-emerald-500 text-white border-0 gap-1 text-xs font-semibold'
                              >
                                <IconShieldCheck className='h-4 w-4' />
                                Verify
                              </Button>
                            )}
                            <Button
                              variant='ghost'
                              size='icon'
                              onClick={() => openEditGym(g)}
                              className='h-8 w-8 hover:bg-muted'
                            >
                              <IconEdit className='h-4 w-4 text-muted-foreground hover:text-foreground' />
                            </Button>
                            <Button
                              variant='ghost'
                              size='icon'
                              onClick={() => triggerDelete(g.id, 'gym', g.name)}
                              className='h-8 w-8 hover:bg-red-500/10'
                            >
                              <IconTrash className='h-4 w-4 text-red-500' />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value='foods' className='outline-none mt-0'>
          <Card className='border-border bg-card overflow-hidden shadow-sm'>
            {loading ? (
              <div className='flex flex-col items-center justify-center py-16 gap-3'>
                <IconLoader className='h-8 w-8 animate-spin text-emerald-500' />
                <p className='text-sm text-muted-foreground'>Loading food providers...</p>
              </div>
            ) : filteredFoods.length === 0 ? (
              <div className='text-center py-16'>
                <p className='text-muted-foreground text-sm font-medium'>
                  No food providers directories found.
                </p>
              </div>
            ) : (
              <div className='overflow-x-auto'>
                <Table>
                  <TableHeader className='bg-muted/30 border-b border-border'>
                    <TableRow className='hover:bg-transparent border-border'>
                      <TableHead className='font-semibold py-4'>Establishment Name</TableHead>
                      <TableHead className='font-semibold'>Rating</TableHead>
                      <TableHead className='font-semibold'>Type</TableHead>
                      <TableHead className='font-semibold'>Address Location</TableHead>
                      <TableHead className='font-semibold'>Delivery Availability</TableHead>
                      <TableHead className='font-semibold'>Status</TableHead>
                      <TableHead className='font-semibold text-right pr-6'>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredFoods.map((f) => (
                      <TableRow
                        key={f.id}
                        className='border-b border-border hover:bg-muted/10 transition-colors'
                      >
                        <TableCell className='py-4 font-semibold text-foreground'>
                          {f.name}
                        </TableCell>
                        <TableCell className='text-xs font-bold text-amber-500'>
                          ⭐ {f.averageRating !== undefined ? f.averageRating.toFixed(1) : '5.0'}
                          <span className='text-[10px] text-muted-foreground font-normal ml-1'>
                            ({f.totalReviews || 0})
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant='secondary'
                            className='bg-emerald-500/10 text-emerald-500 text-[10px] font-bold uppercase tracking-wider'
                          >
                            {f.type}
                          </Badge>
                        </TableCell>
                        <TableCell className='text-muted-foreground text-sm max-w-[200px] truncate'>
                          <span className='flex items-center gap-1'>
                            <IconMapPin size={14} className='text-emerald-500' /> {f.address}
                          </span>
                          <span className='block text-[10px] text-muted-foreground mt-0.5'>
                            ({f.latitude.toFixed(4)}, {f.longitude.toFixed(4)})
                          </span>
                        </TableCell>
                        <TableCell className='text-xs'>
                          {f.deliveryEnabled ? (
                            <div className='text-emerald-600 font-semibold flex flex-col gap-0.5'>
                              <span>✓ Enabled</span>
                              {f.deliveryDetails && (
                                <span className='text-[10px] text-muted-foreground font-normal line-clamp-1'>
                                  {f.deliveryDetails}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className='text-muted-foreground'>✕ No Delivery</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={
                              f.isActive
                                ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                : 'bg-muted text-muted-foreground border border-border'
                            }
                          >
                            {f.isActive ? 'ACTIVE' : 'INACTIVE'}
                          </Badge>
                        </TableCell>
                        <TableCell className='text-right pr-6'>
                          <div className='flex items-center justify-end gap-1.5'>
                            {!f.isActive && (
                              <Button
                                variant='outline'
                                size='sm'
                                onClick={() => {
                                  setApproveTarget({ id: f.id, type: 'CAFE', name: f.name });
                                  setApproveOpen(true);
                                }}
                                className='h-8 px-2 bg-emerald-600 hover:bg-emerald-500 text-white border-0 gap-1 text-xs font-semibold'
                              >
                                <IconShieldCheck className='h-4 w-4' />
                                Verify
                              </Button>
                            )}
                            <Button
                              variant='ghost'
                              size='icon'
                              onClick={() => openEditFood(f)}
                              className='h-8 w-8 hover:bg-muted'
                            >
                              <IconEdit className='h-4 w-4 text-muted-foreground hover:text-foreground' />
                            </Button>
                            <Button
                              variant='ghost'
                              size='icon'
                              onClick={() => triggerDelete(f.id, 'food', f.name)}
                              className='h-8 w-8 hover:bg-red-500/10'
                            >
                              <IconTrash className='h-4 w-4 text-red-500' />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className='max-w-md bg-card border border-border text-foreground'>
          <DialogHeader>
            <DialogTitle className='text-lg font-bold text-red-500'>
              Remove Directory Entry
            </DialogTitle>
            <CardDescription className='text-muted-foreground text-sm mt-2'>
              Are you sure you want to delete{' '}
              <span className='text-foreground font-semibold'>"{deleteTarget?.name}"</span>? This
              will remove this location from all discovery maps.
            </CardDescription>
          </DialogHeader>
          <DialogFooter className='pt-4'>
            <Button type='button' variant='outline' onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              type='button'
              variant='destructive'
              onClick={handleDeleteConfirm}
              disabled={submitting}
              className='bg-red-600 hover:bg-red-500 text-white'
            >
              {submitting && <IconLoader className='mr-2 h-4 w-4 animate-spin' />}
              Delete Entry
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Verify & Approve Location Partner Dialog */}
      <Dialog
        open={approveOpen}
        onOpenChange={(open) => {
          setApproveOpen(open);
          if (!open) {
            setInitialEmail('');
            setInitialPassword('');
          }
        }}
      >
        <DialogContent className='max-w-md bg-card border border-border text-foreground'>
          <DialogHeader>
            <DialogTitle className='text-lg font-bold text-emerald-500'>
              Verify & Approve Location
            </DialogTitle>
            <CardDescription className='text-muted-foreground text-sm mt-2'>
              Provide credentials for the partner account of{' '}
              <span className='text-foreground font-semibold'>"{approveTarget?.name}"</span>. The
              partner can use these credentials to log in and manage their offerings.
            </CardDescription>
          </DialogHeader>
          <form onSubmit={handleApproveLocation} className='space-y-4 pt-3'>
            <div className='space-y-1.5'>
              <Label htmlFor='partner-email'>Partner Email Address</Label>
              <Input
                id='partner-email'
                type='email'
                value={initialEmail}
                onChange={(e) => setInitialEmail(e.target.value)}
                placeholder='e.g. owner@gym.com'
                required
                className='bg-background border-border text-sm'
              />
            </div>
            <div className='space-y-1.5'>
              <Label htmlFor='partner-password'>Initial Password</Label>
              <Input
                id='partner-password'
                type='password'
                value={initialPassword}
                onChange={(e) => setInitialPassword(e.target.value)}
                placeholder='Minimum 6 characters'
                required
                minLength={6}
                className='bg-background border-border text-sm'
              />
            </div>
            <DialogFooter className='pt-4'>
              <Button type='button' variant='outline' onClick={() => setApproveOpen(false)}>
                Cancel
              </Button>
              <Button
                type='submit'
                disabled={submitting}
                className='bg-emerald-600 hover:bg-emerald-500 text-white'
              >
                {submitting && <IconLoader className='mr-2 h-4 w-4 animate-spin' />}
                Approve & Create Account
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
