'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Brain,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Copy,
  Eye,
  Globe,
  Utensils,
  Dumbbell,
  MessageSquare,
  Shield,
  TrendingUp,
  CheckCircle,
  XCircle,
  Star,
  Loader2,
  RefreshCw,
  Filter,
  Sparkles
} from 'lucide-react';
import { toast } from 'sonner';

const CATEGORIES = [
  { value: 'MEAL_PLANNING', label: 'Meal Planning', icon: Utensils, color: 'text-orange-500' },
  { value: 'TRAINING_DESIGN', label: 'Training Design', icon: Dumbbell, color: 'text-blue-500' },
  { value: 'COACHING', label: 'Coaching', icon: MessageSquare, color: 'text-purple-500' },
  { value: 'SAFETY_CHECK', label: 'Safety Check', icon: Shield, color: 'text-red-500' },
  { value: 'ADAPTATION', label: 'Adaptation', icon: TrendingUp, color: 'text-green-500' }
];

const COUNTRIES = [
  { code: '', label: 'Global (All Countries)' },
  { code: 'ET', label: '🇪🇹 Ethiopia' },
  { code: 'US', label: '🇺🇸 United States' },
  { code: 'KE', label: '🇰🇪 Kenya' },
  { code: 'NG', label: '🇳🇬 Nigeria' },
  { code: 'GH', label: '🇬🇭 Ghana' },
  { code: 'ZA', label: '🇿🇦 South Africa' },
  { code: 'EG', label: '🇪🇬 Egypt' },
  { code: 'GB', label: '🇬🇧 United Kingdom' },
  { code: 'DE', label: '🇩🇪 Germany' },
  { code: 'FR', label: '🇫🇷 France' },
  { code: 'IN', label: '🇮🇳 India' },
  { code: 'BR', label: '🇧🇷 Brazil' },
  { code: 'AE', label: '🇦🇪 UAE' }
];

