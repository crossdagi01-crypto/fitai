'use client';

import Image from 'next/image';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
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
  Dumbbell,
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
  Zap
} from 'lucide-react';
import { toast } from 'sonner';

const EXERCISE_TYPES = ['STRENGTH', 'CARDIO', 'FLEXIBILITY', 'BALANCE', 'PLYOMETRIC', 'SPORT'];
const CATEGORIES = [
  'PUSH',
  'PULL',
  'LEGS',
  'CORE',
  'FULL_BODY',
  'UPPER_BODY',
  'LOWER_BODY',
  'SHOULDERS',
  'ARMS',
  'BACK',
  'CHEST',
  'GLUTES'
];
const MUSCLE_OPTIONS = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'core',
  'abs',
  'hip_flexors',
  'lats',
  'traps',
  'rear_delts'
];
const EQUIPMENT_OPTIONS = [
  'NONE',
  'BARBELL',
  'DUMBBELL',
  'KETTLEBELL',
  'MACHINE',
  'CABLE',
  'RESISTANCE_BAND',
  'PULL_UP_BAR',
  'BENCH',
  'RINGS',
  'TRX',
  'MEDICINE_BALL',
  'FOAM_ROLLER',
  'JUMP_ROPE'
];
const DIFFICULTY_OPTIONS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'];
const LOCATION_OPTIONS = ['GYM', 'HOME', 'OUTDOOR', 'ANYWHERE'];

const DIFFICULTY_COLORS: Record<string, string> = {
  BEGINNER: 'text-green-500 border-green-500/30',
  INTERMEDIATE: 'text-yellow-500 border-yellow-500/30',
  ADVANCED: 'text-orange-500 border-orange-500/30',
  EXPERT: 'text-red-500 border-red-500/30'
};

interface Exercise {
  id: string;
  name: string;
  description?: string;
  type: string;
  category: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: string[];
  difficulty: string;
  instructions?: string;
  steps: string[];
  tips: string[];
  videoUrl?: string;
  imageUrl?: string;
  gifUrl?: string;
  workoutLocation: string[];
  isActive: boolean;
  createdAt: string;
}

const emptyForm = {
  name: '',
  description: '',
  type: 'STRENGTH',
  category: 'PUSH',
  primaryMuscles: [] as string[],
  secondaryMuscles: [] as string[],
  equipment: [] as string[],
  difficulty: 'BEGINNER',
  instructions: '',
  steps: '',
  tips: '',
  videoUrl: '',
  imageUrl: '',
  workoutLocation: [] as string[],
  isActive: true
};

