/**
 * seed-exercises.ts
 * Fetches exercise data from:
 *  1. longhaul-fitness/exercises  (strength, flexibility, cardio JSON files)
 *  2. hasaneyldrm/exercises-dataset (ExerciseDB format — gifUrls + instructions)
 *
 * Deduplicates by slug. Tracks each import in DataImport table.
 * Run with:  npx tsx scripts/seed-exercises.ts
 */

import { PrismaClient, ExerciseType, ExerciseCategory, EquipmentType, WorkoutLocation, ExperienceLevel } from '@prisma/client';

const prisma = new PrismaClient();

// ─── Helpers ───────────────────────────────────────────────────────────────

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-');
}

/** Infer ExerciseType from longhaul file name */
function typeFromFile(file: 'strength' | 'flexibility' | 'cardio'): ExerciseType {
  if (file === 'cardio') return ExerciseType.CARDIO;
  if (file === 'flexibility') return ExerciseType.FLEXIBILITY;
  return ExerciseType.STRENGTH;
}

/** Infer ExerciseType from ExerciseDB bodyPart */
function typeFromBodyPart(bodyPart?: string): ExerciseType {
  const bp = (bodyPart ?? 'strength').toLowerCase();
  if (bp === 'cardio') return ExerciseType.CARDIO;
  if (bp === 'stretching') return ExerciseType.FLEXIBILITY;
  return ExerciseType.STRENGTH;
}

/** Classify exercise category from primary muscles */
function categoryFromMuscles(muscles: string[]): ExerciseCategory {
  const m = muscles.map(s => s.toLowerCase()).join(' ');
  if (m.includes('quad') || m.includes('hamstring') || m.includes('glute') || m.includes('calf') || m.includes('thigh')) {
    return ExerciseCategory.COMPOUND;
  }
  if (m.includes('abdominal') || m.includes('oblique') || m.includes('lower back')) {
    return ExerciseCategory.FUNCTIONAL;
  }
  if (m.includes('chest') || m.includes('lat') || m.includes('shoulder')) {
    return ExerciseCategory.COMPOUND;
  }
  if (m.includes('bicep') || m.includes('tricep') || m.includes('forearm') || m.includes('calf')) {
    return ExerciseCategory.ISOLATION;
  }
  return ExerciseCategory.FUNCTIONAL;
}

/** Map longhaul muscle names to normalized versions */
function normalizeMuscle(m: string): string {
  const map: Record<string, string> = {
    'lat': 'lats', 'lats': 'lats',
    'glute': 'glutes', 'glutes': 'glutes',
    'quad': 'quads', 'quads': 'quads',
    'hamstring': 'hamstrings', 'hamstrings': 'hamstrings',
    'calf': 'calves', 'calves': 'calves',
    'bicep': 'biceps', 'biceps': 'biceps',
    'tricep': 'triceps', 'triceps': 'triceps',
    'abdominal': 'abs', 'abs': 'abs',
    'oblique': 'obliques',
    'trap': 'traps', 'traps': 'traps',
    'forearm - inner': 'forearms',
    'forearm - outer': 'forearms',
    'forearms': 'forearms',
    'shoulder - front': 'shoulders',
    'shoulder - side': 'shoulders',
    'shoulder - back': 'rear_delts',
    'shoulders': 'shoulders',
    'rotator cuff - back': 'rear_delts',
    'rotator cuff - front': 'shoulders',
    'thigh - inner': 'hip_flexors',
    'thigh - outer': 'hip_flexors',
    'lower back': 'lower back',
    'chest': 'chest',
    'hip flexors': 'hip_flexors',
    'neck': 'traps',
    'spine': 'lower back',
  };
  return map[m.toLowerCase()] ?? m.toLowerCase().replace(/\s+/g, '_');
}

