'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { CustomIcons } from '@/components/custom-icons';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { IconLoader2, IconRuler2, IconScale, IconHeart, IconCamera } from '@tabler/icons-react';

interface Props {
  onSubmit: (data: LogEntry) => Promise<void>;
  currentWeight?: number | null;
  latestMeasurements?: {
    chestCm: number | null;
    waistCm: number | null;
    hipsCm: number | null;
    armsCm: number | null;
    thighsCm: number | null;
  } | null;
}

export interface LogEntry {
  weightKg: number | null;
  bodyFatPct: number | null;
  energyLevel: number | null;
  sleepHours: number | null;
  waterCups: number | null;
  moodScore: number | null;
  notes: string;
  chestCm?: number | null;
  waistCm?: number | null;
  hipsCm?: number | null;
  armsCm?: number | null;
  thighsCm?: number | null;
  photoUrl?: string | null;
}

const EMOJI_ENERGY = ['😴', '😔', '😐', '😊', '🔥'];
const EMOJI_MOOD = ['😞', '😕', '😐', '🙂', '😄'];

function EmojiScale({
  label,
  value,
  emojis,
  onChange
}: {
  label: string;
  value: number | null;
  emojis: string[];
  onChange: (v: number) => void;
}) {
  return (
    <div className='space-y-2'>
      <label className='text-sm font-medium'>{label}</label>
      <div className='flex gap-2 justify-between'>
        {emojis.map((e, i) => (
          <button
            key={i}
            type='button'
            onClick={() => onChange(i + 1)}
            className={`flex-1 rounded-xl py-2 text-xl transition-all ${
              value === i + 1
                ? 'bg-[#4F8EF7]/15 ring-2 ring-[#4F8EF7] scale-110'
                : 'bg-muted hover:bg-muted/80'
            }`}
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}

function NumInput({
  label,
  value,
  onChange,
  step = 0.1,
  min,
  max,
  placeholder,
  unit
}: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  step?: number;
  min?: number;
  max?: number;
  placeholder?: string;
  unit?: string;
}) {
  return (
    <div className='space-y-1.5'>
      <label className='text-xs font-semibold text-muted-foreground uppercase tracking-wide'>
        {label}
      </label>
      <div className='relative'>
        <input
          type='number'
          step={step}
          min={min}
          max={max}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
          placeholder={placeholder}
          className='w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#4F8EF7] pr-10'
        />
        {unit && (
          <span className='absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-medium'>
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}

export function ProgressLogForm({ onSubmit, currentWeight, latestMeasurements }: Props) {
  const [tab, setTab] = useState<'daily' | 'measurements'>('daily');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Daily stats
  const [weightKg, setWeightKg] = useState<number | null>(currentWeight ?? null);
  const [bodyFatPct, setBodyFatPct] = useState<number | null>(null);
  const [energyLevel, setEnergyLevel] = useState<number | null>(null);
  const [sleepHours, setSleepHours] = useState<number | null>(null);
  const [waterCups, setWaterCups] = useState<number | null>(null);
  const [moodScore, setMoodScore] = useState<number | null>(null);
  const [notes, setNotes] = useState('');

  // Measurements
  const [chestCm, setChestCm] = useState<number | null>(latestMeasurements?.chestCm ?? null);
  const [waistCm, setWaistCm] = useState<number | null>(latestMeasurements?.waistCm ?? null);
  const [hipsCm, setHipsCm] = useState<number | null>(latestMeasurements?.hipsCm ?? null);
  const [armsCm, setArmsCm] = useState<number | null>(latestMeasurements?.armsCm ?? null);
  const [thighsCm, setThighsCm] = useState<number | null>(latestMeasurements?.thighsCm ?? null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        weightKg,
        bodyFatPct,
        energyLevel,
        sleepHours,
        waterCups,
        moodScore,
        notes,
        chestCm,
        waistCm,
        hipsCm,
        armsCm,
        thighsCm
      });
      setSaved(true);
      toast.success('Progress logged! 💪');
      setTimeout(() => setSaved(false), 3000);
    } catch {
      toast.error('Failed to save log');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className='border border-border/60 overflow-hidden'>
      <CardHeader className='pb-0 pt-4 px-4'>
        <Tabs value={tab} onValueChange={(v) => setTab(v as 'daily' | 'measurements')}>
          <TabsList className='grid grid-cols-2 w-full rounded-xl'>
            <TabsTrigger value='daily' className='gap-1.5 text-xs'>
              <IconHeart size={14} /> Daily Log
            </TabsTrigger>
            <TabsTrigger value='measurements' className='gap-1.5 text-xs'>
              <IconRuler2 size={14} /> Measurements
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>

      <CardContent className='p-4 pt-4'>
        <form onSubmit={handleSubmit} className='space-y-5'>
          {tab === 'daily' ? (
            <>
              {/* Weight + Body Fat */}
              <div className='grid grid-cols-2 gap-3'>
                <NumInput
                  label='Weight'
                  value={weightKg}
                  onChange={setWeightKg}
                  step={0.1}
                  min={30}
                  max={300}
                  placeholder='75.5'
                  unit='kg'
                />
                <NumInput
                  label='Body Fat'
                  value={bodyFatPct}
                  onChange={setBodyFatPct}
                  step={0.5}
                  min={3}
                  max={60}
                  placeholder='optional'
                  unit='%'
                />
              </div>

              {/* Sleep + Water */}
              <div className='grid grid-cols-2 gap-3'>
                <NumInput
                  label='Sleep'
                  value={sleepHours}
                  onChange={setSleepHours}
                  step={0.5}
                  min={0}
                  max={24}
                  placeholder='7.5'
                  unit='hrs'
                />
                <NumInput
                  label='Water'
                  value={waterCups}
                  onChange={setWaterCups}
                  step={1}
                  min={0}
                  max={20}
                  placeholder='8'
                  unit='cups'
                />
              </div>

              <EmojiScale
                label='Energy Level'
                value={energyLevel}
                emojis={EMOJI_ENERGY}
                onChange={setEnergyLevel}
              />
              <EmojiScale
                label='Mood'
                value={moodScore}
                emojis={EMOJI_MOOD}
                onChange={setMoodScore}
              />

              <div className='space-y-1.5'>
                <label className='text-xs font-semibold text-muted-foreground uppercase tracking-wide'>
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder='How do you feel today?'
                  className='w-full resize-none rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#4F8EF7]'
                />
              </div>
            </>
          ) : (
            <>
              <div className='rounded-xl bg-muted/30 px-3 py-2.5 mb-1'>
                <p className='text-[11px] text-muted-foreground'>
                  Track your body measurements in centimeters. Measure in the morning before eating
                  for consistency.
                </p>
              </div>

              <div className='grid grid-cols-2 gap-3'>
                <NumInput
                  label='Chest'
                  value={chestCm}
                  onChange={setChestCm}
                  step={0.5}
                  min={50}
                  max={200}
                  placeholder='95'
                  unit='cm'
                />
                <NumInput
                  label='Waist'
                  value={waistCm}
                  onChange={setWaistCm}
                  step={0.5}
                  min={40}
                  max={180}
                  placeholder='80'
                  unit='cm'
                />
              </div>
              <div className='grid grid-cols-2 gap-3'>
                <NumInput
                  label='Hips'
                  value={hipsCm}
                  onChange={setHipsCm}
                  step={0.5}
                  min={50}
                  max={200}
                  placeholder='95'
                  unit='cm'
                />
                <NumInput
                  label='Arms'
                  value={armsCm}
                  onChange={setArmsCm}
                  step={0.5}
                  min={20}
                  max={80}
                  placeholder='35'
                  unit='cm'
                />
              </div>
              <NumInput
                label='Thighs'
                value={thighsCm}
                onChange={setThighsCm}
                step={0.5}
                min={30}
                max={100}
                placeholder='55'
                unit='cm'
              />

              {/* Photo section */}
              <div className='space-y-2'>
                <label className='text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5'>
                  <IconCamera size={13} /> Progress Photo
                </label>
                <div className='rounded-xl border-2 border-dashed border-border/60 p-6 text-center bg-muted/20'>
                  <IconCamera size={28} className='mx-auto text-muted-foreground/40 mb-2' />
                  <p className='text-xs text-muted-foreground'>Photo upload coming soon</p>
                  <p className='text-[10px] text-muted-foreground/60 mt-1'>
                    Will support cloud storage
                  </p>
                </div>
              </div>
            </>
          )}

          <motion.div whileTap={{ scale: 0.97 }}>
            <Button
              type='submit'
              className='w-full h-11 bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white rounded-xl font-semibold'
              disabled={saving}
            >
              {saving ? (
                <>
                  <IconLoader2 size={16} className='animate-spin mr-2' /> Saving…
                </>
              ) : saved ? (
                '✓ Logged!'
              ) : (
                'Save Progress'
              )}
            </Button>
          </motion.div>
        </form>
      </CardContent>
    </Card>
  );
}
