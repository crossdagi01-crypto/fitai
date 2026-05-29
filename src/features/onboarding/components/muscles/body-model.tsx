'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { ExerciseAttributeValueEnum, BodyPart, Slug } from './types';

// Asset data
import { bodyFront } from './assets/bodyFront';
import { bodyBack } from './assets/bodyBack';
import { bodyFemaleFront } from './assets/bodyFemaleFront';
import { bodyFemaleBack } from './assets/bodyFemaleBack';
import { SvgMaleWrapper, SvgFemaleWrapper } from './components/svg-wrappers';

// ── Slug → ExerciseAttributeValueEnum mapping ──────────────────────────────
const SLUG_TO_MUSCLE: Partial<Record<Slug, ExerciseAttributeValueEnum>> = {
  chest: ExerciseAttributeValueEnum.CHEST,
  'upper-back': ExerciseAttributeValueEnum.BACK,
  'lower-back': ExerciseAttributeValueEnum.BACK,
  biceps: ExerciseAttributeValueEnum.BICEPS,
  triceps: ExerciseAttributeValueEnum.TRICEPS,
  deltoids: ExerciseAttributeValueEnum.SHOULDERS,
  trapezius: ExerciseAttributeValueEnum.TRAPS,
  quadriceps: ExerciseAttributeValueEnum.QUADRICEPS,
  hamstring: ExerciseAttributeValueEnum.HAMSTRINGS,
  gluteal: ExerciseAttributeValueEnum.GLUTES,
  calves: ExerciseAttributeValueEnum.CALVES,
  abs: ExerciseAttributeValueEnum.ABDOMINALS,
  obliques: ExerciseAttributeValueEnum.OBLIQUES,
  forearm: ExerciseAttributeValueEnum.FOREARMS,
  adductors: ExerciseAttributeValueEnum.HAMSTRINGS
};

// Non-interactive decorative slugs (never highlighted/clickable)
const DECORATIVE_SLUGS: Slug[] = [
  'head',
  'hair',
  'neck',
  'hands',
  'feet',
  'ankles',
  'knees',
  'tibialis'
];

// ── ViewBox configs per gender+side ───────────────────────────────────────
const VIEW_BOXES = {
  male: {
    front: '0 0 724 1448',
    back: '724 0 724 1448'
  },
  female: {
    front: '-50 -40 734 1538',
    back: '756 0 774 1448'
  }
};

// ── Skin tone fills ────────────────────────────────────────────────────────
const SKIN_FILL = '#c8a882';
const HAIR_FILL = '#3f3f3f';
const HEAD_FILL = '#d4a574';

interface BodySvgProps {
  parts: BodyPart[];
  viewBox: string;
  selectedMuscles: string[];
  onToggle: (muscle: ExerciseAttributeValueEnum) => void;
  hoveredMuscle: ExerciseAttributeValueEnum | null;
  onHover: (muscle: ExerciseAttributeValueEnum | null) => void;
  label: string;
  gender: 'MALE' | 'FEMALE';
  side: 'front' | 'back';
}

function BodySvg({
  parts,
  viewBox,
  selectedMuscles,
  onToggle,
  hoveredMuscle,
  onHover,
  label,
  gender,
  side
}: BodySvgProps) {
  const getPathFill = (slug: Slug | undefined): string => {
    if (!slug) return SKIN_FILL;
    if (slug === 'hair') return HAIR_FILL;
    if (slug === 'head') return HEAD_FILL;
    if (DECORATIVE_SLUGS.includes(slug)) return SKIN_FILL;

    const muscle = SLUG_TO_MUSCLE[slug];
    if (!muscle) return SKIN_FILL;

    const isSelected = selectedMuscles.includes(muscle);
    const isHovered = hoveredMuscle === muscle;

    if (isSelected) return '#4F8EF7';
    if (isHovered) return '#93c5fd';
    return SKIN_FILL;
  };

  const getFilter = (slug: Slug | undefined): string => {
    if (!slug || DECORATIVE_SLUGS.includes(slug)) return '';
    const muscle = SLUG_TO_MUSCLE[slug];
    if (!muscle) return '';
    const isSelected = selectedMuscles.includes(muscle);
    return isSelected ? 'url(#glow)' : '';
  };

  const isClickable = (slug: Slug | undefined): boolean => {
    if (!slug) return false;
    if (DECORATIVE_SLUGS.includes(slug)) return false;
    return !!SLUG_TO_MUSCLE[slug];
  };

  const handleClick = (slug: Slug | undefined) => {
    if (!slug) return;
    const muscle = SLUG_TO_MUSCLE[slug];
    if (muscle) onToggle(muscle);
  };

  const handleMouseEnter = (slug: Slug | undefined) => {
    if (!slug || DECORATIVE_SLUGS.includes(slug)) return;
    const muscle = SLUG_TO_MUSCLE[slug];
    if (muscle) onHover(muscle);
  };

  const SvgWrapper = gender === 'FEMALE' ? SvgFemaleWrapper : SvgMaleWrapper;

  return (
    <SvgWrapper side={side} border='rgba(197, 162, 120, 0.45)'>
      {/* Body outline fill (skin) */}
      <rect fill={SKIN_FILL} width='100%' height='100%' opacity='0' />

      {parts.map((part, partIdx) => {
        const slug = part.slug;
        const clickable = isClickable(slug);
        const fill = getPathFill(slug);
        const filter = getFilter(slug);
        const muscle = slug ? SLUG_TO_MUSCLE[slug] : undefined;
        const isSelected = muscle ? selectedMuscles.includes(muscle) : false;

        const allPaths = [
          ...(part.path?.common || []),
          ...(part.path?.left || []),
          ...(part.path?.right || [])
        ];

        return allPaths.map((d, pathIdx) => (
          <path
            key={`${partIdx}-${pathIdx}`}
            d={d}
            fill={fill}
            filter={filter}
            stroke={
              isSelected
                ? '#2563eb'
                : clickable
                  ? 'rgba(100,116,139,0.3)'
                  : 'rgba(100,116,139,0.15)'
            }
            strokeWidth={isSelected ? 1.5 : 0.8}
            onClick={clickable ? () => handleClick(slug) : undefined}
            onMouseEnter={clickable ? () => handleMouseEnter(slug) : undefined}
            onMouseLeave={clickable ? () => onHover(null) : undefined}
            className={cn('transition-all duration-200', clickable && 'cursor-pointer')}
            style={{ paintOrder: 'stroke fill' }}
          />
        ));
      })}
    </SvgWrapper>
  );
}