interface SystemPrompt {
  id: string;
  name: string;
  category: string;
  countryCode?: string;
  systemPrompt: string;
  contextVariables: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const emptyForm = {
  name: '',
  category: 'MEAL_PLANNING',
  countryCode: '',
  systemPrompt: '',
  contextVariables: [] as string[],
  isActive: true
};

export function SystemPromptManager() {
  const [prompts, setPrompts] = useState<SystemPrompt[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterCountry, setFilterCountry] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [editingPrompt, setEditingPrompt] = useState<SystemPrompt | null>(null);
  const [previewPrompt, setPreviewPrompt] = useState<SystemPrompt | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [varInput, setVarInput] = useState('');

  const fetchPrompts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterCategory !== 'all') params.set('category', filterCategory);
      if (filterCountry !== 'all') params.set('country', filterCountry);
      const res = await fetch(`/api/admin/system-prompts?${params}`);
      const data = await res.json();
      if (data.success) setPrompts(data.prompts);
    } catch {
      toast.error('Failed to load system prompts');
    } finally {
      setLoading(false);
    }
  }, [filterCategory, filterCountry]);

  useEffect(() => {
    fetchPrompts();
  }, [fetchPrompts]);

  const openCreate = () => {
    setEditingPrompt(null);
    setForm(emptyForm);
    setVarInput('');
    setDialogOpen(true);
  };

  const openEdit = (p: SystemPrompt) => {
    setEditingPrompt(p);
    setForm({
      name: p.name,
      category: p.category,
      countryCode: p.countryCode || '',
      systemPrompt: p.systemPrompt,
      contextVariables: p.contextVariables || [],
      isActive: p.isActive
    });
    setVarInput('');
    setDialogOpen(true);
  };

  const openPreview = (p: SystemPrompt) => {
    setPreviewPrompt(p);
    setPreviewOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.systemPrompt.trim()) {
      toast.error('Name and system prompt are required');
      return;
    }
    setSaving(true);
    try {
      const method = editingPrompt ? 'PUT' : 'POST';
      const body = editingPrompt ? { id: editingPrompt.id, ...form } : form;
      const res = await fetch('/api/admin/system-prompts', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      toast.success(editingPrompt ? 'Prompt updated!' : 'Prompt created!');
      setDialogOpen(false);
      fetchPrompts();
    } catch (e: any) {
      toast.error(e.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/system-prompts?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      toast.success('Prompt deleted');
      setDeleteConfirmId(null);
      fetchPrompts();
    } catch (e: any) {
      toast.error(e.message || 'Delete failed');
    }
  };

  const handleToggleActive = async (p: SystemPrompt) => {
    try {
      const res = await fetch('/api/admin/system-prompts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: p.id, isActive: !p.isActive })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      toast.success(`Prompt ${!p.isActive ? 'activated' : 'deactivated'}`);
      fetchPrompts();
    } catch (e: any) {
      toast.error(e.message || 'Toggle failed');
    }
  };

  const handleDuplicate = (p: SystemPrompt) => {
    setEditingPrompt(null);
    setForm({
      name: `${p.name} (Copy)`,
      category: p.category,
      countryCode: p.countryCode || '',
      systemPrompt: p.systemPrompt,
      contextVariables: p.contextVariables || [],
      isActive: false
    });
    setDialogOpen(true);
  };

  const addVariable = () => {
    const v = varInput.trim();
    if (v && !form.contextVariables.includes(v)) {
      setForm((f) => ({ ...f, contextVariables: [...f.contextVariables, v] }));
    }
    setVarInput('');
  };

  const removeVariable = (v: string) => {
    setForm((f) => ({ ...f, contextVariables: f.contextVariables.filter((x) => x !== v) }));
  };

  const filtered = prompts.filter((p) => {
    const q = searchQuery.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.systemPrompt.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  const getCategoryInfo = (cat: string) => CATEGORIES.find((c) => c.value === cat);
  const getCountryLabel = (code?: string) => {
    if (!code) return 'Global';
    return COUNTRIES.find((c) => c.code === code)?.label || code;
  };

  const stats = {
    total: prompts.length,
    active: prompts.filter((p) => p.isActive).length,
    byCategory: CATEGORIES.map((c) => ({
      ...c,
      count: prompts.filter((p) => p.category === c.value).length
    }))
  };

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold flex items-center gap-2'>
            <Brain className='h-6 w-6 text-purple-500' />
            System Prompt Manager
          </h1>
          <p className='text-muted-foreground text-sm mt-1'>
            Manage AI system prompts by category, country, and user behavior
          </p>
        </div>
        <div className='flex gap-2'>
          <Button variant='outline' size='sm' onClick={fetchPrompts}>
            <RefreshCw className='h-4 w-4 mr-1' /> Refresh
          </Button>
          <Button size='sm' onClick={openCreate} className='bg-purple-600 hover:bg-purple-700'>
            <Plus className='h-4 w-4 mr-1' /> New Prompt
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
        <Card className='border-purple-500/20 bg-purple-500/5'>
          <CardContent className='p-4'>
            <div className='text-2xl font-bold text-purple-400'>{stats.total}</div>
            <div className='text-xs text-muted-foreground'>Total Prompts</div>
          </CardContent>
        </Card>
        <Card className='border-green-500/20 bg-green-500/5'>
          <CardContent className='p-4'>
            <div className='text-2xl font-bold text-green-400'>{stats.active}</div>
            <div className='text-xs text-muted-foreground'>Active</div>
          </CardContent>
        </Card>
        <Card className='border-orange-500/20 bg-orange-500/5'>
          <CardContent className='p-4'>
            <div className='text-2xl font-bold text-orange-400'>
              {stats.byCategory.find((c) => c.value === 'MEAL_PLANNING')?.count || 0}
            </div>
            <div className='text-xs text-muted-foreground'>Meal Prompts</div>
          </CardContent>
        </Card>
        <Card className='border-blue-500/20 bg-blue-500/5'>
          <CardContent className='p-4'>
            <div className='text-2xl font-bold text-blue-400'>
              {stats.byCategory.find((c) => c.value === 'TRAINING_DESIGN')?.count || 0}
            </div>
            <div className='text-xs text-muted-foreground'>Training Prompts</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className='flex flex-wrap gap-3'>
        <div className='relative flex-1 min-w-[200px]'>
          <Search className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
          <Input
            placeholder='Search prompts...'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className='pl-9'
          />
        </div>
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className='w-[180px]'>
            <Filter className='h-4 w-4 mr-1' />
            <SelectValue placeholder='Category' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All Categories</SelectItem>
            {CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterCountry} onValueChange={setFilterCountry}>
          <SelectTrigger className='w-[180px]'>
            <Globe className='h-4 w-4 mr-1' />
            <SelectValue placeholder='Country' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All Countries</SelectItem>
            {COUNTRIES.filter((c) => c.code).map((c) => (
              <SelectItem key={c.code} value={c.code}>
                {c.label}
              </SelectItem>
            ))}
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
          ) : filtered.length === 0 ? (
            <div className='flex flex-col items-center justify-center py-16 text-muted-foreground'>
              <Brain className='h-12 w-12 mb-3 opacity-30' />
              <p className='font-medium'>No prompts found</p>
              <p className='text-sm'>Create your first system prompt to get started</p>
              <Button className='mt-4' onClick={openCreate}>
                <Plus className='h-4 w-4 mr-1' /> Create Prompt
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Country</TableHead>
                  <TableHead>Variables</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className='w-[60px]' />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((p) => {
                  const cat = getCategoryInfo(p.category);
                  const Icon = cat?.icon || Brain;
                  return (
                    <TableRow key={p.id} className='group'>
                      <TableCell>
                        <div className='font-medium'>{p.name}</div>
                        <div className='text-xs text-muted-foreground line-clamp-1 max-w-[280px]'>
                          {p.systemPrompt}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant='outline' className='gap-1'>
                          <Icon className={`h-3 w-3 ${cat?.color}`} />
                          {cat?.label || p.category}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className='text-sm'>{getCountryLabel(p.countryCode)}</span>
                      </TableCell>
                      <TableCell>
                        <div className='flex flex-wrap gap-1'>
                          {(p.contextVariables || []).slice(0, 3).map((v) => (
                            <Badge key={v} variant='secondary' className='text-xs'>
                              {v}
                            </Badge>
                          ))}
                          {(p.contextVariables || []).length > 3 && (
                            <Badge variant='secondary' className='text-xs'>
                              +{(p.contextVariables || []).length - 3}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='flex items-center gap-2'>
                          <Switch
                            checked={p.isActive}
                            onCheckedChange={() => handleToggleActive(p)}
                            className='scale-75'
                          />
                          {p.isActive ? (
                            <CheckCircle className='h-4 w-4 text-green-500' />
                          ) : (
                            <XCircle className='h-4 w-4 text-muted-foreground' />
                          )}
                        </div>
                      </TableCell>
                      <TableCell className='text-xs text-muted-foreground'>
                        {new Date(p.updatedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant='ghost' size='icon' className='h-8 w-8'>
                              <MoreVertical className='h-4 w-4' />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align='end'>
                            <DropdownMenuItem onClick={() => openPreview(p)}>
                              <Eye className='h-4 w-4 mr-2' /> Preview
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openEdit(p)}>
                              <Edit className='h-4 w-4 mr-2' /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDuplicate(p)}>
                              <Copy className='h-4 w-4 mr-2' /> Duplicate
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className='text-red-500'
                              onClick={() => setDeleteConfirmId(p.id)}
                            >
                              <Trash2 className='h-4 w-4 mr-2' /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className='max-w-3xl max-h-[90vh] overflow-y-auto'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2'>
              <Sparkles className='h-5 w-5 text-purple-500' />
              {editingPrompt ? 'Edit System Prompt' : 'Create System Prompt'}
            </DialogTitle>
            <DialogDescription>
              Configure AI behavior for specific categories, countries, and user segments
            </DialogDescription>
          </DialogHeader>

          <div className='space-y-5 py-2'>
            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-2'>
                <Label>Prompt Name *</Label>
                <Input
                  placeholder='e.g. Ethiopian Meal Planning'
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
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
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className='space-y-2'>
              <Label>Target Country</Label>
              <Select
                value={form.countryCode || 'global'}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, countryCode: v === 'global' ? '' : v }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='global'>🌍 Global (All Countries)</SelectItem>
                  {COUNTRIES.filter((c) => c.code).map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className='space-y-2'>
              <Label>System Prompt *</Label>
              <Textarea
                placeholder='You are an expert nutritionist specializing in Ethiopian cuisine...'
                value={form.systemPrompt}
                onChange={(e) => setForm((f) => ({ ...f, systemPrompt: e.target.value }))}
                rows={10}
                className='font-mono text-sm resize-none'
              />
              <p className='text-xs text-muted-foreground'>
                {(form.systemPrompt ?? '').length} characters · Use {'{variable}'} syntax for
                dynamic values
              </p>
            </div>

            <div className='space-y-2'>
              <Label>Context Variables</Label>
              <div className='flex gap-2'>
                <Input
                  placeholder='e.g. userCountry, userGoal, culturalContext'
                  value={varInput}
                  onChange={(e) => setVarInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addVariable())}
                />
                <Button type='button' variant='outline' onClick={addVariable}>
                  Add
                </Button>
              </div>
              <div className='flex flex-wrap gap-2 mt-2'>
                {form.contextVariables.map((v) => (
                  <Badge
                    key={v}
                    variant='secondary'
                    className='gap-1 cursor-pointer'
                    onClick={() => removeVariable(v)}
                  >
                    {v} ×
                  </Badge>
                ))}
              </div>
            </div>

            <div className='flex items-center gap-3'>
              <Switch
                checked={form.isActive}
                onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))}
              />
              <Label>Active (prompt will be used in AI generation)</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant='outline' onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className='bg-purple-600 hover:bg-purple-700'
            >
              {saving ? <Loader2 className='h-4 w-4 mr-2 animate-spin' /> : null}
              {editingPrompt ? 'Save Changes' : 'Create Prompt'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className='max-w-2xl max-h-[80vh] overflow-y-auto'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2'>
              <Eye className='h-5 w-5' />
              {previewPrompt?.name}
            </DialogTitle>
          </DialogHeader>
          {previewPrompt && (
            <div className='space-y-4'>
              <div className='flex gap-2 flex-wrap'>
                <Badge variant='outline'>{getCategoryInfo(previewPrompt.category)?.label}</Badge>
                <Badge variant='outline'>{getCountryLabel(previewPrompt.countryCode)}</Badge>
                <Badge variant={previewPrompt.isActive ? 'default' : 'secondary'}>
                  {previewPrompt.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <div className='bg-muted rounded-lg p-4'>
                <pre className='text-sm whitespace-pre-wrap font-mono'>
                  {previewPrompt.systemPrompt}
                </pre>
              </div>
              {previewPrompt.contextVariables?.length > 0 && (
                <div>
                  <Label className='text-xs text-muted-foreground'>Context Variables</Label>
                  <div className='flex flex-wrap gap-2 mt-1'>
                    {previewPrompt.contextVariables.map((v) => (
                      <Badge key={v} variant='secondary'>
                        {v}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={!!deleteConfirmId} onOpenChange={() => setDeleteConfirmId(null)}>
        <DialogContent className='max-w-sm'>
          <DialogHeader>
            <DialogTitle>Delete Prompt?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. The prompt will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant='outline' onClick={() => setDeleteConfirmId(null)}>
              Cancel
            </Button>
            <Button
              variant='destructive'
              onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
