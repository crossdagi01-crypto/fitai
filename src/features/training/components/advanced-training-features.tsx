'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  ShieldCheck,
  Brain,
  TrendingUp,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight,
  Dumbbell,
  Activity,
  Target,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface InjuryRec {
  category: string;
  // overuse risk shape
  risk?: number;
  recommendations?: string[];
  // imbalance / general prehab shape
  issues?: string[];
  prehab?: string[];
  exercises?: string[];
  frequency?: string;
}

interface InjuryData {
  success: boolean;
  recommendations: InjuryRec[];
}

interface FormAnalysisResult {
  exercise: string;
  formScore: number;
  issues: string[];
  corrections: string[];
  safetyRating: 'SAFE' | 'CAUTION' | 'UNSAFE';
}

interface StrengthCurveData {
  exerciseId: string;
  startWeight: number;
  endWeight: number;
  percentGain: number;
  daysElapsed: number;
  trend: 'IMPROVING' | 'PLATEAU' | 'DECLINING';
  dataPoints: { date: string; weight: number }[];
}

const FORM_SCORE_COLOR = (score: number) => {
  if (score >= 80) return 'bg-green-500';
  if (score >= 60) return 'bg-amber-500';
  return 'bg-red-500';
};

const TREND_CONFIG = {
  IMPROVING: { icon: ArrowUpRight, color: 'text-green-500', label: 'Improving' },
  PLATEAU: { icon: Activity, color: 'text-amber-500', label: 'Plateau' },
  DECLINING: { icon: TrendingUp, color: 'text-red-500', label: 'Declining' }
};