// ── Main BodyModel ─────────────────────────────────────────────────────────
interface BodyModelProps {
  gender: 'MALE' | 'FEMALE';
  selectedMuscles: string[];
  onToggleMuscle: (muscle: ExerciseAttributeValueEnum) => void;
}

export function BodyModel({ gender, selectedMuscles, onToggleMuscle }: BodyModelProps) {
  const [hoveredMuscle, setHoveredMuscle] = useState<ExerciseAttributeValueEnum | null>(null);

  const isFemale = gender === 'FEMALE';
  const frontParts = isFemale ? bodyFemaleFront : bodyFront;
  const backParts = isFemale ? bodyFemaleBack : bodyBack;
  const viewBoxes = isFemale ? VIEW_BOXES.female : VIEW_BOXES.male;

  return (
    <div className='flex flex-col items-center gap-3 w-full'>
      {/* Gender badge */}
      <div className='flex items-center justify-center w-full'>
        <span className='text-[11px] font-semibold px-3 py-1 rounded-full bg-gradient-to-r from-[#4F8EF7]/20 to-[#7B5EA7]/20 text-[#4F8EF7] border border-[#4F8EF7]/30'>
          {isFemale ? '♀ Female' : '♂ Male'} body structures
        </span>
      </div>

      {/* SVG side-by-side canvas */}
      <div className='relative w-full flex flex-row items-center justify-center gap-6 md:gap-12 mt-2'>
        {/* Subtle background glow */}
        <div className='absolute inset-0 flex items-center justify-center pointer-events-none'>
          <div className='w-80 h-full rounded-full bg-gradient-to-b from-[#4F8EF7]/5 via-[#7B5EA7]/5 to-transparent blur-3xl' />
        </div>

        {/* Front view wrapper */}
        <div className='flex flex-col items-center gap-2'>
          <span className='text-[10px] font-bold tracking-widest text-muted-foreground/60 uppercase'>
            Anterior (Front)
          </span>
          <div
            className='transition-all duration-300'
            style={{ height: 420, width: isFemale ? 160 : 180 }}
          >
            <BodySvg
              key='front'
              parts={frontParts}
              viewBox={viewBoxes.front}
              selectedMuscles={selectedMuscles}
              onToggle={onToggleMuscle}
              hoveredMuscle={hoveredMuscle}
              onHover={setHoveredMuscle}
              label={`${gender === 'FEMALE' ? 'Female' : 'Male'} body front view`}
              gender={gender}
              side='front'
            />
          </div>
        </div>

        {/* Back view wrapper */}
        <div className='flex flex-col items-center gap-2'>
          <span className='text-[10px] font-bold tracking-widest text-muted-foreground/60 uppercase'>
            Posterior (Back)
          </span>
          <div
            className='transition-all duration-300'
            style={{ height: 420, width: isFemale ? 160 : 180 }}
          >
            <BodySvg
              key='back'
              parts={backParts}
              viewBox={viewBoxes.back}
              selectedMuscles={selectedMuscles}
              onToggle={onToggleMuscle}
              hoveredMuscle={hoveredMuscle}
              onHover={setHoveredMuscle}
              label={`${gender === 'FEMALE' ? 'Female' : 'Male'} body back view`}
              gender={gender}
              side='back'
            />
          </div>
        </div>
      </div>

      {/* Hover tooltip */}
      <div
        className={cn(
          'text-[11px] font-medium px-3 py-1 rounded-full transition-all duration-200 mt-2',
          hoveredMuscle
            ? 'bg-[#4F8EF7]/10 text-[#4F8EF7] border border-[#4F8EF7]/20 opacity-100'
            : 'opacity-0'
        )}
      >
        {hoveredMuscle
          ? `Click to ${selectedMuscles.includes(hoveredMuscle) ? 'deselect' : 'select'} ${hoveredMuscle.toLowerCase()}`
          : '‎'}
      </div>
    </div>
  );
}
