/**
 * Exercise Data Importer
 * Imports exercises from multiple GitHub repositories into the database
 */

import {
  PrismaClient,
  ExerciseType,
  ExerciseCategory,
  EquipmentType,
  ExperienceLevel,
  WorkoutLocation
} from '@prisma/client';
import fs from 'fs/promises';
import path from 'path';

const prisma = new PrismaClient();

interface LonghaulExercise {
  pk: string;
  name: string;
  slug: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  steps: string[];
  notes: string;
}

interface ExerciseDBExercise {
  exerciseId: string;
  name: string;
  imageUrl?: string;
  equipments: string[];
  bodyParts: string[];
  gender?: string;
  exerciseType: string;
  targetMuscles: string[];
  secondaryMuscles: string[];
  videoUrl?: string;
  keywords: string[];
  overview?: string;
  instructions: string[];
  exerciseTips: string[];
  variations: string[];
  relatedExerciseIds: string[];
}

export class ExerciseImporter {
  private importId: string;
  private stats = {
    total: 0,
    success: 0,
    failure: 0,
    duplicate: 0
  };

  constructor(importId: string) {
    this.importId = importId;
  }

  /**
   * Import exercises from Longhaul Fitness repository
   */
  async importLonghaulExercises(dataPath: string) {
    console.log('🏋️ Importing Longhaul exercises...');

    try {
      // Import strength exercises
      const strengthPath = path.join(dataPath, 'strength.json');
      const strengthData = JSON.parse(
        await fs.readFile(strengthPath, 'utf-8')
      ) as LonghaulExercise[];

      for (const exercise of strengthData) {
        this.stats.total++;
        try {
          await this.importLonghaulExercise(exercise, 'STRENGTH');
          this.stats.success++;
        } catch (error) {
          console.error(`Failed to import ${exercise.name}:`, error);
          this.stats.failure++;
        }
      }

      // Import cardio exercises
      const cardioPath = path.join(dataPath, 'cardio.json');
      const cardioData = JSON.parse(await fs.readFile(cardioPath, 'utf-8')) as LonghaulExercise[];

      for (const exercise of cardioData) {
        this.stats.total++;
        try {
          await this.importLonghaulExercise(exercise, 'CARDIO');
          this.stats.success++;
        } catch (error) {
          console.error(`Failed to import ${exercise.name}:`, error);
          this.stats.failure++;
        }
      }

      // Import flexibility exercises if exists
      try {
        const flexPath = path.join(dataPath, 'flexibility.json');
        const flexData = JSON.parse(await fs.readFile(flexPath, 'utf-8')) as LonghaulExercise[];

        for (const exercise of flexData) {
          this.stats.total++;
          try {
            await this.importLonghaulExercise(exercise, 'FLEXIBILITY');
            this.stats.success++;
          } catch (error) {
            console.error(`Failed to import ${exercise.name}:`, error);
            this.stats.failure++;
          }
        }
      } catch (e) {
        console.log('No flexibility exercises found');
      }

      console.log('✅ Longhaul import complete:', this.stats);
    } catch (error) {
      console.error('❌ Longhaul import failed:', error);
      throw error;
    }
  }

  private async importLonghaulExercise(exercise: LonghaulExercise, type: ExerciseType) {
    // Check for duplicates
    const existing = await prisma.exercise.findUnique({
      where: { slug: exercise.slug }
    });

    if (existing) {
      this.stats.duplicate++;
      return;
    }

    // Map equipment from exercise name
    const equipment = this.extractEquipment(exercise.name);

    // Determine difficulty based on exercise complexity
    const difficulty = this.determineDifficulty(exercise);

    await prisma.exercise.create({
      data: {
        externalId: exercise.pk,
        name: exercise.name,
        slug: exercise.slug,
        type,
        category: type === 'STRENGTH' ? this.determineCategory(exercise) : undefined,
        primaryMuscles: this.normalizeMuscles(exercise.primaryMuscles),
        secondaryMuscles: this.normalizeMuscles(exercise.secondaryMuscles),
        equipment,
        workoutLocation: this.determineLocation(equipment),
        instructions: [],
        steps: exercise.steps,
        notes: exercise.notes || undefined,
        tips: [],
        difficulty,
        dataSource: 'longhaul',
        isVerified: true,
        isActive: true,
        keywords: this.generateKeywords(exercise)
      }
    });
  }

