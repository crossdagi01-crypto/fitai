'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import {
  Barcode,
  TrendingUp,
  Pill,
  BookOpen,
  Scan,
  Loader2,
  ChevronRight,
  Flame,
  Zap,
  Leaf,
  Star,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';

interface BarcodeResult {
  name: string;
  brand?: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  servingSize: string;
}

interface CarbCyclingData {
  weeklyPattern: {
    highCarbDays: string[];
    moderateCarbDays: string[];
    lowCarbDays: string[];
  };
  macros: {
    highCarbDay: { calories: number; protein: number; carbs: number; fat: number };
    moderateCarbDay: { calories: number; protein: number; carbs: number; fat: number };
    lowCarbDay: { calories: number; protein: number; carbs: number; fat: number };
  };
}

interface Supplement {
  name: string;
  dosage: string;
  timing: string;
  priority: 'high' | 'medium' | 'low';
  reason: string;
}

interface SupplementData {
  recommendations: Supplement[];
  disclaimer: string;
}

interface PrepGuideData {
  title: string;
  totalTime: string;
  servings: number;
  steps: { step: number; instruction: string; duration?: string }[];
  tips: string[];
  shoppingList: { item: string; amount: string }[];
}

interface Props {
  mealPlanId?: string;
  showUnifiedBuilder?: boolean;
}

const CARB_TYPE_CONFIG = {
  HIGH: {
    color: 'bg-blue-500/10 border-blue-500/20 text-blue-500',
    label: 'High Carb',
    textColor: 'text-blue-500',
    icon: Zap
  },
  MODERATE: {
    color: 'bg-amber-500/10 border-amber-500/20 text-amber-500',
    label: 'Moderate',
    textColor: 'text-amber-500',
    icon: Flame
  },
  LOW: {
    color: 'bg-green-500/10 border-green-500/20 text-green-500',
    label: 'Low Carb',
    textColor: 'text-green-500',
    icon: Leaf
  }
};

const PRIORITY_CONFIG = {
  high: { color: 'bg-red-500/10 text-red-600 border-red-200', label: 'Essential' },
  medium: { color: 'bg-blue-500/10 text-blue-600 border-blue-200', label: 'Recommended' },
  low: { color: 'bg-muted text-muted-foreground', label: 'Optional' }
};

