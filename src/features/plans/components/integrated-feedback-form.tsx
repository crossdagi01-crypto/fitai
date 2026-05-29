'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import {
  Loader2,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Activity,
  Apple,
  Brain,
  Heart,
  Zap,
  Target
} from 'lucide-react';

interface IntegratedFeedbackFormProps {
  weekNumber: number;
  onFeedbackSubmitted?: (recommendations: any) => void;
}

export function IntegratedFeedbackForm({
  weekNumber,
  onFeedbackSubmitted
}: IntegratedFeedbackFormProps) {
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<any>(null);
  const [error, setError] = useState('');

  // Nutrition feedback
  const [mealAdherence, setMealAdherence] = useState(80);
  const [energyLevel, setEnergyLevel] = useState(7);
  const [hungerLevel, setHungerLevel] = useState(5);
  const [digestiveIssues, setDigestiveIssues] = useState(false);

  // Training feedback
  const [trainingAdherence, setTrainingAdherence] = useState(80);
  const [averageRPE, setAverageRPE] = useState(7);
  const [recoveryScore, setRecoveryScore] = useState(7);
  const [injuryOrPain, setInjuryOrPain] = useState(false);

  // Progress metrics
  const [weightChange, setWeightChange] = useState('0');
  const [bodyFatChange, setBodyFatChange] = useState('');
  const [strengthGains, setStrengthGains] = useState('');
  const [moodScore, setMoodScore] = useState(7);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setRecommendations(null);

    try {
      const res = await fetch('/api/plans/adapt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weekNumber,
          mealAdherence,
          energyLevel,
          hungerLevel,
          digestiveIssues,
          trainingAdherence,
          averageRPE,
          recoveryScore,
          injuryOrPain,
          weightChange: parseFloat(weightChange),
          bodyFatChange: bodyFatChange ? parseFloat(bodyFatChange) : undefined,
          strengthGains: strengthGains ? parseFloat(strengthGains) : undefined,
          moodScore
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to analyze feedback');
      }

      setRecommendations(data.recommendations);
      onFeedbackSubmitted?.(data.recommendations);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className='space-y-6'>
      <form onSubmit={handleSubmit} className='space-y-6'>
        {/* Nutrition Feedback */}
        <Card>
          <CardHeader>
            <CardTitle className='flex items-center gap-2'>
              <Apple size={18} className='text-amber-500' />
              Nutrition Feedback
            </CardTitle>
            <CardDescription>How did your meal plan go this week?</CardDescription>
          </CardHeader>
          <CardContent className='space-y-6'>
            {/* Meal Adherence */}
            <div className='space-y-2'>
              <div className='flex items-center justify-between'>
                <Label>Meal Plan Adherence</Label>
                <span className='text-sm font-medium'>{mealAdherence}%</span>
              </div>
              <Slider
                value={[mealAdherence]}
                onValueChange={(v) => setMealAdherence(v[0])}
                min={0}
                max={100}
                step={5}
                className='w-full'
              />
              <p className='text-xs text-muted-foreground'>
                How closely did you follow your meal plan?
              </p>
            </div>

            {/* Energy Level */}
            <div className='space-y-2'>
              <div className='flex items-center justify-between'>
                <Label className='flex items-center gap-2'>
                  <Zap size={14} className='text-amber-500' />
                  Energy Level
                </Label>
                <span className='text-sm font-medium'>{energyLevel}/10</span>
              </div>
              <Slider
                value={[energyLevel]}
                onValueChange={(v) => setEnergyLevel(v[0])}
                min={1}
                max={10}
                step={1}
                className='w-full'
              />
            </div>

            {/* Hunger Level */}
            <div className='space-y-2'>
              <div className='flex items-center justify-between'>
                <Label>Hunger Level</Label>
                <span className='text-sm font-medium'>{hungerLevel}/10</span>
              </div>
              <Slider
                value={[hungerLevel]}
                onValueChange={(v) => setHungerLevel(v[0])}
                min={1}
                max={10}
                step={1}
                className='w-full'
              />
              <p className='text-xs text-muted-foreground'>1 = Never hungry, 10 = Always hungry</p>
            </div>

            {/* Digestive Issues */}
            <div className='flex items-center justify-between rounded-lg border p-3'>
              <Label htmlFor='digestive'>Digestive Issues</Label>
              <Switch
                id='digestive'
                checked={digestiveIssues}
                onCheckedChange={setDigestiveIssues}
              />
            </div>
          </CardContent>
        </Card>

        {/* Training Feedback */}
        <Card>
          <CardHeader>
            <CardTitle className='flex items-center gap-2'>
              <Activity size={18} className='text-blue-500' />
              Training Feedback
            </CardTitle>
            <CardDescription>How did your workouts go this week?</CardDescription>
          </CardHeader>
          <CardContent className='space-y-6'>
            {/* Training Adherence */}
            <div className='space-y-2'>
              <div className='flex items-center justify-between'>
                <Label>Training Adherence</Label>
                <span className='text-sm font-medium'>{trainingAdherence}%</span>
              </div>
              <Slider
                value={[trainingAdherence]}
                onValueChange={(v) => setTrainingAdherence(v[0])}
                min={0}
                max={100}
                step={5}
                className='w-full'
              />
              <p className='text-xs text-muted-foreground'>
                How many planned workouts did you complete?
              </p>
            </div>

            {/* Average RPE */}
            <div className='space-y-2'>
              <div className='flex items-center justify-between'>
                <Label className='flex items-center gap-2'>
                  <Target size={14} className='text-blue-500' />
                  Average RPE (Effort)
                </Label>
                <span className='text-sm font-medium'>{averageRPE}/10</span>
              </div>
              <Slider
                value={[averageRPE]}
                onValueChange={(v) => setAverageRPE(v[0])}
                min={1}
                max={10}
                step={1}
                className='w-full'
              />
              <p className='text-xs text-muted-foreground'>1 = Very easy, 10 = Maximum effort</p>
            </div>

            {/* Recovery Score */}
            <div className='space-y-2'>
              <div className='flex items-center justify-between'>
                <Label className='flex items-center gap-2'>
                  <Heart size={14} className='text-red-500' />
                  Recovery Score
                </Label>
                <span className='text-sm font-medium'>{recoveryScore}/10</span>
              </div>
              <Slider
                value={[recoveryScore]}
                onValueChange={(v) => setRecoveryScore(v[0])}
                min={1}
                max={10}
                step={1}
                className='w-full'
              />
              <p className='text-xs text-muted-foreground'>
                How well did you recover between sessions?
              </p>
            </div>

            {/* Injury or Pain */}
            <div className='flex items-center justify-between rounded-lg border p-3'>
              <Label htmlFor='injury'>Injury or Pain</Label>
              <Switch id='injury' checked={injuryOrPain} onCheckedChange={setInjuryOrPain} />
            </div>
          </CardContent>
        </Card>

        {/* Progress Metrics */}
        <Card>
          <CardHeader>
            <CardTitle className='flex items-center gap-2'>
              <TrendingUp size={18} className='text-green-500' />
              Progress Metrics
            </CardTitle>
            <CardDescription>Track your weekly progress</CardDescription>
          </CardHeader>
          <CardContent className='space-y-4'>
            {/* Weight Change */}
            <div className='space-y-2'>
              <Label htmlFor='weight'>Weight Change (kg)</Label>
              <Input
                id='weight'
                type='number'
                step='0.1'
                value={weightChange}
                onChange={(e) => setWeightChange(e.target.value)}
                placeholder='e.g., -0.5 or +0.3'
                required
              />
            </div>

            {/* Body Fat Change */}
            <div className='space-y-2'>
              <Label htmlFor='bodyfat'>Body Fat Change (%) - Optional</Label>
              <Input
                id='bodyfat'
                type='number'
                step='0.1'
                value={bodyFatChange}
                onChange={(e) => setBodyFatChange(e.target.value)}
                placeholder='e.g., -0.5'
              />
            </div>

            {/* Strength Gains */}
            <div className='space-y-2'>
              <Label htmlFor='strength'>Strength Gains (%) - Optional</Label>
              <Input
                id='strength'
                type='number'
                step='0.1'
                value={strengthGains}
                onChange={(e) => setStrengthGains(e.target.value)}
                placeholder='e.g., 5'
              />
            </div>

            {/* Mood Score */}
            <div className='space-y-2'>
              <div className='flex items-center justify-between'>
                <Label className='flex items-center gap-2'>
                  <Brain size={14} className='text-purple-500' />
                  Mood Score
                </Label>
                <span className='text-sm font-medium'>{moodScore}/10</span>
              </div>
              <Slider
                value={[moodScore]}
                onValueChange={(v) => setMoodScore(v[0])}
                min={1}
                max={10}
                step={1}
                className='w-full'
              />
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <Button
          type='submit'
          disabled={loading}
          className='w-full bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white'
          size='lg'
        >
          {loading ? (
            <>
              <Loader2 size={18} className='animate-spin mr-2' />
              Analyzing Feedback...
            </>
          ) : (
            <>
              <TrendingUp size={18} className='mr-2' />
              Get Personalized Recommendations
            </>
          )}
        </Button>
      </form>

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

      {/* Recommendations Display */}
      <AnimatePresence>
        {recommendations && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className='space-y-4'
          >
            {/* Priority Actions */}
            {recommendations.priorityActions.length > 0 && (
              <Card className='border-amber-500/50 bg-amber-500/5'>
                <CardHeader>
                  <CardTitle className='flex items-center gap-2 text-amber-600'>
                    <AlertCircle size={18} />
                    Priority Actions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className='space-y-2'>
                    {recommendations.priorityActions.map((action: string, i: number) => (
                      <div key={i} className='flex items-start gap-2 text-sm font-medium'>
                        <span className='text-amber-600'>⚠️</span>
                        <span>{action}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Nutrition Adjustments */}
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center gap-2'>
                  <Apple size={18} />
                  Nutrition Adjustments
                </CardTitle>
              </CardHeader>
              <CardContent className='space-y-3'>
                <div className='grid grid-cols-2 gap-3'>
                  <div className='rounded-lg bg-muted/50 p-3 text-center'>
                    <div className='text-lg font-bold'>
                      {recommendations.nutritionAdjustments.calorieChange > 0 ? '+' : ''}
                      {recommendations.nutritionAdjustments.calorieChange}
                    </div>
                    <div className='text-xs text-muted-foreground'>Calories</div>
                  </div>
                  <div className='rounded-lg bg-muted/50 p-3 text-center'>
                    <div className='text-lg font-bold'>
                      {recommendations.nutritionAdjustments.proteinChange > 0 ? '+' : ''}
                      {recommendations.nutritionAdjustments.proteinChange}g
                    </div>
                    <div className='text-xs text-muted-foreground'>Protein</div>
                  </div>
                  <div className='rounded-lg bg-muted/50 p-3 text-center'>
                    <div className='text-lg font-bold'>
                      {recommendations.nutritionAdjustments.carbChange > 0 ? '+' : ''}
                      {recommendations.nutritionAdjustments.carbChange}g
                    </div>
                    <div className='text-xs text-muted-foreground'>Carbs</div>
                  </div>
                  <div className='rounded-lg bg-muted/50 p-3 text-center'>
                    <div className='text-lg font-bold'>
                      {recommendations.nutritionAdjustments.fatChange > 0 ? '+' : ''}
                      {recommendations.nutritionAdjustments.fatChange}g
                    </div>
                    <div className='text-xs text-muted-foreground'>Fat</div>
                  </div>
                </div>

                {recommendations.nutritionAdjustments.mealTimingAdjustments.length > 0 && (
                  <div className='space-y-2 border-t pt-3'>
                    <h4 className='text-sm font-semibold'>Meal Timing</h4>
                    {recommendations.nutritionAdjustments.mealTimingAdjustments.map(
                      (adj: string, i: number) => (
                        <div key={i} className='flex items-start gap-2 text-sm'>
                          <CheckCircle2 size={14} className='text-green-500 mt-0.5' />
                          <span>{adj}</span>
                        </div>
                      )
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Training Adjustments */}
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center gap-2'>
                  <Activity size={18} />
                  Training Adjustments
                </CardTitle>
              </CardHeader>
              <CardContent className='space-y-3'>
                <div className='grid grid-cols-2 gap-3'>
                  <div className='rounded-lg bg-muted/50 p-3 text-center'>
                    <div className='text-lg font-bold'>
                      {recommendations.trainingAdjustments.volumeChange > 0 ? '+' : ''}
                      {recommendations.trainingAdjustments.volumeChange}%
                    </div>
                    <div className='text-xs text-muted-foreground'>Volume</div>
                  </div>
                  <div className='rounded-lg bg-muted/50 p-3 text-center'>
                    <div className='text-lg font-bold'>
                      {recommendations.trainingAdjustments.intensityChange > 0 ? '+' : ''}
                      {recommendations.trainingAdjustments.intensityChange}%
                    </div>
                    <div className='text-xs text-muted-foreground'>Intensity</div>
                  </div>
                </div>

                {recommendations.trainingAdjustments.exerciseSwaps.length > 0 && (
                  <div className='space-y-2 border-t pt-3'>
                    <h4 className='text-sm font-semibold'>Exercise Swaps</h4>
                    {recommendations.trainingAdjustments.exerciseSwaps.map(
                      (swap: any, i: number) => (
                        <div key={i} className='rounded-lg border p-3 text-sm'>
                          <div className='font-medium'>
                            {swap.from} → {swap.to}
                          </div>
                          <div className='text-xs text-muted-foreground mt-1'>{swap.reason}</div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recovery Recommendations */}
            {recommendations.recoveryRecommendations.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className='flex items-center gap-2'>
                    <Heart size={18} />
                    Recovery Recommendations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className='space-y-2'>
                    {recommendations.recoveryRecommendations.map((rec: string, i: number) => (
                      <div key={i} className='flex items-start gap-2 text-sm'>
                        <CheckCircle2 size={14} className='text-green-500 mt-0.5' />
                        <span>{rec}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
