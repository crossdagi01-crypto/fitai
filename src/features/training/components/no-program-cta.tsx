'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dumbbell, Sparkles, AlertCircle, ArrowRight, Loader2, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';

interface NoProgramCtaProps {
  hasProfile: boolean;
}

export function NoProgramCta({ hasProfile }: NoProgramCtaProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [durationWeeks, setDurationWeeks] = useState(1);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const stages = [
    'Analyzing Physical Profile & Injury Limitations...',
    'Querying Database Exercises & Equipment Catalogs...',
    'Synthesizing customized day-by-day routines with Gemini 3.5...',
    'Retrieving instructional YouTube form video tutorials for every lift...',
    'Committing custom program details securely to database...'
  ];

  const [gyms, setGyms] = useState<any[]>([]);
  const [selectedGymId, setSelectedGymId] = useState<string | null>(null);

  useEffect(() => {
    if (hasProfile) {
      // Fetch current selection
      fetch('/api/user/select-wellness')
        .then((res) => res.json())
        .then((data) => {
          if (data.profile) {
            setSelectedGymId(data.profile.selectedGymId);
          }
        })
        .catch((err) => console.error(err));

      // Fetch active gyms
      fetch('/api/locations/gyms')
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) {
            setGyms(data.filter((g: any) => g.isActive));
          }
        })
        .catch((err) => console.error(err));
    }
  }, [hasProfile]);

  const handleSelectGym = async (gymId: string | null) => {
    setSelectedGymId(gymId);
    try {
      await fetch('/api/user/select-wellness', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selectedGymId: gymId
        })
      });
      if (gymId) {
        toast.success('Preferred gym linked for training plan generation!');
      } else {
        toast.info('Preferred gym cleared.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to link preferred gym.');
    }
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isGenerating) {
      setStage(0);
      interval = setInterval(() => {
        setStage((prev) => (prev < stages.length - 1 ? prev + 1 : prev));
      }, 5000);
    }
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGenerating]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError(null);
    try {
      const response = await fetch('/api/coach/generate-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ planType: 'training', durationWeeks })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate training program');
      }

      toast.success('AI training program generated successfully!');
      // Force refreshing the server component and updating the page layout
      window.location.reload();
    } catch (err: any) {
      console.error(err);
      const errMsg = err.message || 'Failed to generate program. Please try again.';
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleOnboarding = () => {
    router.push('/onboarding');
  };

  return (
    <div className='max-w-md mx-auto my-12 relative overflow-hidden rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-8 text-center transition-all hover:border-border/80 shadow-xl'>
      {/* Decorative background glow */}
      <div className='absolute -top-12 -left-12 w-24 h-24 bg-primary/10 rounded-full blur-xl pointer-events-none' />
      <div className='absolute -bottom-12 -right-12 w-24 h-24 bg-primary/10 rounded-full blur-xl pointer-events-none' />

      {!isGenerating ? (
        <div className='flex flex-col items-center gap-6 relative z-10'>
          <div className='p-4 rounded-full bg-primary/10 text-primary border border-primary/20 animate-pulse'>
            <Dumbbell size={40} className='stroke-[2.5]' />
          </div>

          <div className='space-y-2'>
            <h2 className='text-2xl font-black tracking-tight text-foreground'>Begin Your Plan</h2>
            <p className='text-muted-foreground text-xs leading-relaxed max-w-sm mx-auto'>
              {hasProfile
                ? "You don't have an active training program. Let's harness our AI engine to generate a personalized workout split tailored to your exact stats and goals."
                : 'Complete your fitness onboarding questionnaire to supply your physical stats, goals, experience, and available equipment, allowing our AI to craft your custom program.'}
            </p>
          </div>

          {error && (
            <div className='flex items-center gap-2 p-3 text-[11px] font-semibold text-rose-500 bg-rose-500/10 border border-rose-500/20 rounded-xl w-full text-left'>
              <AlertCircle size={14} className='shrink-0' />
              <span>{error}</span>
            </div>
          )}

          {hasProfile && (
            <>
              {/* Duration selection pills */}
              <div className='w-full text-left space-y-2'>
                <label className='text-[10px] uppercase font-bold text-muted-foreground tracking-wider block'>
                  Choose Plan Duration
                </label>
                <div className='grid grid-cols-4 gap-1.5'>
                  {[
                    { val: 1, lbl: '7 Days' },
                    { val: 2, lbl: '2 Weeks' },
                    { val: 3, lbl: '3 Weeks' },
                    { val: 4, lbl: '1 Month' }
                  ].map((d) => (
                    <button
                      key={d.val}
                      onClick={() => setDurationWeeks(d.val)}
                      className={`py-2 rounded-xl border font-bold text-[10px] transition-all ${
                        durationWeeks === d.val
                          ? 'border-primary bg-primary/15 text-primary scale-102 font-black shadow-xs'
                          : 'border-border/40 hover:bg-muted/40 text-foreground'
                      }`}
                    >
                      {d.lbl}
                    </button>
                  ))}
                </div>
              </div>
              {/* Optional Gym Selector */}
              <div className='w-full text-left space-y-2 mt-2'>
                <label className='text-[10px] uppercase font-bold text-muted-foreground tracking-wider block'>
                  Integrate Gym Equipment (Optional)
                </label>
                <select
                  value={selectedGymId || ''}
                  onChange={(e) => handleSelectGym(e.target.value || null)}
                  className='w-full text-xs bg-muted/65 border border-border/40 rounded-xl px-3 py-2.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary'
                >
                  <option value=''>None (Standard AI Generation)</option>
                  {gyms.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.address})
                    </option>
                  ))}
                </select>
                <p className='text-[9px] text-muted-foreground leading-normal'>
                  If selected, the AI will build workout plans utilizing the specific machinery and
                  amenities available at this gym.
                </p>
              </div>
            </>
          )}

          <div className='w-full pt-2'>
            {hasProfile ? (
              <Button
                onClick={handleGenerate}
                isLoading={isGenerating}
                className='w-full bg-primary text-primary-foreground font-black tracking-tight text-xs py-5 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30'
              >
                <Sparkles size={14} />
                Generate AI Training Program
              </Button>
            ) : (
              <Button
                onClick={handleOnboarding}
                className='w-full bg-primary text-primary-foreground font-black tracking-tight text-xs py-5 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30'
              >
                Start Onboarding Questionnaire
                <ArrowRight size={14} />
              </Button>
            )}
          </div>
        </div>
      ) : (
        /* Staged Progress Loader visualizer */
        <div className='py-4 flex flex-col items-center justify-center'>
          <Loader2 className='h-10 w-10 text-primary animate-spin mb-4' />
          <h4 className='text-sm font-black text-foreground mb-1'>
            Building Your Custom Workout Plan...
          </h4>
          <p className='text-xs text-muted-foreground max-w-xs text-center mx-auto mb-6 leading-relaxed'>
            Applying progressive overload, scheduling rest days, and mapping YouTube technique
            guides.
          </p>

          <div className='w-full text-left space-y-3.5 mt-2 max-w-xs mx-auto'>
            {stages.map((txt, idx) => {
              const isActive = stage === idx;
              const isCompleted = stage > idx;
              return (
                <div key={idx} className='flex items-start gap-2.5 text-[11px] leading-relaxed'>
                  <div className='shrink-0 mt-0.5'>
                    {isCompleted ? (
                      <div className='h-4.5 w-4.5 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center border border-emerald-500/35'>
                        <Check size={9} className='stroke-[3]' />
                      </div>
                    ) : isActive ? (
                      <Loader2 className='h-4.5 w-4.5 text-primary animate-spin' />
                    ) : (
                      <div className='h-4.5 w-4.5 rounded-full bg-muted border border-border/30 flex items-center justify-center text-[8px] font-bold text-muted-foreground'>
                        {idx + 1}
                      </div>
                    )}
                  </div>
                  <span
                    className={`font-semibold ${isActive ? 'text-primary' : isCompleted ? 'text-emerald-500/90' : 'text-muted-foreground/70'}`}
                  >
                    {txt}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
