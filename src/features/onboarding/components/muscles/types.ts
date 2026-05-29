/**
 * Client-safe copy of Prisma's ExerciseAttributeValueEnum
 * Bypasses importing server-only @prisma/client on the frontend
 */
export enum ExerciseAttributeValueEnum {
  BICEPS = 'BICEPS',
  SHOULDERS = 'SHOULDERS',
  CHEST = 'CHEST',
  BACK = 'BACK',
  GLUTES = 'GLUTES',
  TRICEPS = 'TRICEPS',
  HAMSTRINGS = 'HAMSTRINGS',
  QUADRICEPS = 'QUADRICEPS',
  FOREARMS = 'FOREARMS',
  CALVES = 'CALVES',
  TRAPS = 'TRAPS',
  ABDOMINALS = 'ABDOMINALS',
  OBLIQUES = 'OBLIQUES'
}

export type Slug =
  | 'abs'
  | 'adductors'
  | 'ankles'
  | 'biceps'
  | 'calves'
  | 'chest'
  | 'deltoids'
  | 'feet'
  | 'forearm'
  | 'gluteal'
  | 'hamstring'
  | 'hands'
  | 'hair'
  | 'head'
  | 'knees'
  | 'lower-back'
  | 'neck'
  | 'obliques'
  | 'quadriceps'
  | 'tibialis'
  | 'trapezius'
  | 'triceps'
  | 'upper-back';

export interface BodyPart {
  color?: string;
  slug?: Slug;
  path?: {
    common?: string[];
    left?: string[];
    right?: string[];
  };
}
