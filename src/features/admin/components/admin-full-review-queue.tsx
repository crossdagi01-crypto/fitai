'use client';

import { useState, useTransition } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { CustomIcons } from '@/components/custom-icons';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, Edit2, Loader2, Save, Check, Search, Filter } from 'lucide-react';

interface PlanItem {
  id: string;
  type: 'meal' | 'training';
  userId: string;
  userName: string;
  userEmail: string;
  userGoal: string | null;
  weekNumber: number;
  totalKcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  status: string;
  safetyWarnings: string[];
  safetyBlockers: string[];
  hasReview: boolean;
  createdAt: string;
}

interface FoodDetail {
  id?: string;
  foodId: string;
  foodName: string;
  amountG: number | null;
  calories: number | null;
  proteinG: number | null;
  carbsG?: number | null;
  fatG?: number | null;
}

interface MealDetail {
  id: string;
  mealName: string;
  mealNumber: number;
  scheduledAt: string | null;
  totalKcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  foods: FoodDetail[];
  dayNumber: number;
}

interface ExerciseDetail {
  id?: string;
  exerciseName: string;
  sets: number;
  repsTarget: string;
  restSeconds: number;
  tempo: string | null;
  notes: string | null;
}

interface SessionDetail {
  id: string;
  weekNumber: number;
  dayOfWeek: number;
  sessionType: string;
  durationMin: number | null;
  intensityLevel: string | null;
  estimatedKcalBurn: number | null;
  warmupNotes: string | null;
  cooldownNotes: string | null;
  exercises: ExerciseDetail[];
}

interface FullPlanDetail {
  id: string;
  type: 'meal' | 'training';
  totalKcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  notes: string | null;
  shoppingList: string[] | null;
  status: string;
  review: {
    coachMessage: string | null;
  } | null;
  meals: MealDetail[];
  name?: string;
  generalNotes?: string | null;
  sessions?: SessionDetail[];
  user: {
    name: string | null;
    email: string;
    profile: {
      goal: string | null;
      age: number | null;
      sex: string | null;
      weightKg: number | null;
      heightCm: number | null;
    } | null;
    dietary: {
      restrictions: string[];
      allergies: string[];
      cuisines: string[];
      mealCount: number;
    } | null;
  };
}

const STATUS_COLORS: Record<string, string> = {
  PENDING_REVIEW: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  FLAGGED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  UNDER_REVIEW: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  APPROVED: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
};

const GOAL_THEMES: Record<string, { label: string; dot: React.ComponentType<any> }> = {
  HEALTHY: { label: 'Healthy', dot: CustomIcons.Status.Active },
  MUSCLE_GAIN: { label: 'Muscle Gain', dot: CustomIcons.Status.Info },
  WEIGHT_LOSS: { label: 'Weight Loss', dot: CustomIcons.Status.Orange },
  WEIGHT_GAIN: { label: 'Weight Gain', dot: CustomIcons.Status.Purple }
};