export function ExerciseContentManager() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterDifficulty, setFilterDifficulty] = useState('all');
  const [filterActive, setFilterActive] = useState('all');
  const [filterSource, setFilterSource] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [ytVideoId, setYtVideoId] = useState<string | null>(null);
  const [ytLoading, setYtLoading] = useState(false);
  const [previewMode, setPreviewMode] = useState<'video' | 'gif'>('video');

  const fetchExercises = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (searchQuery) params.set('search', searchQuery);
      if (filterType !== 'all') params.set('type', filterType);
      if (filterCategory !== 'all') params.set('category', filterCategory);
      if (filterDifficulty !== 'all') params.set('difficulty', filterDifficulty);
      if (filterActive !== 'all') params.set('isActive', filterActive);
      if (filterSource !== 'all') params.set('dataSource', filterSource);

      const res = await fetch(`/api/admin/exercises?${params}`);
      const data = await res.json();
      if (data.success) {
        setExercises(data.exercises);
        setTotalPages(data.pagination.totalPages);
        setTotal(data.pagination.total);
      }
    } catch {
      toast.error('Failed to load exercises');
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery, filterType, filterCategory, filterDifficulty, filterActive, filterSource]);

  useEffect(() => {
    fetchExercises();
  }, [fetchExercises]);
  useEffect(() => {
    setPage(1);
  }, [searchQuery, filterType, filterCategory, filterDifficulty, filterActive, filterSource]);

  const handleOpenPreview = async (e: Exercise) => {
    setPreviewExercise(e);
    setPreviewOpen(true);
    setYtVideoId(null);
    setYtLoading(true);
    setPreviewMode('video'); // Default to video but let them toggle
    try {
      const res = await fetch(`/api/exercises/youtube?q=${encodeURIComponent(e.name)}`);
      const data = await res.json();
      if (data.success) {
        setYtVideoId(data.videoId);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setYtLoading(false);
    }
  };

  const openCreate = () => {
    setEditingExercise(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (e: Exercise) => {
    setEditingExercise(e);
    setForm({
      name: e.name,
      description: e.description || '',
      type: e.type,
      category: e.category,
      primaryMuscles: e.primaryMuscles,
      secondaryMuscles: e.secondaryMuscles,
      equipment: e.equipment,
      difficulty: e.difficulty,
      instructions: e.instructions || '',
      steps: e.steps.join('\n'),
      tips: e.tips.join('\n'),
      videoUrl: e.videoUrl || '',
      imageUrl: e.imageUrl || '',
      workoutLocation: e.workoutLocation,
      isActive: e.isActive
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.type || !form.category || form.primaryMuscles.length === 0) {
      toast.error('Name, type, category and at least one primary muscle are required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        type: form.type,
        category: form.category,
        primaryMuscles: form.primaryMuscles,
        secondaryMuscles: form.secondaryMuscles,
        equipment: form.equipment,
        difficulty: form.difficulty,
        instructions: form.instructions,
        steps: form.steps
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        tips: form.tips
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        videoUrl: form.videoUrl || undefined,
        imageUrl: form.imageUrl || undefined,
        workoutLocation: form.workoutLocation,
        isActive: form.isActive
      };

      const method = editingExercise ? 'PUT' : 'POST';
      const body = editingExercise ? { id: editingExercise.id, ...payload } : payload;

      const res = await fetch('/api/admin/exercises', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      toast.success(editingExercise ? 'Exercise updated!' : 'Exercise created!');
      setDialogOpen(false);
      fetchExercises();
    } catch (e: any) {
      toast.error(e.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, hard = false) => {
    try {
      const url = hard
        ? `/api/admin/exercises?id=${id}&hard=true`
        : `/api/admin/exercises?id=${id}`;
      const res = await fetch(url, { method: 'DELETE' });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      toast.success(hard ? 'Exercise permanently deleted' : 'Exercise deactivated');
      setDeleteConfirmId(null);
      fetchExercises();
    } catch (e: any) {
      toast.error(e.message || 'Delete failed');
    }
  };

  const handleToggleActive = async (e: Exercise) => {
    try {
      const res = await fetch('/api/admin/exercises', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: e.id, isActive: !e.isActive })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      toast.success(`Exercise ${!e.isActive ? 'activated' : 'deactivated'}`);
      fetchExercises();
    } catch (e: any) {
      toast.error((e as any).message || 'Toggle failed');
    }
  };

  const toggleArrayField = (
    field: 'primaryMuscles' | 'secondaryMuscles' | 'equipment' | 'workoutLocation',
    value: string
  ) => {
    setForm((f) => {
      const current = f[field] as string[];
      return {
        ...f,
        [field]: current.includes(value) ? current.filter((x) => x !== value) : [...current, value]
      };
    });
  };

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold flex items-center gap-2'>
            <Dumbbell className='h-6 w-6 text-blue-500' />
            Exercise Content Manager
          </h1>
          <p className='text-muted-foreground text-sm mt-1'>
            Manage the exercise library used for AI training plan generation
          </p>
        </div>
        <div className='flex gap-2'>
          <Button variant='outline' size='sm' onClick={fetchExercises}>
            <RefreshCw className='h-4 w-4 mr-1' /> Refresh
          </Button>
          <Button size='sm' onClick={openCreate} className='bg-blue-600 hover:bg-blue-700'>
            <Plus className='h-4 w-4 mr-1' /> New Exercise
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
        {[
          { value: total, label: 'Total Exercises', color: 'blue' },
          {
            value: exercises.filter((e) => e.isActive).length,
            label: 'Active (page)',
            color: 'green'
          },
          {
            value: exercises.filter((e) => e.type === 'STRENGTH').length,
            label: 'Strength (page)',
            color: 'orange'
          },
          {
            value: exercises.filter((e) => e.type === 'CARDIO').length,
            label: 'Cardio (page)',
            color: 'purple'
          }
        ].map((s) => (
          <Card key={s.label} className={`border-${s.color}-500/20 bg-${s.color}-500/5`}>
            <CardContent className='p-4'>
              <div className={`text-2xl font-bold text-${s.color}-400`}>{s.value}</div>
              <div className='text-xs text-muted-foreground'>{s.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className='flex flex-wrap gap-3'>
        <div className='relative flex-1 min-w-[200px]'>
          <Search className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
          <Input
            placeholder='Search exercises...'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className='pl-9'
          />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className='w-[140px]'>
            <Filter className='h-4 w-4 mr-1' />
            <SelectValue placeholder='Type' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All Types</SelectItem>
            {EXERCISE_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className='w-[140px]'>
            <SelectValue placeholder='Category' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All Categories</SelectItem>
            {CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c.replace(/_/g, ' ')}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterDifficulty} onValueChange={setFilterDifficulty}>
          <SelectTrigger className='w-[140px]'>
            <SelectValue placeholder='Difficulty' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All Levels</SelectItem>
            {DIFFICULTY_OPTIONS.map((d) => (
              <SelectItem key={d} value={d}>
                {d}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterActive} onValueChange={setFilterActive}>
          <SelectTrigger className='w-[120px]'>
            <SelectValue placeholder='Status' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All Status</SelectItem>
            <SelectItem value='true'>Active</SelectItem>
            <SelectItem value='false'>Inactive</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterSource} onValueChange={setFilterSource}>
          <SelectTrigger className='w-[140px]'>
            <SelectValue placeholder='Source' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All Sources</SelectItem>
            <SelectItem value='exercisedb'>ExerciseDB</SelectItem>
            <SelectItem value='longhaul'>Longhaul</SelectItem>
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
          ) : exercises.length === 0 ? (
            <div className='flex flex-col items-center justify-center py-16 text-muted-foreground'>
              <Dumbbell className='h-12 w-12 mb-3 opacity-30' />
              <p className='font-medium'>No exercises found</p>
              <p className='text-sm'>Add exercises to build the training library</p>
              <Button className='mt-4' onClick={openCreate}>
                <Plus className='h-4 w-4 mr-1' /> Add Exercise
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type / Category</TableHead>
                  <TableHead>Muscles</TableHead>
                  <TableHead>Equipment</TableHead>
                  <TableHead>Difficulty</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className='w-[60px]' />
                </TableRow>
              </TableHeader>
              <TableBody>
                {exercises.map((e) => (
                  <TableRow key={e.id} className='group'>
                    <TableCell>
                      <div className='font-medium'>{e.name}</div>
                      {e.description && (
                        <div className='text-xs text-muted-foreground line-clamp-1 max-w-[220px]'>
                          {e.description}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant='outline' className='text-blue-500 border-blue-500/30 text-xs'>
                        {e.type ?? '—'}
                      </Badge>
                      <div className='mt-1'>
                        <Badge variant='secondary' className='text-xs'>
                          {(e.category ?? '').replace(/_/g, ' ') || '—'}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='flex flex-wrap gap-1'>
                        {(e.primaryMuscles ?? []).slice(0, 2).map((m) => (
                          <Badge key={m} variant='outline' className='text-xs text-blue-600'>
                            {m}
                          </Badge>
                        ))}
                        {(e.primaryMuscles ?? []).length > 2 && (
                          <Badge variant='secondary' className='text-xs'>
                            +{(e.primaryMuscles ?? []).length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='flex flex-wrap gap-1'>
                        {(e.equipment ?? []).slice(0, 2).map((eq) => (
                          <Badge key={eq} variant='secondary' className='text-xs'>
                            {(eq ?? '').replace(/_/g, ' ')}
                          </Badge>
                        ))}
                        {(e.equipment ?? []).length > 2 && (
                          <Badge variant='secondary' className='text-xs'>
                            +{(e.equipment ?? []).length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant='outline'
                        className={`text-xs ${DIFFICULTY_COLORS[e.difficulty ?? ''] || ''}`}
                      >
                        <Zap className='h-3 w-3 mr-1' />
                        {e.difficulty ?? '—'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className='flex items-center gap-2'>
                        <Switch
                          checked={e.isActive}
                          onCheckedChange={() => handleToggleActive(e)}
                          className='scale-75'
                        />
                        {e.isActive ? (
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
                          <DropdownMenuItem onClick={() => handleOpenPreview(e)}>
                            <Eye className='h-4 w-4 mr-2' /> View
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(e)}>
                            <Edit className='h-4 w-4 mr-2' /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className='text-red-500'
                            onClick={() => setDeleteConfirmId(e.id)}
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
              Page {page} of {totalPages} · {total} total exercises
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
              <Dumbbell className='h-5 w-5 text-blue-500' />
              {editingExercise ? 'Edit Exercise' : 'Add Exercise'}
            </DialogTitle>
            <DialogDescription>
              Add an exercise to the library. It will be used by the AI training plan generator.
            </DialogDescription>
          </DialogHeader>

          <div className='space-y-5 py-2'>
            <div className='grid grid-cols-2 gap-4'>
              <div className='col-span-2 space-y-2'>
                <Label>Exercise Name *</Label>
                <Input
                  placeholder='e.g. Barbell Back Squat'
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className='col-span-2 space-y-2'>
                <Label>Description</Label>
                <Textarea
                  placeholder='Brief description...'
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  rows={2}
                  className='resize-none'
                />
              </div>
              <div className='space-y-2'>
                <Label>Type *</Label>
                <Select
                  value={form.type}
                  onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXERCISE_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-2'>
                <Label>Category *</Label>
                <Select
                  value={form.category}
                  onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c.replace(/_/g, ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-2'>
                <Label>Difficulty</Label>
                <Select
                  value={form.difficulty}
                  onValueChange={(v) => setForm((f) => ({ ...f, difficulty: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DIFFICULTY_OPTIONS.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className='space-y-2'>
              <Label>Primary Muscles * (click to select)</Label>
              <div className='flex flex-wrap gap-2'>
                {MUSCLE_OPTIONS.map((m) => (
                  <Badge
                    key={m}
                    variant={form.primaryMuscles.includes(m) ? 'default' : 'outline'}
                    className={`cursor-pointer ${form.primaryMuscles.includes(m) ? 'bg-blue-600 hover:bg-blue-700' : ''}`}
                    onClick={() => toggleArrayField('primaryMuscles', m)}
                  >
                    {m.replace(/_/g, ' ')}
                  </Badge>
                ))}
              </div>
            </div>

            <div className='space-y-2'>
              <Label>Secondary Muscles</Label>
              <div className='flex flex-wrap gap-2'>
                {MUSCLE_OPTIONS.map((m) => (
                  <Badge
                    key={m}
                    variant={form.secondaryMuscles.includes(m) ? 'default' : 'outline'}
                    className={`cursor-pointer ${form.secondaryMuscles.includes(m) ? 'bg-slate-600 hover:bg-slate-700' : ''}`}
                    onClick={() => toggleArrayField('secondaryMuscles', m)}
                  >
                    {m.replace(/_/g, ' ')}
                  </Badge>
                ))}
              </div>
            </div>

            <div className='space-y-2'>
              <Label>Equipment</Label>
              <div className='flex flex-wrap gap-2'>
                {EQUIPMENT_OPTIONS.map((eq) => (
                  <Badge
                    key={eq}
                    variant={form.equipment.includes(eq) ? 'default' : 'outline'}
                    className={`cursor-pointer ${form.equipment.includes(eq) ? 'bg-purple-600 hover:bg-purple-700' : ''}`}
                    onClick={() => toggleArrayField('equipment', eq)}
                  >
                    {eq.replace(/_/g, ' ')}
                  </Badge>
                ))}
              </div>
            </div>

            <div className='space-y-2'>
              <Label>Workout Location</Label>
              <div className='flex flex-wrap gap-2'>
                {LOCATION_OPTIONS.map((loc) => (
                  <Badge
                    key={loc}
                    variant={form.workoutLocation.includes(loc) ? 'default' : 'outline'}
                    className='cursor-pointer'
                    onClick={() => toggleArrayField('workoutLocation', loc)}
                  >
                    {loc}
                  </Badge>
                ))}
              </div>
            </div>

            <div className='space-y-2'>
              <Label>General Instructions</Label>
              <Textarea
                placeholder='General form notes and setup instructions...'
                value={form.instructions}
                onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))}
                rows={3}
                className='resize-none'
              />
            </div>

            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-2'>
                <Label>Steps (one per line)</Label>
                <Textarea
                  placeholder='Stand with feet shoulder-width apart&#10;Brace core and take a breath&#10;Lower until thighs are parallel'
                  value={form.steps}
                  onChange={(e) => setForm((f) => ({ ...f, steps: e.target.value }))}
                  rows={5}
                  className='font-mono text-sm resize-none'
                />
              </div>
              <div className='space-y-2'>
                <Label>Tips (one per line)</Label>
                <Textarea
                  placeholder="Keep chest up throughout&#10;Drive knees out&#10;Don't let heels rise"
                  value={form.tips}
                  onChange={(e) => setForm((f) => ({ ...f, tips: e.target.value }))}
                  rows={5}
                  className='font-mono text-sm resize-none'
                />
              </div>
            </div>

            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-2'>
                <Label>Video URL</Label>
                <Input
                  placeholder='https://youtube.com/...'
                  value={form.videoUrl}
                  onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))}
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
            </div>

            <div className='flex items-center gap-3'>
              <Switch
                checked={form.isActive}
                onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))}
              />
              <Label>Active (available for AI training plans)</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant='outline' onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className='bg-blue-600 hover:bg-blue-700'
            >
              {saving ? <Loader2 className='h-4 w-4 mr-2 animate-spin' /> : null}
              {editingExercise ? 'Save Changes' : 'Create Exercise'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className='max-w-2xl max-h-[85vh] overflow-y-auto'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2 text-xl'>
              <Dumbbell className='h-5 w-5 text-blue-500' />
              {previewExercise?.name}
            </DialogTitle>
          </DialogHeader>
          {previewExercise && (
            <div className='space-y-5'>
              <div className='flex flex-wrap gap-2'>
                <Badge variant='outline' className='text-blue-400 border-blue-500/30 bg-blue-500/5'>
                  {previewExercise.type ?? '—'}
                </Badge>
                <Badge variant='secondary'>
                  {(previewExercise.category ?? '').replace(/_/g, ' ') || '—'}
                </Badge>
                <Badge
                  variant='outline'
                  className={DIFFICULTY_COLORS[previewExercise.difficulty ?? ''] ?? ''}
                >
                  {previewExercise.difficulty}
                </Badge>
                <Badge variant={previewExercise.isActive ? 'default' : 'secondary'}>
                  {previewExercise.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>

              {previewExercise.description && (
                <p className='text-sm text-muted-foreground bg-muted/40 p-3 rounded-lg border border-border/50'>
                  {previewExercise.description}
                </p>
              )}

              {/* Preview Mode Selector Switch */}
              {(previewExercise.gifUrl || previewExercise.imageUrl) && ytVideoId && (
                <div className='flex items-center justify-between bg-muted/40 p-3 rounded-lg border border-border/50'>
                  <div className='flex flex-col gap-0.5'>
                    <Label className='text-sm font-medium'>Demonstration Style</Label>
                    <span className='text-xs text-muted-foreground'>
                      Switch between real-human video and classic illustration GIF
                    </span>
                  </div>
                  <div className='flex items-center gap-3'>
                    <span
                      className={`text-xs ${previewMode === 'gif' ? 'text-blue-400 font-semibold' : 'text-muted-foreground'}`}
                    >
                      Classic GIF
                    </span>
                    <Switch
                      checked={previewMode === 'video'}
                      onCheckedChange={(checked) => setPreviewMode(checked ? 'video' : 'gif')}
                    />
                    <span
                      className={`text-xs ${previewMode === 'video' ? 'text-blue-400 font-semibold' : 'text-muted-foreground'}`}
                    >
                      Real Human Video
                    </span>
                  </div>
                </div>
              )}

              {/* Visual Demonstration: YouTube Real Human Video Embed or GIF */}
              <div className='space-y-2'>
                <Label className='text-xs text-muted-foreground uppercase tracking-wide flex items-center justify-between'>
                  <span>
                    {previewMode === 'video'
                      ? '🎥 Real Human Video Demonstration'
                      : '🖼️ Classic Illustration GIF'}
                  </span>
                  {ytLoading && previewMode === 'video' && (
                    <span className='text-blue-400 text-xs flex items-center gap-1'>
                      <Loader2 className='h-3 w-3 animate-spin' /> Loading YouTube Video...
                    </span>
                  )}
                </Label>
                {previewMode === 'video' && ytVideoId ? (
                  <div className='rounded-xl overflow-hidden border border-border bg-slate-950 aspect-video relative shadow-inner'>
                    <iframe
                      src={`https://www.youtube.com/embed/${ytVideoId}?autoplay=0&rel=0`}
                      title='YouTube video player'
                      className='absolute inset-0 w-full h-full border-0'
                      allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
                      allowFullScreen
                    />
                  </div>
                ) : previewExercise.gifUrl || previewExercise.imageUrl ? (
                  <div className='rounded-xl overflow-hidden border border-border bg-slate-950 aspect-video relative flex items-center justify-center max-h-[340px] shadow-inner'>
                    <Image
                      src={previewExercise.gifUrl || previewExercise.imageUrl || ''}
                      alt={previewExercise.name}
                      fill
                      unoptimized
                      className='object-contain'
                    />
                  </div>
                ) : (
                  <div className='rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center text-sm text-muted-foreground'>
                    {previewMode === 'video'
                      ? 'Searching for video demonstration...'
                      : 'No image demonstration found.'}
                  </div>
                )}
              </div>

              <div className='grid grid-cols-2 gap-4'>
                <div>
                  <Label className='text-xs text-muted-foreground uppercase tracking-wide'>
                    Primary Muscles
                  </Label>
                  <div className='flex flex-wrap gap-1 mt-1'>
                    {previewExercise.primaryMuscles.map((m) => (
                      <Badge
                        key={m}
                        variant='outline'
                        className='text-blue-400 border-blue-500/20 bg-blue-500/5 text-xs'
                      >
                        {m}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className='text-xs text-muted-foreground uppercase tracking-wide'>
                    Equipment
                  </Label>
                  <div className='flex flex-wrap gap-1 mt-1'>
                    {(previewExercise.equipment ?? []).map((eq) => (
                      <Badge key={eq} variant='secondary' className='text-xs'>
                        {(eq ?? '').replace(/_/g, ' ')}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              {(previewExercise.steps ?? []).length > 0 && (
                <div className='space-y-2'>
                  <Label className='text-xs text-muted-foreground uppercase tracking-wide'>
                    Step-by-Step Explanation
                  </Label>
                  <ol className='space-y-2.5 list-none'>
                    {(previewExercise.steps ?? []).map((step, i) => (
                      <li
                        key={i}
                        className='text-sm flex gap-3 items-start bg-muted/20 p-2.5 rounded-lg border border-border/30'
                      >
                        <span className='flex items-center justify-center h-5 w-5 rounded-full bg-blue-500/20 text-blue-400 text-xs font-bold shrink-0 mt-0.5'>
                          {i + 1}
                        </span>
                        <span className='text-muted-foreground leading-relaxed'>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {(previewExercise.tips ?? []).length > 0 && (
                <div className='space-y-2'>
                  <Label className='text-xs text-muted-foreground uppercase tracking-wide'>
                    Pro Tips & Safety
                  </Label>
                  <ul className='space-y-2 list-none'>
                    {(previewExercise.tips ?? []).map((tip, i) => (
                      <li
                        key={i}
                        className='text-sm flex gap-3 items-start bg-yellow-500/5 p-2.5 rounded-lg border border-yellow-500/10'
                      >
                        <span className='text-yellow-500 shrink-0'>💡</span>
                        <span className='text-muted-foreground leading-relaxed'>{tip}</span>
                      </li>
                    ))}
                  </ul>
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
            <DialogTitle>Delete Exercise?</DialogTitle>
            <DialogDescription>
              Soft delete deactivates the exercise. Hard delete is permanent.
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