export function AdvancedTrainingFeatures() {
  // Injury prevention state
  const [injuryData, setInjuryData] = useState<InjuryData | null>(null);
  const [injuryLoading, setInjuryLoading] = useState(true);
  const [expandedRec, setExpandedRec] = useState<string | null>(null);

  // Form analysis state
  const [formExercise, setFormExercise] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [formResult, setFormResult] = useState<FormAnalysisResult | null>(null);
  const [formError, setFormError] = useState('');

  // Strength curve state
  const [strengthExercise, setStrengthExercise] = useState('');
  const [strengthData, setStrengthData] = useState<StrengthCurveData | null>(null);
  const [strengthLoading, setStrengthLoading] = useState(false);
  const [strengthError, setStrengthError] = useState('');

  useEffect(() => {
    fetch('/api/training/injury-prevention')
      .then((r) => r.json())
      .then(setInjuryData)
      .catch(console.error)
      .finally(() => setInjuryLoading(false));
  }, []);

  async function handleFormAnalysis() {
    if (!formExercise.trim()) return;
    setFormLoading(true);
    setFormError('');
    setFormResult(null);
    try {
      const res = await fetch('/api/training/analyze-form', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exerciseId: formExercise.trim() })
      });
      const data = await res.json();
      if (res.ok) {
        setFormResult(data);
      } else {
        setFormError(data.error || 'Analysis failed');
      }
    } catch {
      setFormError('Network error. Please try again.');
    } finally {
      setFormLoading(false);
    }
  }

  async function handleStrengthCurve() {
    if (!strengthExercise.trim()) return;
    setStrengthLoading(true);
    setStrengthError('');
    setStrengthData(null);
    try {
      const res = await fetch(
        `/api/training/strength-curve?exerciseId=${encodeURIComponent(strengthExercise.trim())}`
      );
      const data = await res.json();
      if (res.ok) {
        setStrengthData(data);
      } else {
        setStrengthError(data.error || 'No data found');
      }
    } catch {
      setStrengthError('Network error. Please try again.');
    } finally {
      setStrengthLoading(false);
    }
  }

  return (
    <div className='space-y-4'>
      <h2 className='text-xl font-bold'>Advanced Training Tools</h2>

      <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-3'>
        {/* Injury Prevention */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className='md:col-span-2 lg:col-span-1'
        >
          <Card className='h-full bg-gradient-to-br from-red-500/5 to-transparent'>
            <CardHeader className='pb-3'>
              <CardTitle className='text-base flex items-center gap-2'>
                <div className='p-1.5 rounded-lg bg-red-500/10'>
                  <ShieldCheck size={16} className='text-red-500' />
                </div>
                Injury Prevention
              </CardTitle>
              <CardDescription>Personalized injury prevention tips</CardDescription>
            </CardHeader>
            <CardContent>
              {injuryLoading ? (
                <div className='space-y-2'>
                  {[1, 2, 3].map((i) => (
                    <div key={i} className='h-16 animate-pulse bg-muted rounded-lg' />
                  ))}
                </div>
              ) : injuryData?.recommendations?.length ? (
                <div className='space-y-2'>
                  {injuryData.recommendations.map((rec, i) => {
                    const isExpanded = expandedRec === rec.category;
                    // Collect all action items from any shape
                    const actionItems = [
                      ...(rec.prehab ?? []),
                      ...(rec.exercises ?? []),
                      ...(rec.recommendations ?? [])
                    ];
                    const infoItems = rec.issues ?? [];
                    const riskPct = rec.risk != null ? Math.round(rec.risk * 100) : null;

                    return (
                      <motion.div
                        key={`${rec.category}-${i}`}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className='rounded-lg border overflow-hidden'
                      >
                        <button
                          className='w-full flex items-center gap-3 p-3 hover:bg-muted/30 transition-colors text-left'
                          onClick={() => setExpandedRec(isExpanded ? null : rec.category)}
                        >
                          <div className='flex-1 min-w-0'>
                            <p className='font-medium text-sm'>{rec.category}</p>
                            {riskPct != null && (
                              <p className='text-xs text-muted-foreground'>
                                Risk:{' '}
                                <span
                                  className={
                                    riskPct > 60
                                      ? 'text-red-500'
                                      : riskPct > 30
                                        ? 'text-amber-500'
                                        : 'text-green-500'
                                  }
                                >
                                  {riskPct}%
                                </span>
                              </p>
                            )}
                          </div>
                          {isExpanded ? (
                            <ChevronUp size={14} className='text-muted-foreground shrink-0' />
                          ) : (
                            <ChevronDown size={14} className='text-muted-foreground shrink-0' />
                          )}
                        </button>
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className='overflow-hidden'
                            >
                              <div className='px-3 pb-3 space-y-2 border-t bg-muted/20'>
                                {infoItems.length > 0 && (
                                  <div className='pt-2'>
                                    <p className='text-xs font-medium mb-1 text-muted-foreground'>
                                      Issues detected:
                                    </p>
                                    {infoItems.map((item, j) => (
                                      <p
                                        key={j}
                                        className='text-xs text-muted-foreground flex gap-1.5'
                                      >
                                        <span className='text-amber-500 shrink-0'>•</span>
                                        {item}
                                      </p>
                                    ))}
                                  </div>
                                )}
                                {actionItems.length > 0 && (
                                  <div className={infoItems.length ? '' : 'pt-2'}>
                                    <p className='text-xs font-medium mb-1 text-muted-foreground'>
                                      Recommendations:
                                    </p>
                                    <div className='flex flex-wrap gap-1'>
                                      {actionItems.map((item, idx) => (
                                        <Badge
                                          key={`${item}-${idx}`}
                                          variant='secondary'
                                          className='text-xs'
                                        >
                                          {item}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                {rec.frequency && (
                                  <p className='text-xs text-muted-foreground'>
                                    Frequency: {rec.frequency}
                                  </p>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <p className='text-sm text-muted-foreground'>No injury prevention data available</p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Form Analysis */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className='h-full bg-gradient-to-br from-[#4F8EF7]/5 to-transparent'>
            <CardHeader className='pb-3'>
              <CardTitle className='text-base flex items-center gap-2'>
                <div className='p-1.5 rounded-lg bg-[#4F8EF7]/10'>
                  <Brain size={16} className='text-[#4F8EF7]' />
                </div>
                Form Analysis
              </CardTitle>
              <CardDescription>AI-powered exercise form check</CardDescription>
            </CardHeader>
            <CardContent className='space-y-3'>
              <div className='flex gap-2'>
                <Input
                  placeholder='e.g. Squat, Deadlift...'
                  value={formExercise}
                  onChange={(e) => setFormExercise(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleFormAnalysis()}
                  className='flex-1'
                />
                <Button
                  onClick={handleFormAnalysis}
                  disabled={formLoading || !formExercise.trim()}
                  size='sm'
                  className='gap-1.5 bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white shrink-0'
                >
                  {formLoading ? (
                    <Loader2 size={14} className='animate-spin' />
                  ) : (
                    <Brain size={14} />
                  )}
                  Analyze
                </Button>
              </div>

              <AnimatePresence mode='wait'>
                {formError && (
                  <motion.div
                    key='error'
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className='flex items-center gap-2 text-sm text-destructive rounded-lg bg-destructive/10 p-3'
                  >
                    <AlertTriangle size={14} />
                    {formError}
                  </motion.div>
                )}
                {formResult && (
                  <motion.div
                    key='result'
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className='space-y-3'
                  >
                    {/* Form Score */}
                    <div className='rounded-xl border p-4 space-y-2'>
                      <div className='flex items-center justify-between'>
                        <span className='text-sm font-medium'>Form Score</span>
                        <span className='text-2xl font-bold'>{formResult.formScore}/100</span>
                      </div>
                      <div className='relative h-3 rounded-full bg-muted overflow-hidden'>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${formResult.formScore}%` }}
                          transition={{ duration: 0.8, ease: 'easeOut' }}
                          className={`h-full rounded-full ${FORM_SCORE_COLOR(formResult.formScore)}`}
                        />
                      </div>
                      <Badge
                        variant='outline'
                        className={
                          formResult.safetyRating === 'SAFE'
                            ? 'text-green-600 border-green-200 bg-green-50'
                            : formResult.safetyRating === 'CAUTION'
                              ? 'text-amber-600 border-amber-200 bg-amber-50'
                              : 'text-red-600 border-red-200 bg-red-50'
                        }
                      >
                        {formResult.safetyRating === 'SAFE' ? '✓' : '⚠'} {formResult.safetyRating}
                      </Badge>
                    </div>

                    {/* Issues */}
                    {formResult.issues.length > 0 && (
                      <div>
                        <p className='text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide'>
                          Issues Found
                        </p>
                        <div className='space-y-1'>
                          {formResult.issues.map((issue, i) => (
                            <div key={i} className='flex items-start gap-2 text-xs'>
                              <AlertTriangle size={12} className='text-amber-500 mt-0.5 shrink-0' />
                              <span>{issue}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Corrections */}
                    {formResult.corrections.length > 0 && (
                      <div>
                        <p className='text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide'>
                          Corrections
                        </p>
                        <div className='space-y-1'>
                          {formResult.corrections.map((fix, i) => (
                            <div key={i} className='flex items-start gap-2 text-xs'>
                              <CheckCircle2 size={12} className='text-green-500 mt-0.5 shrink-0' />
                              <span>{fix}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>
        </motion.div>

        {/* Strength Curve */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Card className='h-full bg-gradient-to-br from-[#7B5EA7]/5 to-transparent'>
            <CardHeader className='pb-3'>
              <CardTitle className='text-base flex items-center gap-2'>
                <div className='p-1.5 rounded-lg bg-[#7B5EA7]/10'>
                  <TrendingUp size={16} className='text-[#7B5EA7]' />
                </div>
                Strength Curve
              </CardTitle>
              <CardDescription>Track your strength progression</CardDescription>
            </CardHeader>
            <CardContent className='space-y-3'>
              <div className='flex gap-2'>
                <Input
                  placeholder='e.g. bench-press, squat...'
                  value={strengthExercise}
                  onChange={(e) => setStrengthExercise(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleStrengthCurve()}
                  className='flex-1'
                />
                <Button
                  onClick={handleStrengthCurve}
                  disabled={strengthLoading || !strengthExercise.trim()}
                  size='sm'
                  className='gap-1.5 bg-gradient-to-r from-[#7B5EA7] to-[#4F8EF7] text-white shrink-0'
                >
                  {strengthLoading ? (
                    <Loader2 size={14} className='animate-spin' />
                  ) : (
                    <Target size={14} />
                  )}
                  Track
                </Button>
              </div>

              <AnimatePresence mode='wait'>
                {strengthError && (
                  <motion.div
                    key='error'
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className='flex items-center gap-2 text-sm text-destructive rounded-lg bg-destructive/10 p-3'
                  >
                    <AlertTriangle size={14} />
                    {strengthError}
                  </motion.div>
                )}
                {strengthData && (
                  <motion.div
                    key='result'
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className='space-y-3'
                  >
                    {/* Stats grid */}
                    <div className='grid grid-cols-2 gap-2'>
                      {[
                        {
                          label: 'Start Weight',
                          value: `${strengthData.startWeight}kg`,
                          icon: Dumbbell,
                          color: 'text-muted-foreground'
                        },
                        {
                          label: 'Current Weight',
                          value: `${strengthData.endWeight}kg`,
                          icon: Dumbbell,
                          color: 'text-[#4F8EF7]'
                        },
                        {
                          label: 'Total Gain',
                          value: `+${strengthData.percentGain.toFixed(1)}%`,
                          icon: TrendingUp,
                          color: 'text-green-500'
                        },
                        {
                          label: 'Days Tracked',
                          value: `${strengthData.daysElapsed}d`,
                          icon: Activity,
                          color: 'text-[#7B5EA7]'
                        }
                      ].map(({ label, value, icon: Icon, color }) => (
                        <div key={label} className='rounded-lg bg-muted/40 p-3 text-center'>
                          <Icon size={14} className={`mx-auto mb-1 ${color}`} />
                          <div className={`font-bold text-sm ${color}`}>{value}</div>
                          <div className='text-xs text-muted-foreground'>{label}</div>
                        </div>
                      ))}
                    </div>

                    {/* Trend indicator */}
                    {(() => {
                      const trendConfig = TREND_CONFIG[strengthData.trend];
                      const TrendIcon = trendConfig.icon;
                      return (
                        <div
                          className={`flex items-center gap-2 rounded-lg border p-3 ${trendConfig.color}`}
                        >
                          <TrendIcon size={16} />
                          <span className='text-sm font-medium'>Trend: {trendConfig.label}</span>
                        </div>
                      );
                    })()}

                    {/* Mini progress bar */}
                    <div>
                      <div className='flex justify-between text-xs text-muted-foreground mb-1'>
                        <span>{strengthData.startWeight}kg</span>
                        <span>{strengthData.endWeight}kg</span>
                      </div>
                      <Progress
                        value={Math.min(100, strengthData.percentGain * 2)}
                        className='h-2'
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
