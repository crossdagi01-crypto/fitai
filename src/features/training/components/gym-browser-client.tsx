'use client';

import { useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Icons } from '@/components/icons';
import {
  Dumbbell,
  Target,
  Timer,
  BookOpen,
  CheckCircle2,
  Activity,
  Award,
  Flame,
  Sparkles
} from 'lucide-react';

interface ExerciseItem {
  id: string;
  name: string;
  category: string;
  type: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: string[];
  difficulty: string;
  steps: string[];
  tips: string[];
  gifUrl: string | null;
  imageUrl: string | null;
  videoUrl: string | null;
}

interface Props {
  initialExercises: ExerciseItem[];
}

const ExerciseMediaContainer = ({
  gifUrl,
  imageUrl,
  videoUrl,
  alt
}: {
  gifUrl?: string | null;
  imageUrl?: string | null;
  videoUrl?: string | null;
  alt: string;
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const mediaSrc = gifUrl || imageUrl || videoUrl;

  return (
    <div className='relative w-full aspect-video rounded-xl overflow-hidden bg-muted border border-border/40 shadow-inner group'>
      {/* Dynamic black fade overlay */}
      <div className='absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent z-10 pointer-events-none' />

      {/* Loading state with shimmer and glowing ring */}
      {loading && (
        <div className='absolute inset-0 flex flex-col items-center justify-center bg-card z-20 animate-pulse'>
          <div className='relative flex items-center justify-center'>
            <div className='h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin z-10' />
            <div className='absolute inset-0 h-10 w-10 rounded-full border border-primary/30 animate-ping' />
          </div>
          <span className='text-[10px] text-muted-foreground font-black tracking-wider uppercase mt-3 animate-pulse'>
            Loading execution demo...
          </span>
        </div>
      )}

      {/* Media or Premium Fallback */}
      {error || !mediaSrc ? (
        <div className='absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-card to-muted/80 p-6 text-center select-none'>
          <div className='absolute inset-0 bg-radial-gradient from-primary/10 via-transparent to-transparent opacity-60 pointer-events-none' />
          <div className='relative z-10 space-y-2'>
            <div className='mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary border border-primary/25 shadow-lg relative'>
              <Dumbbell className='h-5 w-5 animate-pulse' />
            </div>
            <p className='text-xs font-black text-foreground tracking-tight'>
              Technical Execution Guide
            </p>
            <p className='text-[10px] text-muted-foreground max-w-[220px] mx-auto leading-relaxed'>
              Form steps, mechanics, and coaching cues listed below
            </p>
          </div>
        </div>
      ) : (
        <Image
          src={mediaSrc}
          alt={alt}
          fill
          unoptimized
          className='object-cover transition-transform duration-500 group-hover:scale-[1.03]'
          onLoad={() => setLoading(false)}
          onError={() => {
            setLoading(false);
            setError(true);
          }}
        />
      )}

      {/* Media Badge */}
      {mediaSrc && !error && !loading && (
        <div className='absolute bottom-3 left-3 z-20 flex items-center gap-1.5 bg-black/75 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/10'>
          <span className='h-1.5 w-1.5 rounded-full bg-primary animate-pulse' />
          <span className='text-[9px] font-black uppercase tracking-wider text-white'>
            Execution Video/GIF
          </span>
        </div>
      )}
    </div>
  );
};

const CATEGORIES = ['All', 'Compound', 'Isolation', 'Functional', 'Cardio'];

export function GymBrowserClient({ initialExercises }: Props) {
  const [exercises, setExercises] = useState<ExerciseItem[]>(initialExercises);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('All');
  const [selectedExercise, setSelectedExercise] = useState<ExerciseItem | null>(null);
  const [visibleCount, setVisibleCount] = useState(24);

  // Filter exercises
  const filteredExercises = exercises.filter((ex) => {
    const matchesSearch =
      ex.name.toLowerCase().includes(search.toLowerCase()) ||
      ex.primaryMuscles.some((m) => m.toLowerCase().includes(search.toLowerCase()));
    const matchesCategory =
      activeTab === 'All' || ex.category.toLowerCase() === activeTab.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  return (
    <div className='space-y-6'>
      {/* Search and Filters */}
      <div className='flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center bg-card p-4 rounded-2xl border border-border/60'>
        <div className='relative flex-1 max-w-md'>
          <Icons.search className='absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
          <Input
            placeholder='Search exercises or muscle groups...'
            className='pl-10 h-10 rounded-xl'
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setVisibleCount(24);
            }}
          />
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(val) => {
            setActiveTab(val);
            setVisibleCount(24);
          }}
          className='w-full md:w-auto'
        >
          <TabsList className='grid grid-cols-5 p-1 rounded-xl h-10 w-full md:w-[450px]'>
            {CATEGORIES.map((cat) => (
              <TabsTrigger key={cat} value={cat} className='rounded-lg text-xs font-semibold'>
                {cat}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Exercises Grid */}
      {filteredExercises.length > 0 ? (
        <>
          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'>
            <AnimatePresence mode='popLayout'>
              {filteredExercises.slice(0, visibleCount).map((ex, index) => {
                const diff = ex.difficulty.toLowerCase();
                return (
                  <motion.div
                    key={ex.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.2, delay: Math.min(6, index) * 0.03 }}
                  >
                    <Card className='relative overflow-hidden h-full flex flex-col justify-between group border-border/40 hover:border-primary/45 shadow-xs hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 bg-gradient-to-br from-card to-card/95'>
                      {/* Brand glow overlay on hover */}
                      <div className='absolute inset-0 bg-gradient-to-r from-primary/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none' />

                      <CardHeader className='p-4 pb-2 space-y-2 relative z-10'>
                        <div className='flex items-center justify-between'>
                          <Badge
                            variant='secondary'
                            className='bg-muted text-[9px] uppercase tracking-wider font-bold'
                          >
                            {ex.category} · {(ex.equipment || []).join(', ') || 'Bodyweight'}
                          </Badge>
                          <Badge
                            className={`text-[8px] font-black uppercase px-2 py-0.5 border ${
                              diff === 'beginner'
                                ? 'bg-green-500/10 text-green-500 border-green-500/20'
                                : diff === 'intermediate'
                                  ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                                  : 'bg-red-500/10 text-red-500 border-red-500/20'
                            }`}
                          >
                            {ex.difficulty}
                          </Badge>
                        </div>

                        <CardTitle className='text-sm font-extrabold line-clamp-1 group-hover:text-primary transition-colors'>
                          {ex.name}
                        </CardTitle>
                      </CardHeader>

                      <CardContent className='p-4 pt-2 flex-1 flex flex-col justify-between space-y-4 relative z-10'>
                        <div className='space-y-2'>
                          {/* Muscle groups */}
                          <div className='flex flex-wrap gap-1'>
                            {ex.primaryMuscles.map((m, i) => (
                              <Badge
                                key={`primary-${ex.id}-${m}-${i}`}
                                variant='secondary'
                                className='text-[9px] font-bold'
                              >
                                {m}
                              </Badge>
                            ))}
                            {ex.secondaryMuscles.slice(0, 2).map((m, i) => (
                              <Badge
                                key={`secondary-${ex.id}-${m}-${i}`}
                                variant='outline'
                                className='text-[9px] font-medium opacity-85'
                              >
                                {m}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        <div className='pt-2 border-t border-border/10'>
                          <Button
                            size='sm'
                            onClick={() => setSelectedExercise(ex)}
                            className='w-full h-8 text-[10px] font-bold rounded-xl bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground gap-1.5 transition-all'
                          >
                            <BookOpen size={10} />
                            View Technique Guide
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {filteredExercises.length > visibleCount && (
            <div className='flex justify-center pt-8 pb-4'>
              <Button
                onClick={() => setVisibleCount((prev) => prev + 24)}
                className='px-8 py-2.5 font-bold rounded-xl bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground border border-primary/20 hover:border-primary/40 transition-all duration-300 shadow-md shadow-primary/5 hover:shadow-lg hover:shadow-primary/10 flex items-center gap-2'
              >
                <Dumbbell className='h-4 w-4' />
                Load More Exercises ({filteredExercises.length - visibleCount} remaining)
              </Button>
            </div>
          )}
        </>
      ) : (
        <Card className='border-dashed'>
          <CardContent className='flex flex-col items-center py-16 text-center gap-4'>
            <Icons.search className='h-10 w-10 text-muted-foreground mx-auto' />
            <div>
              <h3 className='text-lg font-bold'>No Exercises Found</h3>
              <p className='text-muted-foreground text-sm mt-1 max-w-sm'>
                We couldn&apos;t find any exercises matching &ldquo;{search}&rdquo; inside{' '}
                {activeTab}. Try checking your filters or searching another term.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Technique Guide Popup Modal */}
      <AnimatePresence>
        {selectedExercise && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className='fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4'
            onClick={() => setSelectedExercise(null)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 12 }}
              className='bg-card border border-border/40 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl p-6 space-y-6'
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className='flex justify-between items-start gap-4'>
                <div>
                  <span className='text-[10px] font-black uppercase tracking-widest text-primary flex items-center gap-1'>
                    <Activity size={10} />
                    {selectedExercise.category} ·{' '}
                    {(selectedExercise.equipment || []).join(', ') || 'Bodyweight'}
                  </span>
                  <h2 className='text-lg font-black text-foreground mt-1 leading-tight'>
                    {selectedExercise.name}
                  </h2>
                  <p className='text-xs text-muted-foreground mt-1.5'>
                    Detailed physical mechanics and structural muscle targets.
                  </p>
                </div>
                <button
                  onClick={() => setSelectedExercise(null)}
                  className='p-1 rounded-lg hover:bg-muted text-muted-foreground transition-colors font-bold text-xs'
                >
                  ✕
                </button>
              </div>

              {/* Premium Demonstration GIF/Image Panel */}
              <ExerciseMediaContainer
                gifUrl={selectedExercise.gifUrl}
                imageUrl={selectedExercise.imageUrl}
                videoUrl={selectedExercise.videoUrl}
                alt={selectedExercise.name}
              />

              {/* Stats */}
              <div className='grid grid-cols-3 gap-2 text-center border-y border-border/10 py-3.5'>
                {[
                  { label: 'Difficulty', val: selectedExercise.difficulty, color: 'text-primary' },
                  { label: 'Movement Type', val: selectedExercise.type, color: 'text-blue-500' },
                  {
                    label: 'Target Category',
                    val: selectedExercise.category,
                    color: 'text-amber-500'
                  }
                ].map((item) => (
                  <div key={item.label} className='space-y-0.5'>
                    <p className='text-sm font-black capitalize text-foreground'>{item.val}</p>
                    <p className='text-[9px] text-muted-foreground uppercase font-black tracking-widest'>
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>

              {/* Ingredients / Steps grid */}
              <div className='grid md:grid-cols-2 gap-5 text-xs max-h-[280px] overflow-y-auto scrollbar-thin'>
                <div className='space-y-3'>
                  <h4 className='font-extrabold uppercase tracking-widest text-muted-foreground text-[10px] flex items-center gap-1'>
                    <Target size={11} className='text-primary' />
                    Muscle Groups
                  </h4>
                  <div className='space-y-2'>
                    <p className='font-extrabold text-[9px] text-primary uppercase'>
                      Primary Targets
                    </p>
                    {selectedExercise.primaryMuscles.map((muscle, i) => (
                      <div key={i} className='flex items-start gap-2 border-b border-border/5 pb-1'>
                        <CheckCircle2 size={12} className='text-primary shrink-0 mt-0.5' />
                        <span className='font-medium text-foreground'>{muscle}</span>
                      </div>
                    ))}
                    {selectedExercise.secondaryMuscles.length > 0 && (
                      <>
                        <p className='font-extrabold text-[9px] text-muted-foreground uppercase pt-2'>
                          Secondary Assist
                        </p>
                        {selectedExercise.secondaryMuscles.map((muscle, i) => (
                          <div
                            key={i}
                            className='flex items-start gap-2 border-b border-border/5 pb-1'
                          >
                            <span className='text-muted-foreground shrink-0'>•</span>
                            <span className='text-muted-foreground'>{muscle}</span>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                </div>

                <div className='space-y-3'>
                  <h4 className='font-extrabold uppercase tracking-widest text-muted-foreground text-[10px] flex items-center gap-1'>
                    <Award size={11} className='text-primary' />
                    Step Execution
                  </h4>
                  <div className='space-y-2.5'>
                    {selectedExercise.steps.length > 0 ? (
                      selectedExercise.steps.map((step, i) => (
                        <div key={i} className='flex gap-2'>
                          <span className='flex-shrink-0 w-4 h-4 rounded-full bg-primary/20 text-primary font-black text-[9px] flex items-center justify-center mt-0.5'>
                            {i + 1}
                          </span>
                          <p className='text-muted-foreground leading-relaxed'>{step}</p>
                        </div>
                      ))
                    ) : (
                      <p className='text-muted-foreground'>Standard execution steps apply.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Pro Tips */}
              {selectedExercise.tips.length > 0 && (
                <div className='rounded-xl bg-muted/40 border p-3 text-xs flex gap-2'>
                  <Flame size={14} className='text-amber-500 shrink-0 mt-0.5' />
                  <div className='space-y-1'>
                    <p className='font-bold text-foreground'>AI Coaching Cues</p>
                    {selectedExercise.tips.map((tip, i) => (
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