  /**
   * Import exercises from ExerciseDB API format
   */
  async importExerciseDBData(dataPath: string) {
    console.log('💪 Importing ExerciseDB exercises...');

    try {
      // This would typically fetch from the API or read from a JSON file
      // For now, we'll assume a JSON file exists
      const data = JSON.parse(await fs.readFile(dataPath, 'utf-8')) as ExerciseDBExercise[];

      for (const exercise of data) {
        this.stats.total++;
        try {
          await this.importExerciseDBExercise(exercise);
          this.stats.success++;
        } catch (error) {
          console.error(`Failed to import ${exercise.name}:`, error);
          this.stats.failure++;
        }
      }

      console.log('✅ ExerciseDB import complete:', this.stats);
    } catch (error) {
      console.error('❌ ExerciseDB import failed:', error);
      throw error;
    }
  }

  private async importExerciseDBExercise(exercise: ExerciseDBExercise) {
    const slug = this.createSlug(exercise.name);

    // Check for duplicates
    const existing = await prisma.exercise.findUnique({
      where: { slug }
    });

    if (existing) {
      this.stats.duplicate++;
      return;
    }

    const equipment = exercise.equipments.map((e) => this.mapEquipment(e));

    await prisma.exercise.create({
      data: {
        externalId: exercise.exerciseId,
        name: exercise.name,
        slug,
        type: exercise.exerciseType === 'STRENGTH' ? 'STRENGTH' : 'CARDIO',
        category: 'COMPOUND',
        primaryMuscles: exercise.targetMuscles,
        secondaryMuscles: exercise.secondaryMuscles,
        equipment,
        workoutLocation: this.determineLocation(equipment),
        instructions: exercise.instructions,
        steps: exercise.instructions,
        notes: exercise.overview,
        tips: exercise.exerciseTips,
        imageUrl: exercise.imageUrl,
        videoUrl: exercise.videoUrl,
        difficulty: 'INTERMEDIATE',
        variations: exercise.variations,
        relatedExerciseIds: exercise.relatedExerciseIds,
        keywords: exercise.keywords,
        dataSource: 'exercisedb',
        isVerified: true,
        isActive: true
      }
    });
  }

  // Helper methods
  private extractEquipment(name: string): EquipmentType[] {
    const equipment: EquipmentType[] = [];
    const nameLower = name.toLowerCase();

    if (nameLower.includes('barbell')) equipment.push('BARBELL');
    if (nameLower.includes('dumbbell')) equipment.push('DUMBBELL');
    if (nameLower.includes('kettlebell')) equipment.push('KETTLEBELL');
    if (nameLower.includes('cable')) equipment.push('CABLE');
    if (nameLower.includes('machine')) equipment.push('MACHINE');
    if (nameLower.includes('bodyweight') || nameLower.includes('body weight'))
      equipment.push('BODYWEIGHT');
    if (nameLower.includes('band')) equipment.push('RESISTANCE_BAND');
    if (nameLower.includes('trx')) equipment.push('TRX');
    if (nameLower.includes('bosu')) equipment.push('BOSU');
    if (nameLower.includes('trap bar')) equipment.push('TRAP_BAR');

    return equipment.length > 0 ? equipment : ['BODYWEIGHT'];
  }

  private mapEquipment(equipment: string): EquipmentType {
    const map: Record<string, EquipmentType> = {
      BARBELL: 'BARBELL',
      DUMBBELL: 'DUMBBELL',
      KETTLEBELL: 'KETTLEBELL',
      CABLE: 'CABLE',
      'LEVERAGE MACHINE': 'MACHINE',
      MACHINE: 'MACHINE',
      BODYWEIGHT: 'BODYWEIGHT',
      'RESISTANCE BAND': 'RESISTANCE_BAND',
      TRX: 'TRX',
      BOSU: 'BOSU',
      'MEDICINE BALL': 'MEDICINE_BALL',
      'TRAP BAR': 'TRAP_BAR',
      'SMITH MACHINE': 'SMITH_MACHINE'
    };

    return map[equipment.toUpperCase()] || 'BODYWEIGHT';
  }

