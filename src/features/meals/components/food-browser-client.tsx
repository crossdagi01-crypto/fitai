'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Icons } from '@/components/icons';
import { toast } from 'sonner';
import { FeaturedFoodsShowcase } from './featured-foods-showcase';

interface FoodItem {
  id: string;
  name: string;
  category: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  liked: boolean;
}

interface RecipeItem {
  id: string;
  name: string;
  description: string;
  cuisine: string[];
  dietaryTags: string[];
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  prepTimeMin: number;
  cookTimeMin: number;
  difficulty: 'easy' | 'medium' | 'hard';
  ingredients: { name: string; amount: number; unit: string; notes?: string }[];
  instructions: string[];
  tips: string[];
  imageUrl: string | null;
  videoUrl: string | null;
}

interface Props {
  initialFoods: FoodItem[];
  initialRecipes: RecipeItem[];
}

const CATEGORIES = ['All', 'Proteins', 'Carbs', 'Fats', 'Greens'];

export function FoodBrowserClient({ initialFoods, initialRecipes }: Props) {
  const [foods, setFoods] = useState<FoodItem[]>(initialFoods);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('All');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'ingredients' | 'recipes'>('ingredients');

  // Toggle food preference
  const toggleLike = async (foodId: string, currentLiked: boolean) => {
    try {
      setTogglingId(foodId);
      const nextLiked = !currentLiked;

      // Optimistic update
      setFoods((prev) => prev.map((f) => (f.id === foodId ? { ...f, liked: nextLiked } : f)));

      const res = await fetch(`/api/meals/foods/${foodId}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ liked: nextLiked })
      });

      if (!res.ok) {
        throw new Error('Failed to update preference');
      }

      toast.success(
        nextLiked ? 'Added to your food preferences!' : 'Removed from your preferences'
      );
    } catch (err) {
      console.error(err);
      // Revert optimistic update
      setFoods((prev) => prev.map((f) => (f.id === foodId ? { ...f, liked: currentLiked } : f)));
      toast.error('Could not save preference. Try again.');
    } finally {
      setTogglingId(null);
    }
  };

  // Filter foods
  const filteredFoods = foods.filter((food) => {
    const matchesSearch = food.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory =
      activeTab === 'All' || food.category.toLowerCase() === activeTab.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  return (
    <div className='space-y-6'>
      {/* Segment Mode Toggle */}
      <div className='flex justify-center border-b border-border/10 pb-4'>
        <Tabs
          value={viewMode}
          onValueChange={(val) => setViewMode(val as 'ingredients' | 'recipes')}
          className='w-full max-w-md'
        >
          <TabsList className='grid grid-cols-2 p-1 rounded-xl h-10 w-full'>
            <TabsTrigger value='ingredients' className='rounded-lg text-xs font-bold'>
              Single Ingredients
            </TabsTrigger>
            <TabsTrigger value='recipes' className='rounded-lg text-xs font-bold'>
              AI Featured Recipes (FL)
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {viewMode === 'recipes' ? (
        <FeaturedFoodsShowcase recipes={initialRecipes} />
      ) : (
        <>
          {/* Search and Filters */}
          <div className='flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center bg-card p-4 rounded-2xl border border-border/60'>
            <div className='relative flex-1 max-w-md'>
              <Icons.search className='absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
              <Input
                placeholder='Search healthy foods...'
                className='pl-10 h-10 rounded-xl'
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className='w-full md:w-auto'>
              <TabsList className='grid grid-cols-5 p-1 rounded-xl h-10 w-full md:w-[450px]'>
                {CATEGORIES.map((cat) => (
                  <TabsTrigger key={cat} value={cat} className='rounded-lg text-xs font-semibold'>
                    {cat}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>

          {/* Grid */}
          {filteredFoods.length > 0 ? (
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
              <AnimatePresence mode='popLayout'>
                {filteredFoods.map((food) => {
                  const totalMacros = food.proteinG + food.carbsG + food.fatG;
                  const pPct = totalMacros > 0 ? (food.proteinG / totalMacros) * 100 : 0;
                  const cPct = totalMacros > 0 ? (food.carbsG / totalMacros) * 100 : 0;
                  const fPct = totalMacros > 0 ? (food.fatG / totalMacros) * 100 : 0;

                  return (
                    <motion.div
                      key={food.id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Card className='relative overflow-hidden group hover:border-[#4F8EF7]/40 hover:shadow-md transition-all duration-300 bg-gradient-to-br from-card to-card/95'>
                        {/* Brand glow overlay on hover */}
                        <div className='absolute inset-0 bg-gradient-to-r from-[#4F8EF7]/5 to-[#7B5EA7]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none' />

                        <CardHeader className='flex flex-row items-start justify-between p-4 pb-2 space-y-0'>
                          <div>
                            <Badge
                              variant='secondary'
                              className='bg-muted text-[10px] uppercase tracking-wider font-bold mb-1.5'
                            >
                              {food.category}
                            </Badge>
                            <CardTitle className='text-sm font-bold line-clamp-1'>
                              {food.name}
                            </CardTitle>
                          </div>

                          <Button
                            size='icon'
                            variant='ghost'
                            disabled={togglingId === food.id}
                            className={`h-9 w-9 rounded-xl transition-all duration-300 ${
                              food.liked
                                ? 'text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 hover:text-rose-600'
                                : 'text-muted-foreground hover:bg-muted'
                            }`}
                            onClick={() => toggleLike(food.id, food.liked)}
                          >
                            {food.liked ? (
                              <Icons.star className='h-5 w-5 fill-current' />
                            ) : (
                              <Icons.star className='h-5 w-5' />
                            )}
                          </Button>
                        </CardHeader>

                        <CardContent className='p-4 pt-2 space-y-4'>
                          {/* Calories */}
                          <div className='flex items-baseline gap-1'>
                            <span className='text-2xl font-black tracking-tight text-foreground'>
                              {food.calories}
                            </span>
                            <span className='text-xs text-muted-foreground font-semibold'>
                              kcal / 100g serving
                            </span>
                          </div>

                          {/* Macros Details */}
                          <div className='grid grid-cols-3 gap-2 bg-muted/40 p-2.5 rounded-xl border border-border/40 text-center'>
                            <div>
                              <p className='text-[10px] text-muted-foreground font-bold uppercase tracking-wider'>
                                Protein
                              </p>
                              <p className='text-xs font-black text-foreground mt-0.5'>
                                {food.proteinG}g
                              </p>
                            </div>
                            <div>
                              <p className='text-[10px] text-muted-foreground font-bold uppercase tracking-wider'>
                                Carbs
                              </p>
                              <p className='text-xs font-black text-foreground mt-0.5'>
                                {food.carbsG}g
                              </p>
                            </div>
                            <div>
                              <p className='text-[10px] text-muted-foreground font-bold uppercase tracking-wider'>
                                Fat
                              </p>
                              <p className='text-xs font-black text-foreground mt-0.5'>
                                {food.fatG}g
                              </p>
                            </div>
                          </div>

                          {/* Visual Macro Bar */}
                          <div className='space-y-1.5'>
                            <div className='h-2 w-full rounded-full bg-muted overflow-hidden flex'>
                              <div
                                className='h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-300'
                                style={{ width: `${pPct}%` }}
                                title={`Protein: ${Math.round(pPct)}%`}
                              />
                              <div
                                className='h-full bg-gradient-to-r from-amber-400 to-amber-300 transition-all duration-300'
                                style={{ width: `${cPct}%` }}
                                title={`Carbs: ${Math.round(cPct)}%`}
                              />
                              <div
                                className='h-full bg-gradient-to-r from-rose-400 to-rose-300 transition-all duration-300'
                                style={{ width: `${fPct}%` }}
                                title={`Fat: ${Math.round(fPct)}%`}
                              />
                            </div>
                            <div className='flex justify-between text-[10px] text-muted-foreground font-medium px-0.5'>
                              <span className='flex items-center gap-1'>
                                <span className='h-1.5 w-1.5 rounded-full bg-blue-500' />
                                P: {Math.round(pPct)}%
                              </span>
                              <span className='flex items-center gap-1'>
                                <span className='h-1.5 w-1.5 rounded-full bg-amber-400' />
                                C: {Math.round(cPct)}%
                              </span>
                              <span className='flex items-center gap-1'>
                                <span className='h-1.5 w-1.5 rounded-full bg-rose-400' />
                                F: {Math.round(fPct)}%
                              </span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          ) : (
            <Card className='border-dashed'>
              <CardContent className='flex flex-col items-center py-16 text-center gap-4'>
                <Icons.search className='h-10 w-10 text-muted-foreground mx-auto' />
                <div>
                  <h3 className='text-lg font-bold'>No Foods Found</h3>
                  <p className='text-muted-foreground text-sm mt-1 max-w-sm'>
                    We couldn&apos;t find any foods matching &ldquo;{search}&rdquo; inside{' '}
                    {activeTab}. Try checking your filters or searching another term.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