/** Infer EquipmentType from exercise name or equipment string */
function inferEquipment(name: string, equipmentStr?: string): EquipmentType[] {
  const source = `${name} ${equipmentStr ?? ''}`.toLowerCase();
  if (source.includes('trap bar')) return [EquipmentType.TRAP_BAR];
  if (source.includes('smith machine')) return [EquipmentType.SMITH_MACHINE];
  if (source.includes('kettlebell')) return [EquipmentType.KETTLEBELL];
  if (source.includes('dumbbell')) return [EquipmentType.DUMBBELL];
  if (source.includes('barbell')) return [EquipmentType.BARBELL];
  if (source.includes('cable')) return [EquipmentType.CABLE];
  if (source.includes('machine') || source.includes('leverage')) return [EquipmentType.MACHINE];
  if (source.includes('resistance band') || source.includes('band')) return [EquipmentType.RESISTANCE_BAND];
  if (source.includes('trx')) return [EquipmentType.TRX];
  if (source.includes('bosu')) return [EquipmentType.BOSU];
  if (source.includes('medicine ball')) return [EquipmentType.MEDICINE_BALL];
  if (source.includes('body weight') || source.includes('bodyweight')) return [EquipmentType.BODYWEIGHT];
  if (source.includes('assisted') || source.includes('weighted') || source.includes('sled')) return [EquipmentType.MACHINE];
  return [EquipmentType.BODYWEIGHT];
}

/** Map ExerciseDB equipment string to EquipmentType */
function mapEquipmentDB(equipment: string): EquipmentType[] {
  const e = equipment.toLowerCase();
  if (e === 'barbell' || e === 'olympic barbell' || e === 'ez barbell') return [EquipmentType.BARBELL];
  if (e === 'dumbbell' || e === 'hammer') return [EquipmentType.DUMBBELL];
  if (e === 'kettlebell') return [EquipmentType.KETTLEBELL];
  if (e === 'cable') return [EquipmentType.CABLE];
  if (e === 'machine' || e === 'leverage machine' || e === 'sled machine' || e === 'skierg machine' || e === 'stepmill machine' || e === 'stationary bike' || e === 'elliptical machine') return [EquipmentType.MACHINE];
  if (e === 'resistance band' || e === 'band' || e === 'battle ropes') return [EquipmentType.RESISTANCE_BAND];
  if (e === 'trx') return [EquipmentType.TRX];
  if (e === 'bosu ball') return [EquipmentType.BOSU];
  if (e === 'medicine ball') return [EquipmentType.MEDICINE_BALL];
  if (e === 'trap bar') return [EquipmentType.TRAP_BAR];
  if (e === 'smith machine') return [EquipmentType.SMITH_MACHINE];
  if (e === 'body weight' || e === 'assisted' || e === 'weighted') return [EquipmentType.BODYWEIGHT];
  return [EquipmentType.NONE];
}

/** Determine workout location from equipment */
function inferLocation(equipment: EquipmentType[]): WorkoutLocation[] {
  const eq = equipment[0];
  if (eq === EquipmentType.BODYWEIGHT || eq === EquipmentType.NONE || eq === EquipmentType.RESISTANCE_BAND) {
    return [WorkoutLocation.HOME, WorkoutLocation.GYM];
  }
  return [WorkoutLocation.GYM];
}

/** Generate keywords from exercise fields */
function buildKeywords(name: string, muscles: string[], type: ExerciseType): string[] {
  const kw = new Set<string>();
  name.toLowerCase().split(/\s+/).forEach(w => w.length > 2 && kw.add(w));
  muscles.forEach(m => m.split('_').forEach(p => kw.add(p)));
  kw.add(type.toLowerCase());
  return Array.from(kw);
}

// ─── Longhaul Sources ──────────────────────────────────────────────────────

interface LonghaulExercise {
  pk: string;
  name: string;
  slug: string;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  steps?: string[];
  notes?: string;
  instructions?: string[];
}

