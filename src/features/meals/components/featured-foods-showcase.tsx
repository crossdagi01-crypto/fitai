'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icons } from '@/components/icons';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Flame,
  Timer,
  UtensilsCrossed,
  ChevronRight,
  BookOpen,
  CheckCircle2,
  Heart,
  Globe
} from 'lucide-react';

interface Recipe {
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
  imageUrl?: string | null;
  videoUrl?: string | null;
}

const MediaContainer = ({
  src,
  alt,
  videoSrc
}: {
  src?: string | null;
  alt: string;
  videoSrc?: string | null;
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  return (
    <div className='relative w-full aspect-video rounded-xl overflow-hidden bg-muted border border-border/40 shadow-inner group'>
      {/* Glow overlay */}
      <div className='absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent z-10 pointer-events-none' />

      {/* Loading Skeleton */}
      {loading && (
        <div className='absolute inset-0 flex items-center justify-center bg-card animate-pulse z-20'>
          <div className='flex flex-col items-center gap-2'>
            <div className='h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin' />
            <span className='text-[10px] text-muted-foreground font-semibold'>
              Loading media guide...
            </span>
          </div>
        </div>
      )}

      {/* Error Fallback / No Image Placeholder */}
      {error || !src ? (
        <div className='absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-card to-muted/85 p-4 text-center select-none'>
          <div className='absolute inset-0 bg-radial-gradient from-primary/10 via-transparent to-transparent opacity-50 pointer-events-none' />
          <div className='relative z-10 space-y-2'>
            <div className='mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-md'>
              <UtensilsCrossed className='h-6 w-6' />
            </div>
            <p className='text-xs font-bold text-foreground'>Gourmet Form Guide</p>
            <p className='text-[10px] text-muted-foreground max-w-[200px] mx-auto'>
              Cooking steps ready in detailed checklist below
            </p>
          </div>
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized
          className='object-cover transition-transform duration-500 group-hover:scale-105'
          onLoad={() => setLoading(false)}
          onError={() => {
            setLoading(false);
            setError(true);
          }}
        />
      )}

      {/* Media Overlay Badge if active */}
      {src && !error && !loading && (
        <div className='absolute bottom-3 left-3 z-20 flex items-center gap-1.5 bg-black/75 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/10'>
          <span className='h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse' />
          <span className='text-[9px] font-black uppercase tracking-wider text-white'>
            Visual Guide
          </span>
        </div>
      )}
    </div>
  );
};

const FEATURED_RECIPES: Recipe[] = [
  {
    name: 'Sautéed Beef Tibs',
    description:
      'Tender beef sirloin cubes sautéed on extremely high heat with sweet red onions, slivered garlic, fresh rosemary sprigs, and green chilies. A lean, muscle-building classic.',
    cuisine: ['Ethiopian', 'African'],
    dietaryTags: ['High Protein', 'Gluten Free', 'Low Carb', 'Halal'],
    calories: 320,
    proteinG: 28,
    carbsG: 8,
    fatG: 20,
    prepTimeMin: 10,
    cookTimeMin: 15,
    difficulty: 'medium',
    ingredients: [
      { name: 'Beef sirloin or ribeye (cubed)', amount: 500, unit: 'g' },
      { name: 'Red onion (sliced)', amount: 1, unit: 'large' },
      { name: 'Garlic (slivered)', amount: 4, unit: 'cloves' },
      { name: 'Green chilies (sliced)', amount: 2, unit: 'whole' },
      { name: 'Fresh rosemary sprigs', amount: 2, unit: 'pieces' }
    ],
    instructions: [
      'Sear the dry beef sirloin cubes on high heat for 3 minutes without moving to locking in juices.',
      'Toss in sliced red onions, garlic slivers, and rosemary leaves; stir-fry rapidly for 4-5 minutes.',
      'Add sliced green chilies and season with salt and pepper. Cook for 2 more minutes and serve hot.'
    ],
    tips: [
      'Keep the pan extremely hot to get a perfect dark brown sear instead of steaming the meat.',
      'Serve with a side of fresh cottage cheese (Ayib) or avocado slices to balance the rich heat.'
    ]
  },
  {
    name: 'Lean Grilled Chicken & Sweet Potato',
    description:
      'Herb-marinated grilled chicken breast served alongside crispy oven-roasted sweet potato wedges and fresh steamed garlic spinach. The gold standard for athletic recovery.',
    cuisine: ['International', 'Healthy-Fit'],
    dietaryTags: ['High Protein', 'Low Fat', 'Gluten Free', 'Dairy Free'],
    calories: 450,
    proteinG: 42,
    carbsG: 38,
    fatG: 12,
    prepTimeMin: 15,
    cookTimeMin: 25,
    difficulty: 'medium',
    ingredients: [
      { name: 'Chicken breast (skinless)', amount: 400, unit: 'g' },
      { name: 'Sweet potato (wedges)', amount: 300, unit: 'g' },
      { name: 'Fresh spinach', amount: 4, unit: 'cups' },
      { name: 'Olive oil', amount: 1.5, unit: 'tbsp' }
    ],
    instructions: [
      'Toss sweet potato wedges in olive oil and bake at 200°C (400°F) for 25 minutes until golden.',
      'Season chicken breast with paprika and oregano; grill for 6-7 minutes per side until cooked.',
      'Sauté garlic and wilt the spinach in a hot pan. Slice chicken breast and plate everything beautifully.'
    ],
    tips: [
      'Pound the chicken breast to an even thickness before grilling to ensure perfect uniform cooking.',
      'Sweet potatoes provide rich slow-digesting complex carbohydrates for prolonged glycogen replenishment.'
    ]
  },
  {
    name: 'Greek Yogurt Berry Parfait',
    description:
      'A layered, probiotic-packed protein delight featuring thick Greek yogurt, natural sweet berries, slow-digesting oats, chia seed fiber, and local organic honey.',
    cuisine: ['Mediterranean', 'Healthy-Fit'],
    dietaryTags: ['High Protein', 'Vegetarian', 'High Fiber'],
    calories: 260,
    proteinG: 18,
    carbsG: 32,
    fatG: 6,
    prepTimeMin: 5,
    cookTimeMin: 0,
    difficulty: 'easy',
    ingredients: [
      { name: 'Plain Greek yogurt', amount: 1, unit: 'cup' },
      { name: 'Mixed fresh berries', amount: 0.5, unit: 'cup' },
      { name: 'Rolled oats', amount: 3, unit: 'tbsp' },
      { name: 'Chia seeds', amount: 1, unit: 'tsp' },
      { name: 'Honey', amount: 1, unit: 'tsp' }
    ],
    instructions: [
      'Layer half a cup of thick plain Greek yogurt in a glass or bowl.',
      'Add a layer of mixed berries, rolled oats, and a sprinkle of chia seeds.',
      'Add the remaining yogurt, top with more berries and oats, and drizzle with honey just before serving.'
    ],
    tips: [
      'Choose unsweetened Greek yogurt to avoid added sugars; sweeten naturally with organic honey and fresh berries.',
      'Prepare this inside a small mason jar the night before for an effortless, instant breakfast-to-go.'
    ]
  },
  {
    name: 'Authentic Shiro Wat',
    description:
      'A rich, silky traditional Ethiopian spiced chickpea stew slow-cooked with aromatic Berbere spice, minced red onions, and served warm on teff injera. Vegan-friendly and nutrient-dense.',
    cuisine: ['Ethiopian', 'African'],
    dietaryTags: ['Vegan', 'Vegetarian', 'Gluten Free', 'Dairy Free', 'High Fiber'],
    calories: 240,
    proteinG: 12,
    carbsG: 32,
    fatG: 8,
    prepTimeMin: 10,
    cookTimeMin: 25,
    difficulty: 'easy',
    ingredients: [
      { name: 'Shiro powder (ground spiced chickpeas)', amount: 1, unit: 'cup' },
      { name: 'Red onion (finely minced)', amount: 2, unit: 'large' },
      { name: 'Berbere spice blend', amount: 2, unit: 'tbsp' },
      { name: 'Vegetable oil', amount: 4, unit: 'tbsp' },
      { name: 'Water (warm)', amount: 3, unit: 'cups' }
    ],
    instructions: [
      'Dry-cook minced onions on medium heat for 5 minutes until soft and caramelized.',
      'Add vegetable oil and Berbere; cook for another 5 minutes to bloom the spices.',
      'Whisk in warm water, then slowly rain in Shiro powder while whisking continuously to avoid any lumps.',
      'Simmer on low heat for 15 minutes until it thickens to a smooth, velvety batter. Garnish with green chilies.'
    ],
    tips: [
      'Dry-roasting the onions without oil first is the secret to obtaining a authentic caramelized stew base.',
      'Teff injera is highly recommended as a serving base as it is naturally gluten-free and extremely iron-rich.'
    ]
  }
];

export function FeaturedFoodsShowcase({ recipes }: { recipes?: Recipe[] }) {
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [search, setSearch] = useState('');
  const [cuisineFilter, setCuisineFilter] = useState('All');
  const [dietaryFilter, setDietaryFilter] = useState('All');
  const [visibleCount, setVisibleCount] = useState(16);

  const displayRecipes = recipes && recipes.length > 0 ? recipes : FEATURED_RECIPES;

  // Format helper for enums
  const formatEnum = (str: string) => {
    return str
      .replace(/_/g, ' ')
      .toLowerCase()
      .split(' ')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  };

  // Get unique options dynamically
  const cuisines = ['All', ...Array.from(new Set(displayRecipes.flatMap((r) => r.cuisine ?? [])))];
  const dietaryTags = [
    'All',
    ...Array.from(new Set(displayRecipes.flatMap((r) => r.dietaryTags ?? [])))
  ];

  // Filter recipes
  const filteredRecipes = displayRecipes.filter((recipe) => {
    const matchesSearch =
      recipe.name.toLowerCase().includes(search.toLowerCase()) ||
      (recipe.description ?? '').toLowerCase().includes(search.toLowerCase()) ||
      recipe.ingredients.some((ing) => ing.name.toLowerCase().includes(search.toLowerCase()));

    const matchesCuisine =
      cuisineFilter === 'All' ||
      recipe.cuisine.some((c) => c.toLowerCase() === cuisineFilter.toLowerCase());

    const matchesDietary =
      dietaryFilter === 'All' ||
      recipe.dietaryTags.some((t) => t.toLowerCase() === dietaryFilter.toLowerCase());

    return matchesSearch && matchesCuisine && matchesDietary;
  });

  const paginatedRecipes = filteredRecipes.slice(0, visibleCount);

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h2 className='text-xl font-bold flex items-center gap-2'>
            <Globe className='text-primary h-5 w-5' />
            AI-Featured Meal Options
          </h2>
          <p className='text-muted-foreground text-xs mt-0.5'>
            Explore popular Ethiopian & international healthy-fit dishes seeded in your nutrition
            profile.
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className='flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center bg-card p-4 rounded-2xl border border-border/60'>
        <div className='relative flex-1 max-w-md'>
          <Icons.search className='absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
          <Input
            placeholder='Search recipes or ingredients...'
            className='pl-10 h-10 rounded-xl'
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setVisibleCount(16);
            }}
          />
        </div>

        <div className='flex flex-col sm:flex-row gap-3 items-stretch sm:items-center'>
          <div className='flex flex-col gap-1.5'>
            <select
              value={cuisineFilter}
              onChange={(e) => {
                setCuisineFilter(e.target.value);
                setVisibleCount(16);
              }}
              className='bg-muted/40 border border-border/60 rounded-xl h-10 px-3 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-primary text-foreground'
            >
              <option value='All'>All Cuisines</option>
              {cuisines
                .filter((c) => c !== 'All')
                .map((c) => (
                  <option key={c} value={c}>
                    {formatEnum(c)}
                  </option>
                ))}
            </select>
          </div>

          <div className='flex flex-col gap-1.5'>
            <select
              value={dietaryFilter}
              onChange={(e) => {
                setDietaryFilter(e.target.value);
                setVisibleCount(16);
              }}
              className='bg-muted/40 border border-border/60 rounded-xl h-10 px-3 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-primary text-foreground'
            >
              <option value='All'>All Dietary Tags</option>
              {dietaryTags
                .filter((t) => t !== 'All')
                .map((t) => (
                  <option key={t} value={t}>
                    {formatEnum(t)}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {filteredRecipes.length > 0 ? (
        <>
          <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            {paginatedRecipes.map((recipe, index) => (
              <motion.div
                key={recipe.name}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(6, index) * 0.04 }}
                whileHover={{ y: -4 }}
                className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-4 flex flex-col justify-between h-full transition-all hover:border-primary/30 group'
              >
                <div className='space-y-2'>
                  <div className='flex items-center justify-between'>
                    <span className='text-[10px] font-bold uppercase tracking-wider text-primary'>
                      {recipe.cuisine.map((c) => formatEnum(c)).join(' · ')}
                    </span>
                    <span className='text-[10px] font-bold text-muted-foreground capitalize flex items-center gap-1'>
                      <Timer size={10} />
                      {recipe.prepTimeMin + recipe.cookTimeMin}m
                    </span>
                  </div>

                  <h3 className='font-bold text-sm text-foreground leading-tight group-hover:text-primary transition-colors'>
                    {recipe.name}
                  </h3>
                  <p className='text-[11px] text-muted-foreground/90 leading-relaxed line-clamp-2'>
                    {recipe.description}
                  </p>

                  <div className='flex flex-wrap gap-1 pt-1'>
                    {recipe.dietaryTags.slice(0, 2).map((tag) => (
                      <Badge
                        key={tag}
                        variant='secondary'
                        className='text-[9px] font-semibold px-2 py-0.5'
                      >
                        {formatEnum(tag)}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className='space-y-3 pt-4 border-t border-border/10 mt-4'>
                  <div className='grid grid-cols-4 gap-1 text-center'>
                    {[
                      {
                        val: recipe.calories,
                        unit: 'kcal',
                        color: 'text-orange-500',
                        name: 'kcal'
                      },
                      { val: recipe.proteinG, unit: 'g', color: 'text-blue-500', name: 'protein' },
                      { val: recipe.carbsG, unit: 'g', color: 'text-amber-500', name: 'carbs' },
                      { val: recipe.fatG, unit: 'g', color: 'text-rose-500', name: 'fat' }
                    ].map((item, i) => (
                      <div key={i} className='rounded-lg bg-muted/30 py-1'>
                        <p className={`text-[10px] font-extrabold tabular-nums ${item.color}`}>
                          {item.val}
                          {item.unit}
                        </p>
                        <p className='text-[8px] text-muted-foreground uppercase font-black tracking-tight'>
                          {item.name}
                        </p>
                      </div>
                    ))}
                  </div>

                  <Button
                    size='sm'
                    onClick={() => setSelectedRecipe(recipe)}
                    className='w-full h-8 text-[10px] font-bold rounded-xl bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground gap-1 transition-all'
                  >
                    <BookOpen size={10} />
                    View Full Recipe
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>

          {filteredRecipes.length > visibleCount && (
            <div className='flex justify-center pt-8 pb-4'>
              <Button
                onClick={() => setVisibleCount((prev) => prev + 16)}
                className='px-8 py-2.5 font-bold rounded-xl bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground border border-primary/20 hover:border-primary/40 transition-all duration-300 shadow-md shadow-primary/5 hover:shadow-lg hover:shadow-primary/10 flex items-center gap-2'
              >
                <Sparkles className='h-4 w-4' />
                Load More Recipes ({filteredRecipes.length - visibleCount} remaining)
              </Button>
            </div>
          )}
        </>
      ) : (
        <Card className='border-dashed'>
          <CardContent className='flex flex-col items-center py-16 text-center gap-4'>
            <UtensilsCrossed className='h-10 w-10 text-muted-foreground mx-auto' />
            <div>
              <h3 className='text-lg font-bold'>No Recipes Found</h3>
              <p className='text-muted-foreground text-sm mt-1 max-w-sm'>
                We couldn&apos;t find any recipes matching &ldquo;{search}&rdquo; with the selected
                filters.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <AnimatePresence>
        {selectedRecipe && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className='fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4'
            onClick={() => setSelectedRecipe(null)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 12 }}
              className='bg-card border border-border/40 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl p-6 space-y-6'
              onClick={(e) => e.stopPropagation()}
            >
              {/* Recipe Details Header */}
              <div className='flex justify-between items-start gap-4'>
                <div>
                  <span className='text-[10px] font-black uppercase tracking-widest text-primary'>
                    {selectedRecipe.cuisine.join(' & ')} cuisine
                  </span>
                  <h2 className='text-lg font-black text-foreground mt-1 leading-tight'>
                    {selectedRecipe.name}
                  </h2>
                  <p className='text-xs text-muted-foreground mt-1'>{selectedRecipe.description}</p>
                </div>
                <button
                  onClick={() => setSelectedRecipe(null)}
                  className='p-1 rounded-lg hover:bg-muted text-muted-foreground transition-colors font-bold text-xs'
                >
                  ✕
                </button>
              </div>

              {/* Dynamic Media Container */}
              <MediaContainer
                src={selectedRecipe.imageUrl}
                alt={selectedRecipe.name}
                videoSrc={selectedRecipe.videoUrl}
              />

              {/* Stats & Macros */}
              <div className='grid grid-cols-4 gap-2 text-center border-y border-border/10 py-3.5'>
                {[
                  {
                    label: 'Energy',
                    val: selectedRecipe.calories,
                    unit: ' kcal',
                    color: 'text-orange-500'
                  },
                  {
                    label: 'Protein',
                    val: selectedRecipe.proteinG,
                    unit: 'g',
                    color: 'text-blue-500'
                  },
                  {
                    label: 'Carbohydrates',
                    val: selectedRecipe.carbsG,
                    unit: 'g',
                    color: 'text-amber-500'
                  },
                  { label: 'Fats', val: selectedRecipe.fatG, unit: 'g', color: 'text-rose-500' }
                ].map((item) => (
                  <div key={item.label} className='space-y-0.5'>
                    <p className={`text-sm font-black tabular-nums ${item.color}`}>
                      {item.val}
                      {item.unit}
                    </p>
                    <p className='text-[9px] text-muted-foreground uppercase font-black tracking-widest'>
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>

              {/* Double col for Ingredients / Instructions */}
              <div className='grid md:grid-cols-2 gap-5 text-xs max-h-[300px] overflow-y-auto scrollbar-thin'>
                <div className='space-y-3'>
                  <h4 className='font-extrabold uppercase tracking-widest text-muted-foreground text-[10px]'>
                    Ingredients
                  </h4>
                  <div className='space-y-2'>
                    {selectedRecipe.ingredients.map((ing, i) => (
                      <div key={i} className='flex items-start gap-2 border-b border-border/5 pb-1'>
                        <CheckCircle2 size={12} className='text-primary shrink-0 mt-0.5' />
                        <div>
                          <p className='font-medium text-foreground'>
                            {ing.amount} {ing.unit}{' '}
                            <span className='text-muted-foreground font-normal'>{ing.name}</span>
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className='space-y-3'>
                  <h4 className='font-extrabold uppercase tracking-widest text-muted-foreground text-[10px]'>
                    Cooking Instructions
                  </h4>
                  <div className='space-y-2.5'>
                    {selectedRecipe.instructions.map((step, i) => (
                      <div key={i} className='flex gap-2'>
                        <span className='flex-shrink-0 w-4 h-4 rounded-full bg-primary/20 text-primary font-black text-[9px] flex items-center justify-center mt-0.5'>
                          {i + 1}
                        </span>
                        <p className='text-muted-foreground leading-relaxed'>{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recipe Tips */}
              {selectedRecipe.tips.length > 0 && (
                <div className='rounded-xl bg-muted/40 border p-3 text-xs flex gap-2'>
                  <Sparkles size={14} className='text-amber-500 shrink-0 mt-0.5' />
                  <div className='space-y-1'>
                    <p className='font-bold text-foreground'>Pro Tips</p>
                    {selectedRecipe.tips.map((tip, i) => (
                      <p key={i} className='text-muted-foreground leading-relaxed'>
                        {tip}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