const DAY_NAMES_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function AdminFullReviewQueue({ plans: initialPlans }: { plans: PlanItem[] }) {
  const [plans, setPlans] = useState(initialPlans);
  const [isPending, startTransition] = useTransition();
  const [selectedStatusTab, setSelectedStatusTab] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [processingId, setProcessingId] = useState<string | null>(null);

  // View / Edit Modal states
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailData, setDetailData] = useState<FullPlanDetail | null>(null);
  const [activeDayTab, setActiveDayTab] = useState<number>(1);
  const [coachMessageText, setCoachMessageText] = useState('');
  const [shoppingItemsText, setShoppingItemsText] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const handleAction = (planId: string, newStatus: string) => {
    setProcessingId(planId);
    startTransition(async () => {
      try {
        const res = await fetch(`/api/admin/plans/${planId}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: newStatus })
        });
        if (!res.ok) throw new Error();
        setPlans((prev) => prev.map((p) => (p.id === planId ? { ...p, status: newStatus } : p)));
        toast.success(
          newStatus === 'APPROVED'
            ? 'Plan approved successfully'
            : newStatus === 'FLAGGED'
              ? 'Plan flagged for review'
              : 'Plan status updated'
        );
      } catch {
        toast.error('Failed to update plan status');
      } finally {
        setProcessingId(null);
      }
    });
  };

  const handleOpenEditor = async (planId: string) => {
    setEditingPlanId(planId);
    setIsEditorOpen(true);
    setIsLoadingDetail(true);
    setDetailData(null);
    try {
      const res = await fetch(`/api/admin/plans/${planId}`);
      if (!res.ok) throw new Error();
      const data: FullPlanDetail = await res.json();
      setDetailData(data);
      setCoachMessageText(data.review?.coachMessage || '');
      setShoppingItemsText(data.shoppingList || []);
    } catch {
      toast.error('Failed to load plan details');
      setIsEditorOpen(false);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleSavePlan = async (approveImmediate = false) => {
    if (!detailData) return;
    setIsSaving(true);
    try {
      const finalStatus = approveImmediate ? 'APPROVED' : detailData.status;

      let payload: any = {};
      if (detailData.type === 'meal') {
        payload = {
          totalKcal: detailData.totalKcal,
          proteinG: detailData.proteinG,
          carbsG: detailData.carbsG,
          fatG: detailData.fatG,
          notes: detailData.notes || '',
          shoppingList: shoppingItemsText,
          coachMessage: coachMessageText,
          status: finalStatus,
          meals: detailData.meals.map((m) => ({
            id: m.id,
            mealName: m.mealName,
            scheduledAt: m.scheduledAt,
            totalKcal: m.totalKcal,
            proteinG: m.proteinG,
            carbsG: m.carbsG,
            fatG: m.fatG,
            foods: m.foods.map((f) => ({
              id: f.id,
              foodId: f.foodId,
              foodName: f.foodName,
              amountG: f.amountG,
              calories: f.calories,
              proteinG: f.proteinG,
              carbsG: f.carbsG ?? 0,
              fatG: f.fatG ?? 0
            }))
          }))
        };
      } else {
        payload = {
          name: detailData.name,
          generalNotes: coachMessageText || detailData.generalNotes || '',
          status: finalStatus,
          sessions: detailData.sessions?.map((s) => ({
            id: s.id,
            sessionType: s.sessionType,
            durationMin: s.durationMin,
            intensityLevel: s.intensityLevel,
            estimatedKcalBurn: s.estimatedKcalBurn,
            warmupNotes: s.warmupNotes,
            cooldownNotes: s.cooldownNotes,
            exercises: s.exercises.map((ex) => ({
              id: ex.id,
              exerciseName: ex.exerciseName,
              sets: ex.sets,
              repsTarget: ex.repsTarget,
              restSeconds: ex.restSeconds,
              tempo: ex.tempo,
              notes: ex.notes
            }))
          }))
        };
      }

      const res = await fetch(`/api/admin/plans/${detailData.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error();

      toast.success(approveImmediate ? 'Plan approved and saved!' : 'Plan changes saved!');
      setIsEditorOpen(false);

      // Refresh local stats list
      setPlans((prev) =>
        prev.map((p) =>
          p.id === detailData.id
            ? {
                ...p,
                status: finalStatus,
                totalKcal: detailData.totalKcal,
                proteinG: detailData.proteinG,
                carbsG: detailData.carbsG,
                fatG: detailData.fatG,
                hasReview:
                  detailData.type === 'meal'
                    ? !!coachMessageText
                    : !!(coachMessageText || detailData.generalNotes)
              }
            : p
        )
      );
    } catch {
      toast.error('Failed to save plan updates');
    } finally {
      setIsSaving(false);
    }
  };

  const handleMealChange = (mealId: string, field: keyof MealDetail, value: any) => {
    if (!detailData) return;
    setDetailData((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        meals: prev.meals.map((m) => (m.id === mealId ? { ...m, [field]: value } : m))
      };
    });
  };

  const handleSessionChange = (sessionId: string, field: keyof SessionDetail, value: any) => {
    if (!detailData) return;
    setDetailData((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        sessions: prev.sessions?.map((s) => (s.id === sessionId ? { ...s, [field]: value } : s))
      };
    });
  };

  const handleExerciseChange = (
    sessionId: string,
    exIndex: number,
    field: keyof ExerciseDetail,
    value: any
  ) => {
    if (!detailData) return;
    setDetailData((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        sessions: prev.sessions?.map((s) => {
          if (s.id !== sessionId) return s;
          const updatedEx = [...s.exercises];
          updatedEx[exIndex] = { ...updatedEx[exIndex], [field]: value };
          return { ...s, exercises: updatedEx };
        })
      };
    });
  };

  const handleAddExercise = (sessionId: string) => {
    if (!detailData) return;
    setDetailData((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        sessions: prev.sessions?.map((s) => {
          if (s.id !== sessionId) return s;
          return {
            ...s,
            exercises: [
              ...s.exercises,
              {
                exerciseName: 'New Exercise',
                sets: 3,
                repsTarget: '10',
                restSeconds: 90,
                tempo: '2-0-2-0',
                notes: ''
              }
            ]
          };
        })
      };
    });
  };

  const handleRemoveExercise = (sessionId: string, exIndex: number) => {
    if (!detailData) return;
    setDetailData((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        sessions: prev.sessions?.map((s) => {
          if (s.id !== sessionId) return s;
          const updatedEx = [...s.exercises];
          updatedEx.splice(exIndex, 1);
          return { ...s, exercises: updatedEx };
        })
      };
    });
  };

  const handleFoodChange = (
    mealId: string,
    foodIndex: number,
    field: keyof FoodDetail,
    value: any
  ) => {
    if (!detailData) return;
    setDetailData((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        meals: prev.meals.map((m) => {
          if (m.id !== mealId) return m;
          const updatedFoods = [...m.foods];
          updatedFoods[foodIndex] = { ...updatedFoods[foodIndex], [field]: value };
          return { ...m, foods: updatedFoods };
        })
      };
    });
  };

  const handleAddFood = (mealId: string) => {
    if (!detailData) return;
    setDetailData((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        meals: prev.meals.map((m) => {
          if (m.id !== mealId) return m;
          return {
            ...m,
            foods: [
              ...m.foods,
              {
                foodId: `custom-food-${Date.now()}`,
                foodName: 'New ingredient',
                amountG: 100,
                calories: 100,
                proteinG: 10,
                carbsG: 10,
                fatG: 2
              }
            ]
          };
        })
      };
    });
  };

  const handleRemoveFood = (mealId: string, foodIndex: number) => {
    if (!detailData) return;
    setDetailData((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        meals: prev.meals.map((m) => {
          if (m.id !== mealId) return m;
          const updatedFoods = [...m.foods];
          updatedFoods.splice(foodIndex, 1);
          return { ...m, foods: updatedFoods };
        })
      };
    });
  };

  const handleAddShoppingItem = () => {
    setShoppingItemsText((prev) => [...prev, 'New item']);
  };

  const handleRemoveShoppingItem = (idx: number) => {
    setShoppingItemsText((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUpdateShoppingItem = (idx: number, val: string) => {
    setShoppingItemsText((prev) => prev.map((item, i) => (i === idx ? val : item)));
  };

  const filteredPlans = plans.filter((p) => {
    const matchesStatus = selectedStatusTab === 'ALL' || p.status === selectedStatusTab;
    const matchesSearch =
      p.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.userEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.userGoal && p.userGoal.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  return (
    <>
      <Card>
        <CardHeader className='pb-3 space-y-4 border-b border-border/10'>
          <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
            <CardTitle className='flex items-center gap-1.5 text-sm font-semibold'>
              <CustomIcons.Clipboard size={16} /> Review Queue
              <Badge variant='secondary' className='ml-1.5'>
                {filteredPlans.length}
              </Badge>
            </CardTitle>

            {/* Search Input */}
            <div className='relative w-full sm:w-64'>
              <Search className='absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground' />
              <Input
                placeholder='Search clients or goals...'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className='pl-8 h-8 text-xs rounded-lg'
              />
            </div>
          </div>

          {/* Status Tabs/Filters */}
          <div className='flex pb-1 gap-1.5 overflow-x-auto select-none no-scrollbar'>
            {[
              { id: 'ALL', label: 'All' },
              { id: 'PENDING_REVIEW', label: 'Pending' },
              { id: 'UNDER_REVIEW', label: 'Under Review' },
              { id: 'APPROVED', label: 'Approved' },
              { id: 'FLAGGED', label: 'Flagged' },
              { id: 'ARCHIVED', label: 'Archived' }
            ].map((tab) => {
              const isActive = selectedStatusTab === tab.id;
              const count =
                tab.id === 'ALL' ? plans.length : plans.filter((p) => p.status === tab.id).length;

              return (
                <button
                  key={tab.id}
                  type='button'
                  onClick={() => setSelectedStatusTab(tab.id)}
                  className={`text-xs font-bold px-3 py-1 rounded-lg transition-all shrink-0 flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                  <Badge
                    variant={isActive ? 'default' : 'secondary'}
                    className='h-4.5 px-1 text-[9px] min-w-4 flex items-center justify-center rounded-md border-0 bg-black/10 dark:bg-white/10 text-current'
                  >
                    {count}
                  </Badge>
                </button>
              );
            })}
          </div>
        </CardHeader>
        <CardContent className='p-0'>
          {filteredPlans.length === 0 ? (
            <div className='flex h-48 flex-col items-center justify-center gap-3.5'>
              <CustomIcons.SuccessBurst size={48} animated={false} />
              <p className='text-sm text-muted-foreground font-medium'>
                No plans found matching filters.
              </p>
            </div>
          ) : (
            <div className='divide-y'>
              {filteredPlans.map((plan) => (
                <div key={plan.id} className='p-4 space-y-3'>
                  <div className='flex items-start justify-between gap-3'>
                    <div>
                      <div className='flex items-center gap-2 flex-wrap'>
                        <p className='text-sm font-semibold'>{plan.userName}</p>
                        <Badge
                          className={STATUS_COLORS[plan.status] ?? 'bg-muted text-muted-foreground'}
                        >
                          {plan.status.replace('_', ' ')}
                        </Badge>
                        <Badge
                          variant='outline'
                          className='text-[10px] font-bold py-0 h-5 border-primary/20 text-primary'
                        >
                          {plan.type === 'meal' ? '🥗 Nutrition' : '🏋️ Training'}
                        </Badge>
                      </div>
                      <p className='text-xs text-muted-foreground'>{plan.userEmail}</p>
                      <div className='flex gap-3 mt-1.5 text-xs text-muted-foreground flex-wrap items-center'>
                        <span>Week {plan.weekNumber}</span>
                        {plan.userGoal &&
                          (() => {
                            const theme = GOAL_THEMES[plan.userGoal];
                            if (!theme) return <span>{plan.userGoal}</span>;
                            const DotComp = theme.dot;
                            return (
                              <span className='flex items-center gap-1 bg-muted/40 px-1.5 py-0.5 rounded-sm border border-border/20'>
                                <DotComp size={6} className='animate-none' /> {theme.label}
                              </span>
                            );
                          })()}
                        {plan.totalKcal && <span>{plan.totalKcal.toLocaleString()} kcal/day</span>}
                        {plan.proteinG && <span>P: {Math.round(plan.proteinG)}g</span>}
                        {plan.carbsG && <span>C: {Math.round(plan.carbsG)}g</span>}
                        {plan.fatG && <span>F: {Math.round(plan.fatG)}g</span>}
                        <span>{new Date(plan.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  {plan.safetyBlockers.length > 0 && (
                    <div className='rounded-lg bg-red-50 dark:bg-red-950/20 p-2.5 space-y-1.5'>
                      <p className='text-[10px] font-bold text-red-700 dark:text-red-300 uppercase tracking-wide flex items-center gap-1.5'>
                        <CustomIcons.Status.Error size={6} className='shrink-0' /> Safety Blockers
                      </p>
                      {plan.safetyBlockers.map((b, i) => (
                        <p
                          key={i}
                          className='text-xs text-red-700 dark:text-red-300 pl-3 relative before:content-["•"] before:absolute before:left-0 before:text-red-400'
                        >
                          {b}
                        </p>
                      ))}
                    </div>
                  )}

                  {plan.safetyWarnings.length > 0 && (
                    <div className='rounded-lg bg-amber-50 dark:bg-amber-950/20 p-2.5 space-y-1.5'>
                      <p className='text-[10px] font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wide flex items-center gap-1.5'>
                        <CustomIcons.Status.Orange size={6} className='shrink-0' /> Warnings
                      </p>
                      {plan.safetyWarnings.slice(0, 3).map((w, i) => (
                        <p
                          key={i}
                          className='text-xs text-amber-700 dark:text-amber-300 pl-3 relative before:content-["•"] before:absolute before:left-0 before:text-amber-400'
                        >
                          {w}
                        </p>
                      ))}
                    </div>
                  )}

                  <div className='flex items-center gap-2 flex-wrap'>
                    <Button
                      size='sm'
                      variant='default'
                      className='h-8 rounded-lg text-xs gap-1.5'
                      onClick={() => handleOpenEditor(plan.id)}
                    >
                      <Edit2 size={12} /> View & Edit Details
                    </Button>

                    {plan.status !== 'APPROVED' && (
                      <>
                        <Button
                          size='sm'
                          variant='outline'
                          className='h-8 rounded-lg text-xs border-green-300 text-green-700 hover:bg-green-50 dark:border-green-800 dark:text-green-400 dark:hover:bg-green-950/20 gap-1.5'
                          disabled={isPending && processingId === plan.id}
                          onClick={() => handleAction(plan.id, 'APPROVED')}
                        >
                          <CustomIcons.SuccessBurst size={14} animated={false} /> Quick Approve
                        </Button>
                        <Button
                          size='sm'
                          variant='outline'
                          className='h-8 rounded-lg text-xs border-red-300 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/20 gap-1.5'
                          disabled={isPending && processingId === plan.id}
                          onClick={() => handleAction(plan.id, 'FLAGGED')}
                        >
                          <CustomIcons.Status.Error size={6} className='animate-none' /> Flag
                        </Button>
                      </>
                    )}

                    {plan.status === 'APPROVED' && (
                      <p className='text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-1.5'>
                        <CustomIcons.SuccessBurst size={14} animated={false} /> Approved{' '}
                        {plan.hasReview ? '· Coach review delivered' : ''}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* View & Edit Plan Dialog */}
      <Dialog open={isEditorOpen} onOpenChange={setIsEditorOpen}>
        <DialogContent className='max-w-4xl h-[85vh] flex flex-col p-0 overflow-hidden bg-card/95 backdrop-blur-md border/40 shadow-2xl'>
          <DialogHeader className='px-6 pt-5 pb-3 border-b shrink-0'>
            <DialogTitle className='flex items-center justify-between'>
              <span>
                Edit {detailData?.type === 'meal' ? 'Meal Plan' : 'Training Plan'}{' '}
                {detailData ? `· ${detailData.user.name}` : ''}
              </span>
              {detailData && (
                <Badge className={STATUS_COLORS[detailData.status]}>
                  {detailData.status.replace('_', ' ')}
                </Badge>
              )}
            </DialogTitle>
          </DialogHeader>

          {isLoadingDetail && (
            <div className='flex-1 flex flex-col items-center justify-center gap-2'>
              <Loader2 className='h-8 w-8 text-primary animate-spin' />
              <p className='text-xs text-muted-foreground font-semibold'>Loading plan data...</p>
            </div>
          )}

          {detailData && (
            <Tabs defaultValue='meals' className='flex-1 flex flex-col overflow-hidden'>
              <div className='px-6 border-b shrink-0 bg-muted/20 py-1'>
                <TabsList className='bg-transparent h-10 gap-4 p-0'>
                  <TabsTrigger
                    value='meals'
                    className='border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent rounded-none h-full px-1 font-bold text-xs'
                  >
                    {detailData.type === 'meal' ? 'Meals & Foods' : 'Sessions & Exercises'}
                  </TabsTrigger>
                  <TabsTrigger
                    value='metadata'
                    className='border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent rounded-none h-full px-1 font-bold text-xs'
                  >
                    Plan Metadata
                  </TabsTrigger>
                  <TabsTrigger
                    value='review'
                    className='border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent rounded-none h-full px-1 font-bold text-xs'
                  >
                    Coach Review Message
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className='flex-1 overflow-hidden min-h-0'>
                {/* 1. Meals and Foods Editor */}
                <TabsContent value='meals' className='h-full flex flex-col m-0 p-0 overflow-hidden'>
                  <div className='flex border-b shrink-0 bg-muted/10 p-2 gap-1.5 overflow-x-auto'>
                    {DAY_NAMES_SHORT.map((name, i) => (
                      <Button
                        key={name}
                        type='button'
                        size='sm'
                        variant={activeDayTab === i + 1 ? 'default' : 'ghost'}
                        className='h-8 text-xs font-bold px-3.5 rounded-lg'
                        onClick={() => setActiveDayTab(i + 1)}
                      >
                        {name}
                      </Button>
                    ))}
                  </div>

                  <ScrollArea className='flex-1 p-6'>
                    <div className='space-y-6 max-w-3xl mx-auto'>
                      {detailData.type === 'meal'
                        ? detailData.meals
                            .filter((m) => m.dayNumber === activeDayTab)
                            .toSorted((a, b) => a.mealNumber - b.mealNumber)
                            .map((meal) => (
                              <div
                                key={meal.id}
                                className='rounded-xl border border-border/40 bg-muted/10 p-4 space-y-4 shadow-sm'
                              >
                                <div className='grid grid-cols-2 sm:grid-cols-6 gap-3'>
                                  <div className='col-span-2'>
                                    <Label className='text-[10px] uppercase font-bold text-muted-foreground'>
                                      Meal Name
                                    </Label>
                                    <Input
                                      value={meal.mealName}
                                      onChange={(e) =>
                                        handleMealChange(meal.id, 'mealName', e.target.value)
                                      }
                                      className='h-8 text-xs font-semibold mt-1'
                                    />
                                  </div>
                                  <div>
                                    <Label className='text-[10px] uppercase font-bold text-muted-foreground'>
                                      Time
                                    </Label>
                                    <Input
                                      value={meal.scheduledAt || ''}
                                      placeholder='08:00'
                                      onChange={(e) =>
                                        handleMealChange(meal.id, 'scheduledAt', e.target.value)
                                      }
                                      className='h-8 text-xs font-semibold mt-1'
                                    />
                                  </div>
                                  <div>
                                    <Label className='text-[10px] uppercase font-bold text-muted-foreground'>
                                      Target kcal
                                    </Label>
                                    <Input
                                      type='number'
                                      value={meal.totalKcal || 0}
                                      onChange={(e) =>
                                        handleMealChange(
                                          meal.id,
                                          'totalKcal',
                                          parseInt(e.target.value, 10) || 0
                                        )
                                      }
                                      className='h-8 text-xs font-semibold mt-1'
                                    />
                                  </div>
                                  <div>
                                    <Label className='text-[10px] uppercase font-bold text-muted-foreground'>
                                      Protein (g)
                                    </Label>
                                    <Input
                                      type='number'
                                      value={meal.proteinG || 0}
                                      onChange={(e) =>
                                        handleMealChange(
                                          meal.id,
                                          'proteinG',
                                          parseInt(e.target.value, 10) || 0
                                        )
                                      }
                                      className='h-8 text-xs font-semibold mt-1'
                                    />
                                  </div>
                                  <div>
                                    <Label className='text-[10px] uppercase font-bold text-muted-foreground'>
                                      Carbs (g)
                                    </Label>
                                    <Input
                                      type='number'
                                      value={meal.carbsG || 0}
                                      onChange={(e) =>
                                        handleMealChange(
                                          meal.id,
                                          'carbsG',
                                          parseInt(e.target.value, 10) || 0
                                        )
                                      }
                                      className='h-8 text-xs font-semibold mt-1'
                                    />
                                  </div>
                                </div>

                                {/* Food items nested editor */}
                                <div className='space-y-2 border-t pt-3'>
                                  <div className='flex items-center justify-between'>
                                    <span className='text-[10px] uppercase font-black text-muted-foreground tracking-wider'>
                                      Foods & Ingredients
                                    </span>
                                    <Button
                                      type='button'
                                      size='sm'
                                      variant='outline'
                                      className='h-7 px-2.5 text-[10px] rounded-lg gap-1 border-primary/20 text-primary hover:bg-primary/5'
                                      onClick={() => handleAddFood(meal.id)}
                                    >
                                      <Plus size={10} /> Add Item
                                    </Button>
                                  </div>

                                  <div className='space-y-1.5'>
                                    {meal.foods.map((food, fIdx) => (
                                      <div
                                        key={fIdx}
                                        className='grid grid-cols-12 gap-2 items-center bg-card p-2 rounded-lg border border-border/20 shadow-2xs'
                                      >
                                        <div className='col-span-5'>
                                          <Input
                                            placeholder='Food item name'
                                            value={food.foodName}
                                            onChange={(e) =>
                                              handleFoodChange(
                                                meal.id,
                                                fIdx,
                                                'foodName',
                                                e.target.value
                                              )
                                            }
                                            className='h-7 text-xs font-semibold'
                                          />
                                        </div>
                                        <div className='col-span-2'>
                                          <Input
                                            placeholder='Amount'
                                            type='number'
                                            value={food.amountG || 0}
                                            onChange={(e) =>
                                              handleFoodChange(
                                                meal.id,
                                                fIdx,
                                                'amountG',
                                                parseInt(e.target.value, 10) || 0
                                              )
                                            }
                                            className='h-7 text-xs'
                                          />
                                        </div>
                                        <div className='col-span-1.5'>
                                          <Input
                                            placeholder='kcal'
                                            type='number'
                                            value={food.calories || 0}
                                            onChange={(e) =>
                                              handleFoodChange(
                                                meal.id,
                                                fIdx,
                                                'calories',
                                                parseInt(e.target.value, 10) || 0
                                              )
                                            }
                                            className='h-7 text-xs'
                                          />
                                        </div>
                                        <div className='col-span-1.5'>
                                          <Input
                                            placeholder='Prot'
                                            type='number'
                                            value={food.proteinG || 0}
                                            onChange={(e) =>
                                              handleFoodChange(
                                                meal.id,
                                                fIdx,
                                                'proteinG',
                                                parseInt(e.target.value, 10) || 0
                                              )
                                            }
                                            className='h-7 text-xs'
                                          />
                                        </div>
                                        <div className='col-span-1 flex justify-end'>
                                          <Button
                                            type='button'
                                            size='sm'
                                            variant='ghost'
                                            className='h-7 w-7 p-0 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-md shrink-0'
                                            onClick={() => handleRemoveFood(meal.id, fIdx)}
                                          >
                                            <Trash2 size={12} />
                                          </Button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            ))
                        : detailData.sessions
                            ?.filter((s) => s.dayOfWeek === activeDayTab)
                            .map((session) => (
                              <div
                                key={session.id}
                                className='rounded-xl border border-border/40 bg-muted/10 p-4 space-y-4 shadow-sm'
                              >
                                <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
                                  <div className='col-span-2'>
                                    <Label className='text-[10px] uppercase font-bold text-muted-foreground'>
                                      Session Type / Focus
                                    </Label>
                                    <Input
                                      value={session.sessionType}
                                      onChange={(e) =>
                                        handleSessionChange(
                                          session.id,
                                          'sessionType',
                                          e.target.value
                                        )
                                      }
                                      className='h-8 text-xs font-semibold mt-1'
                                    />
                                  </div>
                                  <div>
                                    <Label className='text-[10px] uppercase font-bold text-muted-foreground'>
                                      Duration (min)
                                    </Label>
                                    <Input
                                      type='number'
                                      value={session.durationMin || 0}
                                      onChange={(e) =>
                                        handleSessionChange(
                                          session.id,
                                          'durationMin',
                                          parseInt(e.target.value, 10) || 0
                                        )
                                      }
                                      className='h-8 text-xs font-semibold mt-1'
                                    />
                                  </div>
                                  <div>
                                    <Label className='text-[10px] uppercase font-bold text-muted-foreground'>
                                      Intensity
                                    </Label>
                                    <Input
                                      value={session.intensityLevel || ''}
                                      onChange={(e) =>
                                        handleSessionChange(
                                          session.id,
                                          'intensityLevel',
                                          e.target.value
                                        )
                                      }
                                      className='h-8 text-xs font-semibold mt-1'
                                    />
                                  </div>
                                </div>

                                {/* Exercises nested list */}
                                <div className='space-y-2 border-t pt-3'>
                                  <div className='flex items-center justify-between'>
                                    <span className='text-[10px] uppercase font-black text-muted-foreground tracking-wider'>
                                      Exercises & Cues
                                    </span>
                                    <Button
                                      type='button'
                                      size='sm'
                                      variant='outline'
                                      className='h-7 px-2.5 text-[10px] rounded-lg gap-1 border-primary/20 text-primary hover:bg-primary/5'
                                      onClick={() => handleAddExercise(session.id)}
                                    >
                                      <Plus size={10} /> Add Exercise
                                    </Button>
                                  </div>

                                  <div className='space-y-1.5'>
                                    {session.exercises.map((ex, exIdx) => (
                                      <div
                                        key={exIdx}
                                        className='grid grid-cols-12 gap-2 items-center bg-card p-2 rounded-lg border border-border/20 shadow-2xs'
                                      >
                                        <div className='col-span-4'>
                                          <Input
                                            placeholder='Exercise name'
                                            value={ex.exerciseName}
                                            onChange={(e) =>
                                              handleExerciseChange(
                                                session.id,
                                                exIdx,
                                                'exerciseName',
                                                e.target.value
                                              )
                                            }
                                            className='h-7 text-xs font-semibold'
                                          />
                                        </div>
                                        <div className='col-span-1.5'>
                                          <Input
                                            placeholder='Sets'
                                            type='number'
                                            value={ex.sets}
                                            onChange={(e) =>
                                              handleExerciseChange(
                                                session.id,
                                                exIdx,
                                                'sets',
                                                parseInt(e.target.value, 10) || 0
                                              )
                                            }
                                            className='h-7 text-xs'
                                          />
                                        </div>
                                        <div className='col-span-2'>
                                          <Input
                                            placeholder='Reps'
                                            value={ex.repsTarget}
                                            onChange={(e) =>
                                              handleExerciseChange(
                                                session.id,
                                                exIdx,
                                                'repsTarget',
                                                e.target.value
                                              )
                                            }
                                            className='h-7 text-xs'
                                          />
                                        </div>
                                        <div className='col-span-1.5'>
                                          <Input
                                            placeholder='Rest (s)'
                                            type='number'
                                            value={ex.restSeconds}
                                            onChange={(e) =>
                                              handleExerciseChange(
                                                session.id,
                                                exIdx,
                                                'restSeconds',
                                                parseInt(e.target.value, 10) || 0
                                              )
                                            }
                                            className='h-7 text-xs'
                                          />
                                        </div>
                                        <div className='col-span-2'>
                                          <Input
                                            placeholder='Tempo'
                                            value={ex.tempo || ''}
                                            onChange={(e) =>
                                              handleExerciseChange(
                                                session.id,
                                                exIdx,
                                                'tempo',
                                                e.target.value
                                              )
                                            }
                                            className='h-7 text-xs'
                                          />
                                        </div>
                                        <div className='col-span-1 flex justify-end'>
                                          <Button
                                            type='button'
                                            size='sm'
                                            variant='ghost'
                                            className='h-7 w-7 p-0 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-md shrink-0'
                                            onClick={() => handleRemoveExercise(session.id, exIdx)}
                                          >
                                            <Trash2 size={12} />
                                          </Button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            ))}
                    </div>
                  </ScrollArea>
                </TabsContent>

                {/* 2. Metadata Tab */}
                <TabsContent
                  value='metadata'
                  className='h-full flex flex-col m-0 p-0 overflow-hidden'
                >
                  <ScrollArea className='flex-1 p-6'>
                    <div className='space-y-6 max-w-2xl mx-auto'>
                      {detailData.type === 'meal' ? (
                        <>
                          {/* Macro Targets grid */}
                          <div className='grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl border border-border/40 bg-muted/10'>
                            <div>
                              <Label className='text-xs font-bold text-muted-foreground'>
                                Total Calories
                              </Label>
                              <Input
                                type='number'
                                value={detailData.totalKcal || 0}
                                onChange={(e) =>
                                  setDetailData({
                                    ...detailData,
                                    totalKcal: parseInt(e.target.value, 10) || 0
                                  })
                                }
                                className='h-9 mt-1 text-sm font-semibold'
                              />
                            </div>
                            <div>
                              <Label className='text-xs font-bold text-muted-foreground'>
                                Protein Target (g)
                              </Label>
                              <Input
                                type='number'
                                value={detailData.proteinG || 0}
                                onChange={(e) =>
                                  setDetailData({
                                    ...detailData,
                                    proteinG: parseInt(e.target.value, 10) || 0
                                  })
                                }
                                className='h-9 mt-1 text-sm font-semibold'
                              />
                            </div>
                            <div>
                              <Label className='text-xs font-bold text-muted-foreground'>
                                Carbs Target (g)
                              </Label>
                              <Input
                                type='number'
                                value={detailData.carbsG || 0}
                                onChange={(e) =>
                                  setDetailData({
                                    ...detailData,
                                    carbsG: parseInt(e.target.value, 10) || 0
                                  })
                                }
                                className='h-9 mt-1 text-sm font-semibold'
                              />
                            </div>
                            <div>
                              <Label className='text-xs font-bold text-muted-foreground'>
                                Fat Target (g)
                              </Label>
                              <Input
                                type='number'
                                value={detailData.fatG || 0}
                                onChange={(e) =>
                                  setDetailData({
                                    ...detailData,
                                    fatG: parseInt(e.target.value, 10) || 0
                                  })
                                }
                                className='h-9 mt-1 text-sm font-semibold'
                              />
                            </div>
                          </div>

                          {/* General nutritionist notes */}
                          <div className='space-y-1.5'>
                            <Label className='text-xs font-bold text-muted-foreground'>
                              Coaching & Nutritionist Notes
                            </Label>
                            <Textarea
                              value={detailData.notes || ''}
                              rows={4}
                              onChange={(e) =>
                                setDetailData({
                                  ...detailData,
                                  notes: e.target.value
                                })
                              }
                              placeholder='Explain targets, carbohydrate splits, or regional meal cycling reasons...'
                              className='text-xs font-semibold'
                            />
                          </div>

                          {/* Shopping list manager */}
                          <div className='space-y-3'>
                            <div className='flex items-center justify-between border-b pb-1.5'>
                              <Label className='text-xs font-bold text-muted-foreground'>
                                Shopping List Ingredients
                              </Label>
                              <Button
                                type='button'
                                size='sm'
                                variant='outline'
                                className='h-7 px-2.5 text-[10px] rounded-lg gap-1 border-primary/20 text-primary'
                                onClick={handleAddShoppingItem}
                              >
                                <Plus size={10} /> Add Item
                              </Button>
                            </div>

                            <div className='space-y-1.5 max-h-60 overflow-y-auto pr-1'>
                              {shoppingItemsText.map((item, idx) => (
                                <div key={idx} className='flex items-center gap-2'>
                                  <Input
                                    value={item}
                                    onChange={(e) => handleUpdateShoppingItem(idx, e.target.value)}
                                    className='h-8 text-xs font-semibold'
                                  />
                                  <Button
                                    type='button'
                                    size='sm'
                                    variant='ghost'
                                    className='h-8 w-8 p-0 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg shrink-0'
                                    onClick={() => handleRemoveShoppingItem(idx)}
                                  >
                                    <Trash2 size={12} />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          {/* Training Program Name */}
                          <div className='space-y-1.5'>
                            <Label className='text-xs font-bold text-muted-foreground'>
                              Program Name
                            </Label>
                            <Input
                              value={detailData.name || ''}
                              onChange={(e) =>
                                setDetailData({
                                  ...detailData,
                                  name: e.target.value
                                })
                              }
                              className='h-9 mt-1 text-sm font-semibold'
                            />
                          </div>

                          {/* Training Coaching Philosophy */}
                          <div className='space-y-1.5'>
                            <Label className='text-xs font-bold text-muted-foreground'>
                              Coaching Philosophy & General Notes
                            </Label>
                            <Textarea
                              value={detailData.generalNotes || ''}
                              rows={6}
                              onChange={(e) =>
                                setDetailData({
                                  ...detailData,
                                  generalNotes: e.target.value
                                })
                              }
                              placeholder='Explain progressive overload steps, rest day reasons, and muscle grouping layout...'
                              className='text-xs font-semibold'
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </ScrollArea>
                </TabsContent>

                {/* 3. Review / Coach Message Tab */}
                <TabsContent
                  value='review'
                  className='h-full flex flex-col m-0 p-0 overflow-hidden'
                >
                  <ScrollArea className='flex-1 p-6'>
                    <div className='space-y-4 max-w-2xl mx-auto'>
                      <div className='space-y-1.5'>
                        <Label className='text-xs font-bold text-muted-foreground'>
                          Coaching Review Delivery Message
                        </Label>
                        <p className='text-[10px] text-muted-foreground leading-relaxed'>
                          This message will be formatted under your coach persona name and delivered
                          directly to the client as a popup drawer/feed card when they open their
                          newly approved plan. Include highlights, instructions, or recovery
                          warnings.
                        </p>
                        <Textarea
                          value={coachMessageText}
                          rows={6}
                          onChange={(e) => setCoachMessageText(e.target.value)}
                          placeholder='e.g., Hi Dagmawi, I reviewed your week 1 nutrition splits. I customized this layout to focus heavily on loading carbohydrates on Monday and Wednesday training days...'
                          className='text-xs font-semibold mt-2'
                        />
                      </div>
                    </div>
                  </ScrollArea>
                </TabsContent>
              </div>

              <DialogFooter className='px-6 py-4 border-t shrink-0 flex items-center justify-between sm:justify-end gap-2 bg-muted/20'>
                <Button
                  type='button'
                  variant='ghost'
                  className='h-9 text-xs rounded-xl px-4 font-semibold'
                  onClick={() => setIsEditorOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type='button'
                  variant='outline'
                  className='h-9 text-xs rounded-xl px-4 gap-1.5 border-primary/20 text-primary font-bold'
                  disabled={isSaving}
                  onClick={() => handleSavePlan(false)}
                >
                  {isSaving ? <Loader2 size={13} className='animate-spin' /> : <Save size={13} />}{' '}
                  Save Draft
                </Button>
                <Button
                  type='button'
                  className='h-9 text-xs rounded-xl px-4 gap-1.5 font-black bg-emerald-600 hover:bg-emerald-700 text-white'
                  disabled={isSaving}
                  onClick={() => handleSavePlan(true)}
                >
                  {isSaving ? <Loader2 size={13} className='animate-spin' /> : <Check size={13} />}{' '}
                  Save & Approve Plan
                </Button>
              </DialogFooter>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