async function fetchLonghaulFile(file: 'strength' | 'flexibility' | 'cardio'): Promise<LonghaulExercise[]> {
  const url = `https://raw.githubusercontent.com/longhaul-fitness/exercises/main/${file}.json`;
  console.log(`  Fetching ${url}...`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${file}.json: ${res.status}`);
  return res.json();
}

async function seedLonghaul(seen: Set<string>): Promise<{ success: number; duplicates: number; failures: number }> {
  const files = ['strength', 'flexibility', 'cardio'] as const;
  let success = 0, duplicates = 0, failures = 0;

  for (const file of files) {
    const exercises = await fetchLonghaulFile(file);
    console.log(`  ${file}.json: ${exercises.length} entries`);

    const toCreate: any[] = [];
    for (const ex of exercises) {
      try {
        const slug = toSlug(ex.name);
        if (seen.has(slug)) { duplicates++; continue; }
        seen.add(slug);

        const primaryMuscles = (ex.primaryMuscles ?? []).map(normalizeMuscle);
        const secondaryMuscles = (ex.secondaryMuscles ?? []).map(normalizeMuscle);
        const type = typeFromFile(file);
        const equipment = inferEquipment(ex.name);
        const steps = ex.steps?.filter(Boolean) ?? [];
        const tips = ex.notes?.trim() ? [ex.notes.replace(/<[^>]+>/g, '').trim()] : [];

        toCreate.push({
          name: ex.name,
          slug,
          externalId: `longhaul-${ex.pk}`,
          type,
          category: categoryFromMuscles(primaryMuscles),
          primaryMuscles,
          secondaryMuscles,
          equipment,
          workoutLocation: inferLocation(equipment),
          steps,
          instructions: steps,
          tips,
          notes: ex.notes ?? undefined,
          difficulty: ExperienceLevel.INTERMEDIATE,
          keywords: buildKeywords(ex.name, primaryMuscles, type),
          dataSource: 'longhaul',
          isActive: true,
          isVerified: true,
        });
      } catch (e: any) {
        console.error(`    ✗ Failed to process ${ex.name}: ${e.message}`);
        failures++;
      }
    }

    if (toCreate.length > 0) {
      console.log(`    Bulk inserting ${toCreate.length} new exercises for ${file}...`);
      const result = await prisma.exercise.createMany({ data: toCreate, skipDuplicates: true });
      success += result.count;
    }
  }
  return { success, duplicates, failures };
}

// ─── ExerciseDB (hasaneyldrm) Source ──────────────────────────────────────

interface ExerciseDBRecord {
  id: string;
  name: string;
  body_part: string;
  equipment: string;
  gif_url?: string;
  target?: string;
  muscle_group?: string;
  secondary_muscles?: string[];
  instruction_steps?: {
    en?: string[];
  };
}

async function seedExerciseDB(seen: Set<string>): Promise<{ success: number; duplicates: number; failures: number }> {
  const url = 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/data/exercises.json';
  console.log(`  Fetching ExerciseDB dataset (~5 MB)...`);
  
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch exercises.json: ${res.status}`);
  const exercises: ExerciseDBRecord[] = await res.json();
  console.log(`  ExerciseDB dataset: ${exercises.length} entries`);

  let success = 0, duplicates = 0, failures = 0;
  const toCreate: any[] = [];
  const toUpdate: { slug: string; gifUrl: string }[] = [];

  for (const ex of exercises) {
    try {
      const slug = toSlug(ex.name);
      const gifUrl = ex.gif_url ? `https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/${ex.gif_url}` : undefined;
      const videoUrl = `https://raw.githubusercontent.com/bootstrapping-lab/exercisedb-api/main/media/${ex.id}.gif`;
      const steps = ex.instruction_steps?.en ?? [];

      if (seen.has(slug)) {
        duplicates++;
        if (gifUrl) {
          toUpdate.push({ slug, gifUrl });
        }
        continue;
      }
      seen.add(slug);

      const targetMuscle = ex.target || ex.muscle_group || 'other';
      const primaryMuscles = [normalizeMuscle(targetMuscle)];
      const secondaryMuscles = (ex.secondary_muscles ?? []).map(normalizeMuscle);
      const type = typeFromBodyPart(ex.body_part || 'strength');
      const equipment = mapEquipmentDB(ex.equipment || 'none');

      toCreate.push({
        name: ex.name,
        slug,
        externalId: `exercisedb-${ex.id}`,
        type,
        category: categoryFromMuscles(primaryMuscles),
        primaryMuscles,
        secondaryMuscles,
        equipment,
        workoutLocation: inferLocation(equipment),
        steps,
        instructions: steps,
        tips: [],
        gifUrl,
        imageUrl: gifUrl,
        videoUrl,
        difficulty: ExperienceLevel.BEGINNER,
        keywords: buildKeywords(ex.name, primaryMuscles, type),
        dataSource: 'exercisedb',
        isActive: true,
        isVerified: false,
      });
    } catch (e: any) {
      console.error(`    ✗ Failed to process ${ex.name}: ${e.message}`);
      failures++;
    }
  }

  if (toCreate.length > 0) {
    console.log(`    Bulk inserting ${toCreate.length} new ExerciseDB records...`);
    const result = await prisma.exercise.createMany({ data: toCreate, skipDuplicates: true });
    success = result.count;
  }

  if (toUpdate.length > 0) {
    console.log(`    Enriching ${toUpdate.length} existing exercises with gif URLs...`);
    for (const item of toUpdate) {
      try {
        await prisma.exercise.update({
          where: { slug: item.slug },
          data: { gifUrl: item.gifUrl, imageUrl: item.gifUrl },
        });
      } catch (e: any) {
        console.error(`    ✗ Failed to update ${item.slug}: ${e.message}`);
      }
    }
  }

  return { success, duplicates, failures };
}

