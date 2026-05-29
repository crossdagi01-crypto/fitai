'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Loader2,
  Zap,
  Calendar,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Target,
  Activity,
  Apple
} from 'lucide-react';

interface UnifiedPlanBuilderProps {
  onPlanGenerated?: (result: any) => void;
}

export function UnifiedPlanBuilder({ onPlanGenerated }: UnifiedPlanBuilderProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  // Configuration state
  const [weeks, setWeeks] = useState(4);
  const [syncEnabled, setSyncEnabled] = useState(true);
  const [carbCyclingEnabled, setCarbCyclingEnabled] = useState(true);
  const [periodizationType, setPeriodizationType] = useState<'linear' | 'undulating' | 'block'>(
    'undulating'
  );

  async function handleGeneratePlan() {
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await fetch('/api/plans/unified', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weeks,
          syncTrainingWithNutrition: syncEnabled,
          carbCyclingEnabled,
          periodizationType
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate plan');
      }

      setResult(data);
      onPlanGenerated?.(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex items-center gap-3'>
        <div className='p-2 rounded-lg bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7]'>
          <Sparkles size={24} className='text-white' />
        </div>
        <div>
          <h2 className='text-2xl font-bold'>Unified Plan Builder</h2>
          <p className='text-sm text-muted-foreground'>
            Generate synchronized meal and training plans with intelligent adaptation
          </p>
        </div>
      </div>

      {/* Configuration Card */}
      <Card className='border-2'>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <Target size={18} />
            Plan Configuration
          </CardTitle>
          <CardDescription>Customize your integrated fitness plan</CardDescription>
        </CardHeader>
        <CardContent className='space-y-6'>
          {/* Duration */}
          <div className='space-y-2'>
            <Label htmlFor='weeks'>Program Duration</Label>
            <Select value={weeks.toString()} onValueChange={(v) => setWeeks(parseInt(v))}>
              <SelectTrigger id='weeks'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='2'>2 Weeks</SelectItem>
                <SelectItem value='4'>4 Weeks (Recommended)</SelectItem>
                <SelectItem value='6'>6 Weeks</SelectItem>
                <SelectItem value='8'>8 Weeks</SelectItem>
                <SelectItem value='12'>12 Weeks</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Periodization Type */}
          <div className='space-y-2'>
            <Label htmlFor='periodization'>Training Periodization</Label>
            <Select value={periodizationType} onValueChange={(v: any) => setPeriodizationType(v)}>
              <SelectTrigger id='periodization'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='linear'>Linear (Progressive)</SelectItem>
                <SelectItem value='undulating'>Undulating (Varied)</SelectItem>
                <SelectItem value='block'>Block (Focused Phases)</SelectItem>
              </SelectContent>
            </Select>
            <p className='text-xs text-muted-foreground'>
              {periodizationType === 'linear' && 'Gradually increase intensity over time'}
              {periodizationType === 'undulating' && 'Vary intensity weekly for balanced progress'}
              {periodizationType === 'block' && 'Focus on specific goals in dedicated phases'}
            </p>
          </div>

          {/* Sync Toggle */}
          <div className='flex items-center justify-between rounded-lg border p-4'>
            <div className='space-y-0.5'>
              <div className='flex items-center gap-2'>
                <Activity size={16} className='text-[#4F8EF7]' />
                <Label htmlFor='sync' className='font-medium'>
                  Training-Nutrition Sync
                </Label>
              </div>
              <p className='text-sm text-muted-foreground'>
                Align meal plans with training schedule
              </p>
            </div>
            <Switch id='sync' checked={syncEnabled} onCheckedChange={setSyncEnabled} />
          </div>

          {/* Carb Cycling Toggle */}
          <div className='flex items-center justify-between rounded-lg border p-4'>
            <div className='space-y-0.5'>
              <div className='flex items-center gap-2'>
                <Apple size={16} className='text-amber-500' />
                <Label htmlFor='carb-cycling' className='font-medium'>
                  Carb Cycling
                </Label>
              </div>
              <p className='text-sm text-muted-foreground'>
                Higher carbs on training days, lower on rest days
              </p>
            </div>
            <Switch
              id='carb-cycling'
              checked={carbCyclingEnabled}
              onCheckedChange={setCarbCyclingEnabled}
              disabled={!syncEnabled}
            />
          </div>

          {/* Generate Button */}
          <Button
            onClick={handleGeneratePlan}
            disabled={loading}
            className='w-full bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white'
            size='lg'
          >
            {loading ? (
              <>
                <Loader2 size={18} className='animate-spin mr-2' />
                Generating Your Plan...
              </>
            ) : (
              <>
                <Zap size={18} className='mr-2' />
                Generate Unified Plan
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Error Display */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className='flex items-center gap-2 rounded-lg border border-destructive bg-destructive/10 p-4 text-destructive'
        >
          <AlertCircle size={18} />
          <span className='text-sm font-medium'>{error}</span>
        </motion.div>
      )}

      {/* Results Display */}
      {result && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className='space-y-4'
        >
          {/* Success Banner */}
          <Card className='border-green-500/50 bg-green-500/5'>
            <CardContent className='pt-6'>
              <div className='flex items-center gap-3'>
                <div className='p-2 rounded-full bg-green-500/10'>
                  <CheckCircle2 size={24} className='text-green-500' />
                </div>
                <div>
                  <h3 className='font-semibold text-lg'>Plan Generated Successfully!</h3>
                  <p className='text-sm text-muted-foreground'>
                    Your unified {weeks}-week plan is ready
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Synchronization Info */}
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center gap-2'>
                <Calendar size={18} />
                Plan Synchronization
              </CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              <div className='grid grid-cols-3 gap-4'>
                <div className='rounded-lg bg-blue-500/10 p-4 text-center'>
                  <div className='text-2xl font-bold text-blue-600'>
                    {result.synchronization.trainingDays.length}
                  </div>
                  <div className='text-xs text-muted-foreground'>Training Days/Week</div>
                </div>
                <div className='rounded-lg bg-amber-500/10 p-4 text-center'>
                  <div className='text-2xl font-bold text-amber-600'>
                    {result.synchronization.highCarbDays.length}
                  </div>
                  <div className='text-xs text-muted-foreground'>High Carb Days</div>
                </div>
                <div className='rounded-lg bg-green-500/10 p-4 text-center'>
                  <div className='text-2xl font-bold text-green-600'>
                    {result.synchronization.lowCarbDays.length}
                  </div>
                  <div className='text-xs text-muted-foreground'>Low Carb Days</div>
                </div>
              </div>

              {/* Weekly Schedule */}
              <div>
                <h4 className='text-sm font-semibold mb-2'>Weekly Schedule</h4>
                <div className='grid grid-cols-7 gap-1'>
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => {
                    const dayNum = i + 1;
                    const isTraining = result.synchronization.trainingDays.includes(dayNum);
                    const isHighCarb = result.synchronization.highCarbDays.includes(dayNum);
                    const isRest = result.synchronization.restDays.includes(dayNum);

                    return (
                      <div
                        key={day}
                        className={`rounded-md p-2 text-center text-xs ${
                          isTraining
                            ? 'bg-blue-500 text-white'
                            : isRest
                              ? 'bg-muted text-muted-foreground'
                              : 'bg-background border'
                        }`}
                      >
                        <div className='font-medium'>{day}</div>
                        <div className='text-[10px] mt-0.5'>
                          {isTraining ? '💪' : isRest ? '😴' : '—'}
                        </div>
                        <div className='text-[10px]'>{isHighCarb ? '🍞' : '🥗'}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Estimated Results */}
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center gap-2'>
                <TrendingUp size={18} />
                Estimated Results
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className='grid gap-3'>
                <div className='flex items-center justify-between rounded-lg bg-muted/50 p-3'>
                  <span className='text-sm text-muted-foreground'>Weekly Weight Change</span>
                  <Badge variant='outline' className='font-mono'>
                    {result.estimatedResults.weeklyWeightChange > 0 ? '+' : ''}
                    {result.estimatedResults.weeklyWeightChange.toFixed(2)} kg
                  </Badge>
                </div>
                <div className='flex items-center justify-between rounded-lg bg-muted/50 p-3'>
                  <span className='text-sm text-muted-foreground'>Muscle Gain Potential</span>
                  <Badge
                    variant={
                      result.estimatedResults.muscleGainPotential === 'High'
                        ? 'default'
                        : 'secondary'
                    }
                  >
                    {result.estimatedResults.muscleGainPotential}
                  </Badge>
                </div>
                <div className='flex items-center justify-between rounded-lg bg-muted/50 p-3'>
                  <span className='text-sm text-muted-foreground'>Fat Loss Potential</span>
                  <Badge
                    variant={
                      result.estimatedResults.fatLossPotential === 'High' ? 'default' : 'secondary'
                    }
                  >
                    {result.estimatedResults.fatLossPotential}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recommendations */}
          {result.recommendations && result.recommendations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center gap-2'>
                  <Sparkles size={18} />
                  Personalized Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className='space-y-2'>
                  {result.recommendations.map((rec: string, i: number) => (
                    <div key={i} className='flex items-start gap-2 text-sm'>
                      <CheckCircle2 size={14} className='text-green-500 mt-0.5 flex-shrink-0' />
                      <span>{rec}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </motion.div>
      )}
    </div>
  );
}