export function AdvancedMealFeatures({ mealPlanId, showUnifiedBuilder = false }: Props) {
  // Barcode scanner state
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeLoading, setBarcodeLoading] = useState(false);
  const [barcodeResult, setBarcodeResult] = useState<BarcodeResult | null>(null);
  const [barcodeError, setBarcodeError] = useState('');

  // Carb cycling state
  const [carbData, setCarbData] = useState<CarbCyclingData | null>(null);
  const [carbLoading, setCarbLoading] = useState(true);

  // Supplement state
  const [suppData, setSuppData] = useState<SupplementData | null>(null);
  const [suppLoading, setSuppLoading] = useState(true);

  // Prep guide state
  const [prepGuide, setPrepGuide] = useState<PrepGuideData | null>(null);
  const [prepLoading, setPrepLoading] = useState(false);
  const [prepSheetOpen, setPrepSheetOpen] = useState(false);

  useEffect(() => {
    // Fetch carb cycling data
    fetch('/api/meals/carb-cycling')
      .then((r) => r.json())
      .then(setCarbData)
      .catch(console.error)
      .finally(() => setCarbLoading(false));

    // Fetch supplement data
    fetch('/api/meals/supplements')
      .then((r) => r.json())
      .then(setSuppData)
      .catch(console.error)
      .finally(() => setSuppLoading(false));
  }, []);

  async function handleBarcodeScan() {
    if (!barcodeInput.trim()) return;
    setBarcodeLoading(true);
    setBarcodeError('');
    setBarcodeResult(null);
    try {
      const res = await fetch(`/api/meals/barcode?code=${encodeURIComponent(barcodeInput.trim())}`);
      const data = await res.json();
      if (res.ok && data.nutrition) {
        setBarcodeResult({
          ...data.nutrition,
          servingSize: data.nutrition.servingSize || '100g'
        });
      } else {
        setBarcodeError(data.error || 'Product not found');
      }
    } catch {
      setBarcodeError('Network error. Please try again.');
    } finally {
      setBarcodeLoading(false);
    }
  }

  async function handlePrepGuide() {
    if (!mealPlanId) return;
    setPrepLoading(true);
    try {
      const res = await fetch(`/api/meals/prep-guide?mealPlanId=${mealPlanId}`);
      const data = await res.json();
      if (res.ok) {
        setPrepGuide(data);
        setPrepSheetOpen(true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setPrepLoading(false);
    }
  }

  return (
    <div className='space-y-4'>
      <div className='flex items-center justify-between'>
        <h2 className='text-xl font-bold'>Advanced Nutrition Tools</h2>
        {mealPlanId && (
          <Sheet open={prepSheetOpen} onOpenChange={setPrepSheetOpen}>
            <SheetTrigger asChild>
              <Button
                variant='outline'
                size='sm'
                onClick={handlePrepGuide}
                disabled={prepLoading}
                className='gap-2'
              >
                {prepLoading ? (
                  <Loader2 size={14} className='animate-spin' />
                ) : (
                  <BookOpen size={14} />
                )}
                Meal Prep Guide
              </Button>
            </SheetTrigger>
            <SheetContent side='right' className='w-full sm:max-w-lg overflow-y-auto'>
              <SheetHeader>
                <SheetTitle className='flex items-center gap-2'>
                  <BookOpen size={18} />
                  {prepGuide?.title ?? 'Meal Prep Guide'}
                </SheetTitle>
              </SheetHeader>
              {prepGuide && (
                <div className='mt-6 space-y-6'>
                  <div className='flex gap-4 text-sm'>
                    <div className='rounded-lg bg-muted p-3 text-center flex-1'>
                      <div className='font-bold text-lg'>{prepGuide.totalTime}</div>
                      <div className='text-muted-foreground text-xs'>Total Time</div>
                    </div>
                    <div className='rounded-lg bg-muted p-3 text-center flex-1'>
                      <div className='font-bold text-lg'>{prepGuide.servings}</div>
                      <div className='text-muted-foreground text-xs'>Servings</div>
                    </div>
                  </div>

                  <div>
                    <h3 className='font-semibold mb-3'>Steps</h3>
                    <div className='space-y-3'>
                      {prepGuide.steps.map((s) => (
                        <div key={s.step} className='flex gap-3'>
                          <div className='flex-shrink-0 w-7 h-7 rounded-full bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7] text-white text-xs flex items-center justify-center font-bold'>
                            {s.step}
                          </div>
                          <div className='flex-1'>
                            <p className='text-sm'>{s.instruction}</p>
                            {s.duration && (
                              <p className='text-xs text-muted-foreground mt-0.5'>⏱ {s.duration}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {prepGuide.tips.length > 0 && (
                    <div>
                      <h3 className='font-semibold mb-3'>Pro Tips</h3>
                      <div className='space-y-2'>
                        {prepGuide.tips.map((tip, i) => (
                          <div key={i} className='flex gap-2 text-sm'>
                            <Star size={14} className='text-amber-500 mt-0.5 flex-shrink-0' />
                            <span>{tip}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {prepGuide.shoppingList.length > 0 && (
                    <div>
                      <h3 className='font-semibold mb-3'>Shopping List</h3>
                      <div className='grid grid-cols-2 gap-2'>
                        {prepGuide.shoppingList.map((item, i) => (
                          <div
                            key={i}
                            className='flex items-center gap-2 text-sm rounded-lg border p-2'
                          >
                            <CheckCircle2 size={14} className='text-green-500 flex-shrink-0' />
                            <span className='flex-1'>{item.item}</span>
                            <span className='text-muted-foreground text-xs'>{item.amount}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </SheetContent>
          </Sheet>
        )}
      </div>

      <div className='grid gap-4 md:grid-cols-2'>
        {/* Barcode Scanner */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <Card className='h-full bg-gradient-to-br from-[#4F8EF7]/5 to-transparent'>
            <CardHeader className='pb-3'>
              <CardTitle className='text-base flex items-center gap-2'>
                <div className='p-1.5 rounded-lg bg-[#4F8EF7]/10'>
                  <Barcode size={16} className='text-[#4F8EF7]' />
                </div>
                Barcode Scanner
              </CardTitle>
              <CardDescription>Look up nutrition info by barcode</CardDescription>
            </CardHeader>
            <CardContent className='space-y-3'>
              <div className='flex gap-2'>
                <Input
                  placeholder='Enter barcode number...'
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleBarcodeScan()}
                  className='flex-1'
                />
                <Button
                  onClick={handleBarcodeScan}
                  disabled={barcodeLoading || !barcodeInput.trim()}
                  size='sm'
                  className='gap-1.5 bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white'
                >
                  {barcodeLoading ? (
                    <Loader2 size={14} className='animate-spin' />
                  ) : (
                    <Scan size={14} />
                  )}
                  Scan
                </Button>
              </div>

              <AnimatePresence mode='wait'>
                {barcodeError && (
                  <motion.div
                    key='error'
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className='flex items-center gap-2 text-sm text-destructive rounded-lg bg-destructive/10 p-3'
                  >
                    <AlertCircle size={14} />
                    {barcodeError}
                  </motion.div>
                )}
                {barcodeResult && (
                  <motion.div
                    key='result'
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className='rounded-xl border bg-background/60 p-4 space-y-3'
                  >
                    <div>
                      <p className='font-semibold'>{barcodeResult.name}</p>
                      {barcodeResult.brand && (
                        <p className='text-xs text-muted-foreground'>{barcodeResult.brand}</p>
                      )}
                      <p className='text-xs text-muted-foreground mt-0.5'>
                        Per {barcodeResult.servingSize}
                      </p>
                    </div>
                    <div className='grid grid-cols-4 gap-2 text-center'>
                      {[
                        {
                          label: 'Calories',
                          value: barcodeResult.calories,
                          unit: 'kcal',
                          color: 'text-orange-500'
                        },
                        {
                          label: 'Protein',
                          value: barcodeResult.protein,
                          unit: 'g',
                          color: 'text-blue-500'
                        },
                        {
                          label: 'Carbs',
                          value: barcodeResult.carbs,
                          unit: 'g',
                          color: 'text-amber-500'
                        },
                        {
                          label: 'Fat',
                          value: barcodeResult.fat,
                          unit: 'g',
                          color: 'text-purple-500'
                        }
                      ].map(({ label, value, unit, color }) => (
                        <div key={label} className='rounded-lg bg-muted/50 p-2'>
                          <div className={`font-bold text-sm ${color}`}>
                            {value}
                            {unit}
                          </div>
                          <div className='text-xs text-muted-foreground'>{label}</div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>
        </motion.div>

        {/* Carb Cycling */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className='h-full bg-gradient-to-br from-amber-500/5 to-transparent'>
            <CardHeader className='pb-3'>
              <CardTitle className='text-base flex items-center gap-2'>
                <div className='p-1.5 rounded-lg bg-amber-500/10'>
                  <TrendingUp size={16} className='text-amber-500' />
                </div>
                Carb Cycling
              </CardTitle>
              <CardDescription>Weekly carb rotation for optimal results</CardDescription>
            </CardHeader>
            <CardContent>
              {carbLoading ? (
                <div className='space-y-2'>
                  {[1, 2, 3].map((i) => (
                    <div key={i} className='h-10 animate-pulse bg-muted rounded-lg' />
                  ))}
                </div>
              ) : carbData ? (
                <div className='space-y-3'>
                  {/* 7-day strip */}
                  <div className='grid grid-cols-7 gap-1'>
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((short, i) => {
                      const fullDay = [
                        'Monday',
                        'Tuesday',
                        'Wednesday',
                        'Thursday',
                        'Friday',
                        'Saturday',
                        'Sunday'
                      ][i];
                      const type: 'HIGH' | 'MODERATE' | 'LOW' =
                        carbData.weeklyPattern.highCarbDays.includes(fullDay)
                          ? 'HIGH'
                          : carbData.weeklyPattern.moderateCarbDays.includes(fullDay)
                            ? 'MODERATE'
                            : 'LOW';
                      const config = CARB_TYPE_CONFIG[type];
                      const Icon = config.icon;
                      const macroKey =
                        type === 'HIGH'
                          ? 'highCarbDay'
                          : type === 'MODERATE'
                            ? 'moderateCarbDay'
                            : 'lowCarbDay';
                      const carbs = Math.round(carbData.macros[macroKey].carbs);
                      return (
                        <div key={short} className='flex flex-col items-center gap-1.5'>
                          <div
                            className={`w-full rounded-xl p-1.5 flex flex-col items-center border ${config.color} shadow-2xs`}
                          >
                            <Icon size={12} className='stroke-[2.5]' />
                          </div>
                          <span className='text-[10px] uppercase font-bold text-muted-foreground'>
                            {short}
                          </span>
                          <span className='text-xs font-bold tabular-nums'>{carbs}g</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Legend */}
                  <div className='flex gap-3 flex-wrap'>
                    {(['HIGH', 'MODERATE', 'LOW'] as const).map((type) => {
                      const config = CARB_TYPE_CONFIG[type];
                      return (
                        <div key={type} className='flex items-center gap-1 text-xs'>
                          <div className={`w-2 h-2 rounded-full ${config.color}`} />
                          <span className={config.textColor}>{config.label}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Macro summary */}
                  <div className='grid grid-cols-3 gap-2 border-t pt-2'>
                    {[
                      { label: 'High Day', key: 'highCarbDay' as const, color: 'text-blue-600' },
                      {
                        label: 'Mod Day',
                        key: 'moderateCarbDay' as const,
                        color: 'text-amber-600'
                      },
                      { label: 'Low Day', key: 'lowCarbDay' as const, color: 'text-green-600' }
                    ].map(({ label, key, color }) => (
                      <div key={key} className='text-center'>
                        <p className={`text-xs font-semibold ${color}`}>{label}</p>
                        <p className='text-xs text-muted-foreground'>
                          {Math.round(carbData.macros[key].carbs)}g carbs
                        </p>
                        <p className='text-xs text-muted-foreground'>
                          {Math.round(carbData.macros[key].calories)} kcal
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className='text-sm text-muted-foreground'>No carb cycling data available</p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Supplement Stack */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Card className='h-full bg-gradient-to-br from-[#7B5EA7]/5 to-transparent'>
            <CardHeader className='pb-3'>
              <CardTitle className='text-base flex items-center gap-2'>
                <div className='p-1.5 rounded-lg bg-[#7B5EA7]/10'>
                  <Pill size={16} className='text-[#7B5EA7]' />
                </div>
                Supplement Stack
              </CardTitle>
              <CardDescription>AI-recommended supplements for your goals</CardDescription>
            </CardHeader>
            <CardContent>
              {suppLoading ? (
                <div className='space-y-2'>
                  {[1, 2, 3].map((i) => (
                    <div key={i} className='h-14 animate-pulse bg-muted rounded-lg' />
                  ))}
                </div>
              ) : suppData ? (
                <div className='space-y-2'>
                  {suppData.recommendations.map((supp, i) => {
                    const priorityConfig = PRIORITY_CONFIG[supp.priority] ?? PRIORITY_CONFIG.low;
                    const SUPP_ICONS: Record<string, string> = {
                      'Whey Protein Powder': '🥛',
                      'Creatine Monohydrate': '💪',
                      Multivitamin: '💊',
                      'Omega-3 Fish Oil': '🐟',
                      'Vitamin D3': '☀️'
                    };
                    const icon = SUPP_ICONS[supp.name] ?? '💊';
                    return (
                      <motion.div
                        key={supp.name}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className='flex items-start gap-3 rounded-lg border p-3 hover:bg-muted/30 transition-colors'
                      >
                        <span className='text-xl'>{icon}</span>
                        <div className='flex-1 min-w-0'>
                          <div className='flex items-center gap-2 flex-wrap'>
                            <span className='font-medium text-sm'>{supp.name}</span>
                            <Badge
                              variant='outline'
                              className={`text-xs h-5 ${priorityConfig.color}`}
                            >
                              {priorityConfig.label}
                            </Badge>
                          </div>
                          <p className='text-xs text-muted-foreground mt-0.5'>{supp.reason}</p>
                          <p className='text-xs text-muted-foreground'>
                            {supp.dosage} · {supp.timing}
                          </p>
                        </div>
                        <ChevronRight
                          size={14}
                          className='text-muted-foreground mt-1 flex-shrink-0'
                        />
                      </motion.div>
                    );
                  })}
                  {suppData.disclaimer && (
                    <p className='text-xs text-muted-foreground border-t pt-2 mt-2'>
                      {suppData.disclaimer}
                    </p>
                  )}
                </div>
              ) : (
                <p className='text-sm text-muted-foreground'>No supplement data available</p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Quick Stats Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className='h-full bg-gradient-to-br from-green-500/5 to-transparent'>
            <CardHeader className='pb-3'>
              <CardTitle className='text-base flex items-center gap-2'>
                <div className='p-1.5 rounded-lg bg-green-500/10'>
                  <Leaf size={16} className='text-green-500' />
                </div>
                Nutrition Insights
              </CardTitle>
              <CardDescription>Key metrics from your meal plan</CardDescription>
            </CardHeader>
            <CardContent>
              <div className='space-y-3'>
                {[
                  {
                    label: 'High Carb Days',
                    value: carbData ? `${carbData.weeklyPattern.highCarbDays.length}x/week` : '—',
                    icon: '⚡',
                    color: 'text-blue-500'
                  },
                  {
                    label: 'Low Carb Days',
                    value: carbData ? `${carbData.weeklyPattern.lowCarbDays.length}x/week` : '—',
                    icon: '🌿',
                    color: 'text-green-500'
                  },
                  {
                    label: 'Supplement Priority',
                    value: suppData
                      ? `${suppData.recommendations?.filter((s: any) => s.priority === 'high').length ?? 0} Essential`
                      : '—',
                    icon: '💊',
                    color: 'text-purple-500'
                  },
                  {
                    label: 'Meal Variety Score',
                    value: '8.4/10',
                    icon: '🌈',
                    color: 'text-amber-500'
                  }
                ].map(({ label, value, icon, color }) => (
                  <div
                    key={label}
                    className='flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2.5'
                  >
                    <div className='flex items-center gap-2'>
                      <span>{icon}</span>
                      <span className='text-sm text-muted-foreground'>{label}</span>
                    </div>
                    <span className={`font-semibold text-sm ${color}`}>{value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