// ─── Main ───────────────────────────────────────────────────────────────────

async function main() {
  console.log('🏋️  FitLife AI — Exercise Database Seeder');
  console.log('━'.repeat(50));

  const seen = new Set<string>();

  // Pre-load existing database entries to seen set to avoid duplicate upserts
  console.log('🔍 Loading existing exercises from database...');
  const existing = await prisma.exercise.findMany({ select: { slug: true } });
  for (const ex of existing) {
    seen.add(ex.slug);
  }
  console.log(`   Found ${existing.length} existing exercises.`);

  // ── Phase 1: Longhaul ──────────────────────────────
  console.log('\n📦 Source 1: longhaul-fitness/exercises');
  const importLonghaul = await prisma.dataImport.create({
    data: {
      source: 'longhaul',
      sourceUrl: 'https://github.com/longhaul-fitness/exercises',
      importType: 'exercises',
      status: 'IN_PROGRESS',
      startedAt: new Date(),
    },
  });

  let longhaulResult = { success: 0, duplicates: 0, failures: 0 };
  try {
    longhaulResult = await seedLonghaul(seen);
    await prisma.dataImport.update({
      where: { id: importLonghaul.id },
      data: {
        status: longhaulResult.failures === 0 ? 'COMPLETED' : 'PARTIAL',
        successCount: longhaulResult.success,
        duplicateCount: longhaulResult.duplicates,
        failureCount: longhaulResult.failures,
        totalRecords: longhaulResult.success + longhaulResult.duplicates + longhaulResult.failures,
        completedAt: new Date(),
      },
    });
    console.log(`  ✅ Inserted: ${longhaulResult.success} | Dupes: ${longhaulResult.duplicates} | Failed: ${longhaulResult.failures}`);
  } catch (e: any) {
    console.error('  ❌ Longhaul import failed:', e.message);
    await prisma.dataImport.update({
      where: { id: importLonghaul.id },
      data: { status: 'FAILED', errors: [e.message], completedAt: new Date() },
    });
  }

  // ── Phase 2: ExerciseDB ───────────────────────────
  console.log('\n📦 Source 2: hasaneyldrm/exercises-dataset (ExerciseDB format)');
  const importExerciseDB = await prisma.dataImport.create({
    data: {
      source: 'exercisedb',
      sourceUrl: 'https://github.com/hasaneyldrm/exercises-dataset',
      importType: 'exercises',
      status: 'IN_PROGRESS',
      startedAt: new Date(),
    },
  });

  let exerciseDBResult = { success: 0, duplicates: 0, failures: 0 };
  try {
    exerciseDBResult = await seedExerciseDB(seen);
    await prisma.dataImport.update({
      where: { id: importExerciseDB.id },
      data: {
        status: exerciseDBResult.failures === 0 ? 'COMPLETED' : 'PARTIAL',
        successCount: exerciseDBResult.success,
        duplicateCount: exerciseDBResult.duplicates,
        failureCount: exerciseDBResult.failures,
        totalRecords: exerciseDBResult.success + exerciseDBResult.duplicates + exerciseDBResult.failures,
        completedAt: new Date(),
      },
    });
    console.log(`  ✅ Inserted: ${exerciseDBResult.success} | Dupes: ${exerciseDBResult.duplicates} | Failed: ${exerciseDBResult.failures}`);
  } catch (e: any) {
    console.error('  ❌ ExerciseDB import failed:', e.message);
    await prisma.dataImport.update({
      where: { id: importExerciseDB.id },
      data: { status: 'FAILED', errors: [e.message], completedAt: new Date() },
    });
  }

  // ── Summary ──────────────────────────────────────
  const total = await prisma.exercise.count();
  console.log('\n' + '━'.repeat(50));
  console.log(`✨ Done! Total exercises in DB: ${total}`);
  console.log(`   Longhaul:   +${longhaulResult.success} new  (${longhaulResult.duplicates} dupes)`);
  console.log(`   ExerciseDB: +${exerciseDBResult.success} new  (${exerciseDBResult.duplicates} dupes)`);
  console.log('━'.repeat(50));
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());

