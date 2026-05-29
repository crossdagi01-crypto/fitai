'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Utensils,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  RefreshCw,
  Loader2,
  CheckCircle,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
  Clock,
  Flame,
  Beef
} from 'lucide-react';
import { toast } from 'sonner';

const CUISINE_OPTIONS = [
  'ETHIOPIAN',
  'AFRICAN',
  'AMERICAN',
  'MEDITERRANEAN',
  'ASIAN',
  'INDIAN',
  'EUROPEAN',
  'MIDDLE_EASTERN',
  'LATIN',
  'GLOBAL'
];

const MEAL_TYPE_OPTIONS = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK', 'PRE_WORKOUT', 'POST_WORKOUT'];

const DIETARY_TAG_OPTIONS = [
  'VEGAN',
  'VEGETARIAN',
  'GLUTEN_FREE',
  'DAIRY_FREE',
  'KETO',
  'PALEO',
  'HIGH_PROTEIN',
  'LOW_CARB',
  'LOW_FAT',
  'HALAL',
  'KOSHER'
];

interface Recipe {
  id: string;
  name: string;
  description?: string;
  cuisine: string[];
  mealType: string[];
  servings: number;
  prepTimeMin: number;
  cookTimeMin: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  ingredients: string[];
  instructions: string[];
  dietaryTags: string[];
  allergens: string[];
  imageUrl?: string;
  sourceUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const emptyForm = {
  name: '',
  description: '',
  cuisine: [] as string[],
  mealType: [] as string[],
  servings: 1,
  prepTimeMin: 0,
  cookTimeMin: 0,
  calories: 0,
  proteinG: 0,
  carbsG: 0,
  fatG: 0,
  fiberG: 0,
  ingredients: '',
  instructions: '',
  dietaryTags: [] as string[],
  allergens: '',
  imageUrl: '',
  sourceUrl: '',
  isActive: true
};

export function MealContentManager() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCuisine, setFilterCuisine] = useState('all');
  const [filterMealType, setFilterMealType] = useState('all');
  const [filterActive, setFilterActive] = useState('all');
  const [filterSource, setFilterSource] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [previewRecipe, setPreviewRecipe] = useState<Recipe | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [ytVideoId, setYtVideoId] = useState<string | null>(null);
  const [ytLoading, setYtLoading] = useState(false);

  useEffect(() => {
    if (!previewRecipe) {
      setYtVideoId(null);
      return;
    }

    const fetchVideo = async () => {
      setYtLoading(true);
      try {
        const res = await fetch(`/api/meals/youtube?q=${encodeURIComponent(previewRecipe.name)}`);
        const data = await res.json();
        if (data.success) {
          setYtVideoId(data.videoId);
        }
      } catch (err) {
        console.error('Failed to fetch cooking video', err);
      } finally {
        setYtLoading(false);
      }
    };

    fetchVideo();
  }, [previewRecipe]);

  const fetchRecipes = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (searchQuery) params.set('search', searchQuery);
      if (filterCuisine !== 'all') params.set('cuisine', filterCuisine);
      if (filterMealType !== 'all') params.set('mealType', filterMealType);
      if (filterActive !== 'all') params.set('isActive', filterActive);
      if (filterSource !== 'all') params.set('dataSource', filterSource);

      const res = await fetch(`/api/admin/recipes?${params}`);
      const data = await res.json();
      if (data.success) {
        setRecipes(data.recipes);
        setTotalPages(data.pagination.totalPages);
        setTotal(data.pagination.total);
      }
    } catch {
      toast.error('Failed to load recipes');
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery, filterCuisine, filterMealType, filterActive, filterSource]);

  useEffect(() => {
    fetchRecipes();
  }, [fetchRecipes]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [searchQuery, filterCuisine, filterMealType, filterActive, filterSource]);

  const openCreate = () => {
    setEditingRecipe(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (r: Recipe) => {
    setEditingRecipe(r);
    setForm({
      name: r.name,
      description: r.description || '',
      cuisine: r.cuisine,
      mealType: r.mealType,
      servings: r.servings,
      prepTimeMin: r.prepTimeMin,
      cookTimeMin: r.cookTimeMin,
      calories: r.calories,
      proteinG: r.proteinG,
      carbsG: r.carbsG,
      fatG: r.fatG,
      fiberG: r.fiberG,
      ingredients: r.ingredients.join('\n'),
      instructions: r.instructions.join('\n'),
      dietaryTags: r.dietaryTags,
      allergens: r.allergens.join(', '),
      imageUrl: r.imageUrl || '',
      sourceUrl: r.sourceUrl || '',
      isActive: r.isActive
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || form.cuisine.length === 0 || form.mealType.length === 0) {
      toast.error('Name, cuisine, and meal type are required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        cuisine: form.cuisine,
        mealType: form.mealType,
        servings: form.servings,
        prepTimeMin: form.prepTimeMin,
        cookTimeMin: form.cookTimeMin,
        calories: form.calories,
        proteinG: form.proteinG,
        carbsG: form.carbsG,
        fatG: form.fatG,
        fiberG: form.fiberG,
        ingredients: form.ingredients
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        instructions: form.instructions
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        dietaryTags: form.dietaryTags,
        allergens: form.allergens
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        imageUrl: form.imageUrl || undefined,
        sourceUrl: form.sourceUrl || undefined,
        isActive: form.isActive
      };

      const method = editingRecipe ? 'PUT' : 'POST';
      const body = editingRecipe ? { id: editingRecipe.id, ...payload } : payload;

      const res = await fetch('/api/admin/recipes', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      toast.success(editingRecipe ? 'Recipe updated!' : 'Recipe created!');
      setDialogOpen(false);
      fetchRecipes();
    } catch (e: any) {
      toast.error(e.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, hard = false) => {
    try {
      const url = hard ? `/api/admin/recipes?id=${id}&hard=true` : `/api/admin/recipes?id=${id}`;
      const res = await fetch(url, { method: 'DELETE' });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      toast.success(hard ? 'Recipe permanently deleted' : 'Recipe deactivated');
      setDeleteConfirmId(null);
      fetchRecipes();
    } catch (e: any) {
      toast.error(e.message || 'Delete failed');
    }
  };

  const handleToggleActive = async (r: Recipe) => {
    try {
      const res = await fetch('/api/admin/recipes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: r.id, isActive: !r.isActive })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      toast.success(`Recipe ${!r.isActive ? 'activated' : 'deactivated'}`);
      fetchRecipes();
    } catch (e: any) {
      toast.error(e.message || 'Toggle failed');
    }
  };

  const toggleArrayField = (field: 'cuisine' | 'mealType' | 'dietaryTags', value: string) => {
    setForm((f) => {
      const current = f[field] as string[];
      return {
        ...f,
        [field]: current.includes(value) ? current.filter((x) => x !== value) : [...current, value]
      };
    });
  };

  const stats = {
    total,
    active: recipes.filter((r) => r.isActive).length,
    avgCalories: recipes.length
      ? Math.round(recipes.reduce((s, r) => s + r.calories, 0) / recipes.length)
      : 0,
    cuisines: new Set(recipes.flatMap((r) => r.cuisine)).size
  };

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold flex items-center gap-2'>
            <Utensils className='h-6 w-6 text-orange-500' />
            Meal Content Manager
          </h1>
          <p className='text-muted-foreground text-sm mt-1'>
            Manage the recipe database used for AI meal plan generation
          </p>
        </div>
        <div className='flex gap-2'>
          <Button variant='outline' size='sm' onClick={fetchRecipes}>
            <RefreshCw className='h-4 w-4 mr-1' /> Refresh
          </Button>
          <Button size='sm' onClick={openCreate} className='bg-orange-600 hover:bg-orange-700'>
            <Plus className='h-4 w-4 mr-1' /> New Recipe
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
        <Card className='border-orange-500/20 bg-orange-500/5'>
          <CardContent className='p-4'>
            <div className='text-2xl font-bold text-orange-400'>{total}</div>
            <div className='text-xs text-muted-foreground'>Total Recipes</div>
          </CardContent>
        </Card>
        <Card className='border-green-500/20 bg-green-500/5'>
          <CardContent className='p-4'>
            <div className='text-2xl font-bold text-green-400'>{stats.active}</div>
            <div className='text-xs text-muted-foreground'>Active (this page)</div>
          </CardContent>
        </Card>
        <Card className='border-yellow-500/20 bg-yellow-500/5'>
          <CardContent className='p-4'>
            <div className='text-2xl font-bold text-yellow-400'>{stats.avgCalories}</div>
            <div className='text-xs text-muted-foreground'>Avg Calories</div>
          </CardContent>
        </Card>
        <Card className='border-blue-500/20 bg-blue-500/5'>
          <CardContent className='p-4'>
            <div className='text-2xl font-bold text-blue-400'>{stats.cuisines}</div>
            <div className='text-xs text-muted-foreground'>Cuisines (this page)</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className='flex flex-wrap gap-3'>
        <div className='relative flex-1 min-w-[200px]'>
          <Search className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
          <Input
            placeholder='Search recipes...'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className='pl-9'
          />
        </div>
        <Select value={filterCuisine} onValueChange={setFilterCuisine}>
          <SelectTrigger className='w-[160px]'>
            <Filter className='h-4 w-4 mr-1' />
            <SelectValue placeholder='Cuisine' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All Cuisines</SelectItem>
            {CUISINE_OPTIONS.map((c) => (
              <SelectItem key={c} value={c}>
                {c.replace(/_/g, ' ')}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterMealType} onValueChange={setFilterMealType}>
          <SelectTrigger className='w-[160px]'>
            <SelectValue placeholder='Meal Type' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All Types</SelectItem>
            {MEAL_TYPE_OPTIONS.map((m) => (
              <SelectItem key={m} value={m}>
                {m.replace(/_/g, ' ')}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterActive} onValueChange={setFilterActive}>
          <SelectTrigger className='w-[130px]'>
            <SelectValue placeholder='Status' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All Status</SelectItem>
            <SelectItem value='true'>Active</SelectItem>
            <SelectItem value='false'>Inactive</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterSource} onValueChange={setFilterSource}>
          <SelectTrigger className='w-[150px]'>
            <SelectValue placeholder='Source' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All Sources</SelectItem>
            <SelectItem value='ethiopian-recipes'>Ethiopian Recipes</SelectItem>
            <SelectItem value='recipes-db'>Recipes DB</SelectItem>
            <SelectItem value='custom'>Custom</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <CardContent className='p-0'>
          {loading ? (
            <div className='flex items-center justify-center py-16'>
              <Loader2 className='h-8 w-8 animate-spin text-muted-foreground' />
            </div>
          ) : recipes.length === 0 ? (
            <div className='flex flex-col items-center justify-center py-16 text-muted-foreground'>
              <Utensils className='h-12 w-12 mb-3 opacity-30' />
              <p className='font-medium'>No recipes found</p>
              <p className='text-sm'>Add your first recipe to build the meal database</p>
              <Button className='mt-4' onClick={openCreate}>
                <Plus className='h-4 w-4 mr-1' /> Add Recipe
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Cuisine / Type</TableHead>
                  <TableHead>Nutrition</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Tags</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className='w-[60px]' />
                </TableRow>
              </TableHeader>
              <TableBody>
                {recipes.map((r) => (
                  <TableRow key={r.id} className='group'>
                    <TableCell>
                      <div className='font-medium'>{r.name}</div>
                      {r.description && (
                        <div className='text-xs text-muted-foreground line-clamp-1 max-w-[220px]'>
                          {r.description}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className='flex flex-wrap gap-1'>
                        {r.cuisine.slice(0, 2).map((c) => (
                          <Badge
                            key={c}
                            variant='outline'
                            className='text-xs text-orange-500 border-orange-500/30'
                          >
                            {c.replace(/_/g, ' ')}
                          </Badge>
                        ))}
                      </div>
                      <div className='flex flex-wrap gap-1 mt-1'>
                        {r.mealType.slice(0, 2).map((m) => (
                          <Badge key={m} variant='secondary' className='text-xs'>
                            {m.replace(/_/g, ' ')}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='flex items-center gap-1 text-sm'>
                        <Flame className='h-3 w-3 text-orange-400' />
                        <span className='font-medium'>{r.calories}</span>
                        <span className='text-muted-foreground text-xs'>kcal</span>
                      </div>
                      <div className='flex items-center gap-1 text-xs text-muted-foreground'>
                        <Beef className='h-3 w-3' />
                        {r.proteinG}g P · {r.carbsG}g C · {r.fatG}g F
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='flex items-center gap-1 text-xs text-muted-foreground'>
                        <Clock className='h-3 w-3' />
                        {r.prepTimeMin + r.cookTimeMin} min
                      </div>
                      <div className='text-xs text-muted-foreground mt-0.5'>
                        {r.servings} serving{r.servings !== 1 ? 's' : ''}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='flex flex-wrap gap-1'>
                        {r.dietaryTags.slice(0, 2).map((t) => (
                          <Badge key={t} variant='secondary' className='text-xs text-green-600'>
                            {t.replace(/_/g, ' ')}
                          </Badge>
                        ))}
                        {r.dietaryTags.length > 2 && (
                          <Badge variant='secondary' className='text-xs'>
                            +{r.dietaryTags.length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='flex items-center gap-2'>
                        <Switch
                          checked={r.isActive}
                          onCheckedChange={() => handleToggleActive(r)}
                          className='scale-75'
                        />
                        {r.isActive ? (
                          <CheckCircle className='h-4 w-4 text-green-500' />
                        ) : (
                          <XCircle className='h-4 w-4 text-muted-foreground' />
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant='ghost' size='icon' className='h-8 w-8'>
                            <MoreVertical className='h-4 w-4' />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end'>
                          <DropdownMenuItem
                            onClick={() => {
                              setPreviewRecipe(r);
                              setPreviewOpen(true);
                            }}
                          >
                            <Eye className='h-4 w-4 mr-2' /> View
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(r)}>
                            <Edit className='h-4 w-4 mr-2' /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className='text-red-500'
                            onClick={() => setDeleteConfirmId(r.id)}
                          >
                            <Trash2 className='h-4 w-4 mr-2' /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className='flex items-center justify-between px-4 py-3 border-t'>
            <p className='text-sm text-muted-foreground'>
              Page {page} of {totalPages} · {total} total recipes
            </p>
            <div className='flex gap-2'>
              <Button
                variant='outline'
                size='sm'
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className='h-4 w-4' />
              </Button>
              <Button
                variant='outline'
                size='sm'
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className='h-4 w-4' />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className='max-w-3xl max-h-[90vh] overflow-y-auto'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2'>
              <Utensils className='h-5 w-5 text-orange-500' />
              {editingRecipe ? 'Edit Recipe' : 'Add Recipe'}
            </DialogTitle>
            <DialogDescription>
              Fill in the recipe details. This will be available for AI meal plan generation.
            </DialogDescription>
          </DialogHeader>

          <div className='space-y-5 py-2'>
            {/* Basic Info */}
            <div className='grid grid-cols-2 gap-4'>
              <div className='col-span-2 space-y-2'>
                <Label>Recipe Name *</Label>
                <Input
                  placeholder='e.g. Ethiopian Lentil Stew (Misir Wot)'
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className='col-span-2 space-y-2'>
                <Label>Description</Label>
                <Textarea
                  placeholder='Brief description of the recipe...'
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  rows={2}
                  className='resize-none'
                />
              </div>
            </div>

            {/* Cuisine & Meal Type */}
            <div className='space-y-2'>
              <Label>Cuisine *</Label>
              <div className='flex flex-wrap gap-2'>
                {CUISINE_OPTIONS.map((c) => (
                  <Badge
                    key={c}
                    variant={form.cuisine.includes(c) ? 'default' : 'outline'}
                    className='cursor-pointer'
                    onClick={() => toggleArrayField('cuisine', c)}
                  >
                    {c.replace(/_/g, ' ')}
                  </Badge>
                ))}
              </div>
            </div>

            <div className='space-y-2'>
              <Label>Meal Type *</Label>
              <div className='flex flex-wrap gap-2'>
                {MEAL_TYPE_OPTIONS.map((m) => (
                  <Badge
                    key={m}
                    variant={form.mealType.includes(m) ? 'default' : 'outline'}
                    className='cursor-pointer'
                    onClick={() => toggleArrayField('mealType', m)}
                  >
                    {m.replace(/_/g, ' ')}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Nutrition & Timing */}
            <div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
              <div className='space-y-1'>
                <Label className='text-xs'>Servings</Label>
                <Input
                  type='number'
                  min={1}
                  value={form.servings}
                  onChange={(e) => setForm((f) => ({ ...f, servings: Number(e.target.value) }))}
                />
              </div>
              <div className='space-y-1'>
                <Label className='text-xs'>Prep (min)</Label>
                <Input
                  type='number'
                  min={0}
                  value={form.prepTimeMin}
                  onChange={(e) => setForm((f) => ({ ...f, prepTimeMin: Number(e.target.value) }))}
                />
              </div>
              <div className='space-y-1'>
                <Label className='text-xs'>Cook (min)</Label>
                <Input
                  type='number'
                  min={0}
                  value={form.cookTimeMin}
                  onChange={(e) => setForm((f) => ({ ...f, cookTimeMin: Number(e.target.value) }))}
                />
              </div>
              <div className='space-y-1'>
                <Label className='text-xs'>Calories</Label>
                <Input
                  type='number'
                  min={0}
                  value={form.calories}
                  onChange={(e) => setForm((f) => ({ ...f, calories: Number(e.target.value) }))}
                />
              </div>
              <div className='space-y-1'>
                <Label className='text-xs'>Protein (g)</Label>
                <Input
                  type='number'
                  min={0}
                  step={0.1}
                  value={form.proteinG}
                  onChange={(e) => setForm((f) => ({ ...f, proteinG: Number(e.target.value) }))}
                />
              </div>
              <div className='space-y-1'>
                <Label className='text-xs'>Carbs (g)</Label>
                <Input
                  type='number'
                  min={0}
                  step={0.1}
                  value={form.carbsG}
                  onChange={(e) => setForm((f) => ({ ...f, carbsG: Number(e.target.value) }))}
                />
              </div>
              <div className='space-y-1'>
                <Label className='text-xs'>Fat (g)</Label>
                <Input
                  type='number'
                  min={0}
                  step={0.1}
                  value={form.fatG}
                  onChange={(e) => setForm((f) => ({ ...f, fatG: Number(e.target.value) }))}
                />
              </div>
              <div className='space-y-1'>
                <Label className='text-xs'>Fiber (g)</Label>
                <Input
                  type='number'
                  min={0}
                  step={0.1}
                  value={form.fiberG}
                  onChange={(e) => setForm((f) => ({ ...f, fiberG: Number(e.target.value) }))}
                />
              </div>
            </div>

            {/* Ingredients */}
            <div className='space-y-2'>
              <Label>Ingredients * (one per line)</Label>
              <Textarea
                placeholder='1 cup red lentils&#10;2 tbsp berbere spice&#10;1 onion, diced'
                value={form.ingredients}
                onChange={(e) => setForm((f) => ({ ...f, ingredients: e.target.value }))}
                rows={6}
                className='font-mono text-sm resize-none'
              />
            </div>

            {/* Instructions */}
            <div className='space-y-2'>
              <Label>Instructions (one step per line)</Label>
              <Textarea
                placeholder='Rinse lentils and drain.&#10;Sauté onions until golden...'
                value={form.instructions}
                onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))}
                rows={5}
                className='font-mono text-sm resize-none'
              />
            </div>

            {/* Dietary Tags */}
            <div className='space-y-2'>
              <Label>Dietary Tags</Label>
              <div className='flex flex-wrap gap-2'>
                {DIETARY_TAG_OPTIONS.map((t) => (
                  <Badge
                    key={t}
                    variant={form.dietaryTags.includes(t) ? 'default' : 'outline'}
                    className={`cursor-pointer ${form.dietaryTags.includes(t) ? 'bg-green-600 hover:bg-green-700' : ''}`}
                    onClick={() => toggleArrayField('dietaryTags', t)}
                  >
                    {t.replace(/_/g, ' ')}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Allergens & URLs */}
            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-2'>
                <Label>Allergens (comma-separated)</Label>
                <Input
                  placeholder='gluten, dairy, nuts'
                  value={form.allergens}
                  onChange={(e) => setForm((f) => ({ ...f, allergens: e.target.value }))}
                />
              </div>
              <div className='space-y-2'>
                <Label>Image URL</Label>
                <Input
                  placeholder='https://...'
                  value={form.imageUrl}
                  onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                />
              </div>
              <div className='col-span-2 space-y-2'>
                <Label>Source URL</Label>
                <Input
                  placeholder='https://source-site.com/recipe'
                  value={form.sourceUrl}
                  onChange={(e) => setForm((f) => ({ ...f, sourceUrl: e.target.value }))}
                />
              </div>
            </div>

            <div className='flex items-center gap-3'>
              <Switch
                checked={form.isActive}
                onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))}
              />
              <Label>Active (available for AI meal generation)</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant='outline' onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className='bg-orange-600 hover:bg-orange-700'
            >
              {saving ? <Loader2 className='h-4 w-4 mr-2 animate-spin' /> : null}
              {editingRecipe ? 'Save Changes' : 'Create Recipe'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className='max-w-2xl max-h-[80vh] overflow-y-auto'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2'>
              <Utensils className='h-5 w-5 text-orange-500' />
              {previewRecipe?.name}
            </DialogTitle>
          </DialogHeader>
          {previewRecipe && (
            <div className='space-y-4'>
              <div className='flex flex-wrap gap-2'>
                {previewRecipe.cuisine.map((c) => (
                  <Badge key={c} variant='outline' className='text-orange-500'>
                    {c}
                  </Badge>
                ))}
                {previewRecipe.mealType.map((m) => (
                  <Badge key={m} variant='secondary'>
                    {m.replace(/_/g, ' ')}
                  </Badge>
                ))}
                <Badge variant={previewRecipe.isActive ? 'default' : 'secondary'}>
                  {previewRecipe.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>

              {previewRecipe.description && (
                <p className='text-sm text-muted-foreground bg-muted/40 p-3 rounded-lg border border-border/50'>
                  {previewRecipe.description}
                </p>
              )}

              {/* Cooking Video Demonstration */}
              <div className='space-y-2'>
                <Label className='text-xs text-muted-foreground uppercase tracking-wide flex items-center justify-between'>
                  <span>🎥 Real Human Cooking Demonstration</span>
                  {ytLoading && (
                    <span className='text-orange-500 text-xs flex items-center gap-1'>
                      <Loader2 className='h-3 w-3 animate-spin' /> Loading Video...
                    </span>
                  )}
                </Label>
                {ytVideoId ? (
                  <div className='rounded-xl overflow-hidden border border-border bg-slate-950 aspect-video relative shadow-inner'>
                    <iframe
                      src={`https://www.youtube.com/embed/${ytVideoId}?autoplay=0&rel=0`}
                      title='YouTube video player'
                      className='absolute inset-0 w-full h-full border-0'
                      allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className='rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center text-sm text-muted-foreground'>
                    {ytLoading ? 'Searching for recipe video...' : 'No recipe video found.'}
                  </div>
                )}
              </div>

              <div className='grid grid-cols-4 gap-3'>
                {[
                  { label: 'Calories', value: previewRecipe.calories, unit: 'kcal' },
                  { label: 'Protein', value: `${previewRecipe.proteinG}g`, unit: '' },
                  { label: 'Carbs', value: `${previewRecipe.carbsG}g`, unit: '' },
                  { label: 'Fat', value: `${previewRecipe.fatG}g`, unit: '' }
                ].map((s) => (
                  <div key={s.label} className='bg-muted rounded-lg p-3 text-center'>
                    <div className='text-lg font-bold'>{s.value}</div>
                    <div className='text-xs text-muted-foreground'>
                      {s.label} {s.unit}
                    </div>
                  </div>
                ))}
              </div>
              <div>
                <Label className='text-xs text-muted-foreground uppercase tracking-wide'>
                  Ingredients
                </Label>
                <ul className='mt-2 space-y-1'>
                  {previewRecipe.ingredients.map((ing: any, i) => {
                    if (typeof ing === 'string') {
                      return (
                        <li key={i} className='text-sm flex gap-2'>
                          <span className='text-muted-foreground'>•</span> {ing}
                        </li>
                      );
                    }
                    if (typeof ing === 'object' && ing !== null) {
                      const amountStr = ing.amount ? `${ing.amount} ` : '';
                      const unitStr = ing.unit ? `${ing.unit} ` : '';
                      const notesStr = ing.notes ? ` (${ing.notes})` : '';
                      return (
                        <li key={i} className='text-sm flex gap-2'>
                          <span className='text-muted-foreground'>•</span>
                          <span>
                            <strong>
                              {amountStr}
                              {unitStr}
                            </strong>
                            {ing.name}
                            {notesStr}
                          </span>
                        </li>
                      );
                    }
                    return null;
                  })}
                </ul>
              </div>
              {previewRecipe.instructions.length > 0 && (
                <div>
                  <Label className='text-xs text-muted-foreground uppercase tracking-wide'>
                    Instructions
                  </Label>
                  <ol className='mt-2 space-y-2.5 list-none'>
                    {previewRecipe.instructions.map((step, i) => (
                      <li
                        key={i}
                        className='text-sm flex gap-3 items-start bg-muted/20 p-2.5 rounded-lg border border-border/30'
                      >
                        <span className='flex items-center justify-center h-5 w-5 rounded-full bg-orange-500/20 text-orange-600 text-xs font-bold shrink-0 mt-0.5'>
                          {i + 1}
                        </span>
                        <span className='text-muted-foreground leading-relaxed'>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              {previewRecipe.dietaryTags.length > 0 && (
                <div className='flex flex-wrap gap-2'>
                  {previewRecipe.dietaryTags.map((t) => (
                    <Badge key={t} variant='secondary' className='text-green-600'>
                      {t.replace(/_/g, ' ')}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <Dialog open={!!deleteConfirmId} onOpenChange={() => setDeleteConfirmId(null)}>
        <DialogContent className='max-w-sm'>
          <DialogHeader>
            <DialogTitle>Delete Recipe?</DialogTitle>
            <DialogDescription>
              Soft delete deactivates the recipe. Hard delete is permanent.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className='flex gap-2'>
            <Button variant='outline' onClick={() => setDeleteConfirmId(null)}>
              Cancel
            </Button>
            <Button
              variant='outline'
              className='border-red-500/50 text-red-500 hover:bg-red-500/10'
              onClick={() => deleteConfirmId && handleDelete(deleteConfirmId, false)}
            >
              Deactivate
            </Button>
            <Button
              variant='destructive'
              onClick={() => deleteConfirmId && handleDelete(deleteConfirmId, true)}
            >
              Delete Permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