  private determineLocation(equipment: EquipmentType[]): WorkoutLocation[] {
    if (
      equipment.includes('MACHINE') ||
      equipment.includes('CABLE') ||
      equipment.includes('SMITH_MACHINE')
    ) {
      return ['GYM'];
    }
    if (equipment.includes('BODYWEIGHT') || equipment.includes('RESISTANCE_BAND')) {
      return ['HOME', 'OUTDOOR', 'GYM'];
    }
    if (equipment.includes('BARBELL') || equipment.includes('TRAP_BAR')) {
      return ['GYM'];
    }
    return ['GYM', 'HOME'];
  }

  private determineCategory(exercise: LonghaulExercise): ExerciseCategory {
    const name = exercise.name.toLowerCase();

    // Compound movements
    if (
      name.includes('squat') ||
      name.includes('deadlift') ||
      name.includes('press') ||
      name.includes('pull-up') ||
      name.includes('row')
    ) {
      return 'COMPOUND';
    }

    // Olympic lifts
    if (name.includes('clean') || name.includes('snatch') || name.includes('jerk')) {
      return 'OLYMPIC';
    }

    // Bodyweight
    if (name.includes('push-up') || name.includes('plank') || name.includes('burpee')) {
      return 'BODYWEIGHT';
    }

    // Isolation
    if (
      name.includes('curl') ||
      name.includes('extension') ||
      name.includes('raise') ||
      name.includes('fly')
    ) {
      return 'ISOLATION';
    }

    return 'FUNCTIONAL';
  }

  private determineDifficulty(exercise: LonghaulExercise): ExperienceLevel {
    const name = exercise.name.toLowerCase();

    // Advanced exercises
    if (
      name.includes('olympic') ||
      name.includes('snatch') ||
      name.includes('clean and jerk') ||
      name.includes('muscle-up') ||
      name.includes('pistol')
    ) {
      return 'ADVANCED';
    }

    // Beginner exercises
    if (
      name.includes('machine') ||
      name.includes('assisted') ||
      name.includes('bodyweight') ||
      name.includes('plank') ||
      name.includes('wall')
    ) {
      return 'BEGINNER';
    }

    return 'INTERMEDIATE';
  }

  private normalizeMuscles(muscles: string[]): string[] {
    return muscles.map((m) => m.toUpperCase().replace(/\s+/g, '_'));
  }

  private generateKeywords(exercise: LonghaulExercise): string[] {
    const keywords = new Set<string>();

    // Add name words
    exercise.name
      .toLowerCase()
      .split(/[\s-]+/)
      .forEach((word) => {
        if (word.length > 2) keywords.add(word);
      });

    // Add muscle groups
    exercise.primaryMuscles.forEach((m) => keywords.add(m.toLowerCase()));
    exercise.secondaryMuscles.forEach((m) => keywords.add(m.toLowerCase()));

    return Array.from(keywords);
  }

  private createSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  async updateImportStats() {
    await prisma.dataImport.update({
      where: { id: this.importId },
      data: {
        status: this.stats.failure > 0 ? 'PARTIAL' : 'COMPLETED',
        totalRecords: this.stats.total,
        successCount: this.stats.success,
        failureCount: this.stats.failure,
        duplicateCount: this.stats.duplicate,
        completedAt: new Date()
      }
    });
  }
}

// CLI execution
const run = async () => {
  const importRecord = await prisma.dataImport.create({
    data: {
      source: 'multiple',
      importType: 'exercises',
      status: 'IN_PROGRESS',
      startedAt: new Date()
    }
  });

  const importer = new ExerciseImporter(importRecord.id);

  try {
    // Import from Longhaul
    await importer.importLonghaulExercises('./temp-repos/longhaul-exercises');

    // Import from ExerciseDB (if data file exists)
    // await importer.importExerciseDBData('./temp-repos/exercisedb-api/exercises.json');

    await importer.updateImportStats();
    console.log('🎉 All imports complete!');
  } catch (error) {
    console.error('❌ Import failed:', error);
    await prisma.dataImport.update({
      where: { id: importRecord.id },
      data: {
        status: 'FAILED',
        errors: { message: String(error) },
        completedAt: new Date()
      }
    });
  } finally {
    await prisma.$disconnect();
  }
};

run();
