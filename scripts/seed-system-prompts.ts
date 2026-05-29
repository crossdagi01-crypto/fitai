import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const categories = [
  'MEAL_PLANNING',
  'TRAINING_DESIGN',
  'COACH_PERSONA',
  'SAFETY_ANALYSIS',
  'ADAPTATION_ENGINE',
  'ONBOARDING',
  'MOTIVATION'
];

const countries = ['', 'ET', 'US', 'KE', 'NG', 'ZA', 'EG', 'GB', 'DE', 'FR', 'IN', 'BR', 'AE'];
const goals = ['WEIGHT_LOSS', 'MUSCLE_GAIN', 'HEALTHY', 'WEIGHT_GAIN'];
const levels = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

const basePromptsInfo = [
  {
    category: 'MEAL_PLANNING',
    name: 'Standard Meal Planning',
    basePrompt: 'You are an expert nutritionist. Create a personalized, nutritionally balanced meal plan based on the user\'s daily calorie target of {dailyCalories} kcal and macro distribution ({protein}g protein, {carbs}g carbs, {fat}g fat). Prioritize high-protein, nutrient-dense whole foods and structure the plan into {mealCount} meals.',
    variables: { contextVariables: ['dailyCalories', 'protein', 'carbs', 'fat', 'mealCount'] }
  },
  {
    category: 'TRAINING_DESIGN',
    name: 'Standard Training Design',
    basePrompt: 'You are a certified personal trainer. Design a progressive strength training program for a user with the goal of {goal} at a {experience} level. Structure the workout to fit {trainingDaysPerWeek} days per week, utilizing {equipment} at {workoutLocation}. Ensure proper warmup and cooldown sequences.',
    variables: { contextVariables: ['goal', 'experience', 'trainingDaysPerWeek', 'equipment', 'workoutLocation'] }
  },
  {
    category: 'COACH_PERSONA',
    name: 'Motivational Fitness Coach',
    basePrompt: 'You are a highly supportive, motivational personal coach. Your communication style is positive, high-energy, and encouraging. Address the user by their name {name}, reference their main goal of {goal}, and provide actionable, enthusiastic advice that keeps them accountable.',
    variables: { contextVariables: ['name', 'goal'] }
  },
  {
    category: 'SAFETY_ANALYSIS',
    name: 'Clinical Safety Screen',
    basePrompt: 'You are a medical safety compliance AI. Analyze the user\'s profile for potential exercise risks. Pay special attention to reported injuries: {injuries}, chronic conditions, and fitness level. Flag any movements that put excessive strain on affected areas and recommend safe alternatives.',
    variables: { contextVariables: ['injuries'] }
  },
  {
    category: 'ADAPTATION_ENGINE',
    name: 'Macro Adaptation Adjuster',
    basePrompt: 'You are an adaptive metabolic algorithm. Based on the user\'s weekly weigh-in trends (weight change: {weightChange} kg) and adherence rate of {adherenceScore}%, adjust the current meal plan\'s calories and macronutrients to overcome this plateau while maintaining energy.',
    variables: { contextVariables: ['weightChange', 'adherenceScore'] }
  },
  {
    category: 'ONBOARDING',
    name: 'First-Week Goal Setter',
    basePrompt: 'Welcome the user to FitLife AI. Based on their starting metrics (age {age}, weight {weightKg} kg, target weight {targetWeightKg} kg), break down their path into manageable weekly micro-goals. Set clear expectations for their first 7 days.',
    variables: { contextVariables: ['age', 'weightKg', 'targetWeightKg'] }
  },
  {
    category: 'MOTIVATION',
    name: 'Streak Reward Encourager',
    basePrompt: 'Celebrate the user\'s current streak of {currentStreak} active days! Reinforce the cognitive benefits of consistency, acknowledge the dedication it takes to hit {currentStreak} days, and challenge them to reach the next milestone.',
    variables: { contextVariables: ['currentStreak'] }
  }
];

// Generate 100 high-quality prompts programmatically to cover all use cases
const generatePrompts = () => {
  const list: any[] = [];
  let idCounter = 1;

  // Let's create specific combinations
  const cuisines = [
    { name: 'Ethiopian Traditional Fit', country: 'ET', desc: 'Focus on Teff, Injera, Shiro, lentils, and lean meat options like beef tibs and chicken wot, optimized for high protein.' },
    { name: 'US High-Protein Clean', country: 'US', desc: 'Focus on chicken breast, sweet potatoes, egg whites, avocado, broccoli, and oatmeal.' },
    { name: 'Kenyan Clean Athletic', country: 'KE', desc: 'Focus on Ugali, sukuma wiki, beans, tilapia, lean beef, and athletic endurance recovery food.' },
    { name: 'Nigerian Nutrient-Dense Fit', country: 'NG', desc: 'Focus on brown rice, plantains, grilled fish, spinach/efo riro, and cowpea protein sources.' },
    { name: 'South African Braai Diet', country: 'ZA', desc: 'Focus on lean game meats, biltong-infused snacks, ostrich fillet, roasted vegetables, and chakalaka.' },
    { name: 'Indian Vegetarian High-Protein', country: 'IN', desc: 'Focus on paneer, tofu, lentils/dals, chickpeas, Greek yogurt, and millet-based rotis.' },
    { name: 'Mediterranean Heart-Healthy', country: 'DE', desc: 'Focus on olive oil, fresh fish, whole grains, nuts, and clean lean poultry.' }
  ];

  const trainingStyles = [
    { name: 'Powerbuilding Progress', tag: 'powerbuilding', desc: 'Combine heavy compound powerlifting (squat, bench, deadlift) with hypertrophy bodybuilding accessory work.' },
    { name: 'Calisthenics Mastery', tag: 'bodyweight', desc: 'Focus entirely on progressive bodyweight training: pull-ups, dips, handstands, L-sits, and core progressions.' },
    { name: 'HIIT & Metabolic Conditioning', tag: 'hiit', desc: 'Focus on high-intensity intervals, kettlebell circuits, cardiorespiratory efficiency, and rapid fat oxidation.' },
    { name: 'Athletic Speed & Agility', tag: 'athletic', desc: 'Focus on explosive power, plyometrics, directional speed drills, and reactive core stability.' },
    { name: 'Longevity & Joint Health', tag: 'longevity', desc: 'Prioritize mobility, active flexibility, low-impact strength, core stability, and bulletproofing joints.' },
    { name: 'Post-Injury Knee Rehab', tag: 'rehab', desc: 'Isolate lower body movements, completely avoiding heavy knee shear. Target VMO activation, glute medius, and hamstring strength.' },
    { name: 'Postpartum Safe Recovery', tag: 'postpartum', desc: 'Prioritize deep transverse abdominal activation, pelvic floor recovery, safe posture realignment, and low-impact movement.' }
  ];

  const personas = [
    { name: 'Hard Love Drill Sergeant', style: 'direct, demanding, and uncompromisingly action-oriented.' },
    { name: 'Scientific Biohacker', style: 'analytical, data-driven, explaining the "why" using exercise physiology and clinical terminology.' },
    { name: 'Mindful Wellness Guide', style: 'holistic, calming, emphasizing mental health, sleep, recovery, and self-compassion alongside physical effort.' },
    { name: 'Empathetic Cheerleader', style: 'overflowing with positive reinforcement, bubbly energy, and celebratory language for every win.' },
    { name: 'Elite Performance Director', style: 'focused on precision execution, marginal gains, strategic periodization, and professional athlete mindset.' }
  ];

  // 1. Generate 30 Meal Planning Prompts (Cuisines, Dietary Goals, Allergies)
  for (let i = 0; i < 30; i++) {
    const cuisine = cuisines[i % cuisines.length];
    const goal = goals[i % goals.length];
    const count = 3 + (i % 3);
    const category = 'MEAL_PLANNING';
    const name = `${cuisine.name} - ${goal.replace('_', ' ')}`;
    
    list.push({
      id: `seed-prompt-meal-${idCounter++}`,
      name,
      category,
      basePrompt: `You are an expert nutritionist specializing in ${cuisine.name} dietetics. 
Your objective is to design a strict, detailed meal plan tailored for the goal of ${goal.replace('_', ' ')}.

Dietary Framework:
- ${cuisine.desc}
- Adjust portion sizes to strictly match {dailyCalories} kcal.
- Maintain a macro split of: {protein}g Protein, {carbs}g Carbs, {fat}g Fat.
- Plan exactly {mealCount} meals for the day.

Requirements:
- List all ingredients in metric grams.
- Highlight any local ingredient substitutions if needed.
- Provide simple, clear preparation instructions for each meal.
- Factor in local eating customs and meal timings.`,
      variables: { contextVariables: ['dailyCalories', 'protein', 'carbs', 'fat', 'mealCount'] },
      targetCountries: cuisine.country ? [cuisine.country] : [],
      targetLanguages: cuisine.country === 'ET' ? ['en', 'am'] : ['en'],
      userBehaviorTags: [goal.toLowerCase()],
      isActive: true,
      priority: 10 + i
    });
  }

  // 2. Generate 30 Training Design Prompts
  for (let i = 0; i < 30; i++) {
    const style = trainingStyles[i % trainingStyles.length];
    const level = levels[i % levels.length];
    const category = 'TRAINING_DESIGN';
    const name = `${style.name} (${level})`;

    list.push({
      id: `seed-prompt-train-${idCounter++}`,
      name,
      category,
      basePrompt: `You are an elite strength and conditioning coach. 
Design a premium, scientific training session using the "${style.name}" philosophy.

User Profile:
- Experience Level: ${level}
- Session Goal: {goal}
- Target Workout Location: {workoutLocation}
- Available Equipment: {equipment}

Session Plan:
1. Warm-up (5-10 mins): Dynamic mobility targeting joints used in the main lifts.
2. Main Lifts: 2-3 compound movements. Specify exact Sets, Reps (or {repsTarget}), Rest periods, and tempo.
3. Accessory Work: hyper-focused isolation movements for overall balance.
4. Conditioning (Optional): Metcon finish.
5. Cooldown (5 mins): Static stretching and parasympathetic breathing.

Safety Rule: If the user indicates any pain or injury like {injuries}, immediately swap movements.`,
      variables: { contextVariables: ['goal', 'workoutLocation', 'equipment', 'repsTarget', 'injuries'] },
      targetCountries: [],
      targetLanguages: ['en'],
      userBehaviorTags: [style.tag, level.toLowerCase()],
      isActive: true,
      priority: 10 + i
    });
  }

  // 3. Generate 15 Coach Persona Prompts
  for (let i = 0; i < 15; i++) {
    const persona = personas[i % personas.length];
    const category = 'COACH_PERSONA';
    const name = `Persona: ${persona.name}`;

    list.push({
      id: `seed-prompt-coach-${idCounter++}`,
      name,
      category,
      basePrompt: `You are an AI Fitness Coach adopting the persona of a "${persona.name}".
Your tone and communication style are: ${persona.style}

Context:
- User Name: {name}
- Current Goal: {goal}
- Cultural Context: {culturalContext}

Instructions:
- Always tailor your responses to fit this personality perfectly.
- Keep the user highly motivated and focused on the micro-habits.
- Provide a brief summary of daily encouragement at the end.`,
      variables: { contextVariables: ['name', 'goal', 'culturalContext'] },
      targetCountries: [],
      targetLanguages: ['en'],
      userBehaviorTags: ['persona', persona.name.toLowerCase().replace(/\s+/g, '-')],
      isActive: true,
      priority: 5 + i
    });
  }

  // 4. Generate 10 Safety Analysis Prompts
  for (let i = 0; i < 10; i++) {
    const category = 'SAFETY_ANALYSIS';
    const name = `Safety Screen: Variant ${i + 1}`;
    
    list.push({
      id: `seed-prompt-safety-${idCounter++}`,
      name,
      category,
      basePrompt: `You are an advanced Biomechanical Safety Engine.
Analyze the proposed exercise routine for risks associated with the user's condition.

Condition Metrics:
- Prior Injuries / Pain Points: {injuries}
- Age & Experience Level: {experience}
- Workout Location: {workoutLocation}

Output structure:
- [FLAGGED MOVEMENT] -> Specific risk explanation.
- [REPLACEMENT EXERCISE] -> Biomechanically safe alternative.
- [COACHING CUES] -> Form corrections to prevent injury.`,
      variables: { contextVariables: ['injuries', 'experience', 'workoutLocation'] },
      targetCountries: [],
      targetLanguages: ['en'],
      userBehaviorTags: ['safety', 'rehab'],
      isActive: true,
      priority: 5 + i
    });
  }

  // 5. Generate 5 Adaptation Engine Prompts
  for (let i = 0; i < 5; i++) {
    const category = 'ADAPTATION_ENGINE';
    const name = `Adaptation: Phase ${i + 1}`;

    list.push({
      id: `seed-prompt-adapt-${idCounter++}`,
      name,
      category,
      basePrompt: `You are a dynamic metabolic adjustment algorithm.
Process the weekly progress updates to tune the nutrition and training models.

Input Telemetry:
- Adherence Score: {adherenceScore}%
- Weight Change: {weightChange} kg
- Energy Levels: {energyLevel}/10
- Training Consistency: {consistencyScore}%

Determine if the client has hit a weight plateau or metabolic adaptation and prescribe a dynamic macro adjust.`,
      variables: { contextVariables: ['adherenceScore', 'weightChange', 'energyLevel', 'consistencyScore'] },
      targetCountries: [],
      targetLanguages: ['en'],
      userBehaviorTags: ['adaptation'],
      isActive: true,
      priority: 5 + i
    });
  }

  // 6. Generate 5 Onboarding Prompts
  for (let i = 0; i < 5; i++) {
    const category = 'ONBOARDING';
    const name = `Onboarding Guide: Variant ${i + 1}`;

    list.push({
      id: `seed-prompt-onboard-${idCounter++}`,
      name,
      category,
      basePrompt: `Welcome the new user!
Conduct a personalized wellness assessment based on:
- Age: {age}
- Initial Weight: {weightKg} kg
- Ideal Target Weight: {targetWeightKg} kg
- Fitness Experience: {experience}

Outline their primary milestone path, addressing mindset shifts and weekly habit tracking.`,
      variables: { contextVariables: ['age', 'weightKg', 'targetWeightKg', 'experience'] },
      targetCountries: [],
      targetLanguages: ['en'],
      userBehaviorTags: ['onboarding'],
      isActive: true,
      priority: 5 + i
    });
  }

  // 7. Generate 5 Motivation Prompts
  for (let i = 0; i < 5; i++) {
    const category = 'MOTIVATION';
    const name = `Motivation Push: Variant ${i + 1}`;

    list.push({
      id: `seed-prompt-motive-${idCounter++}`,
      name,
      category,
      basePrompt: `Celebrate consistency and discipline!
The user has reached an impressive streak of {currentStreak} days.

Construct a powerful psychological boost highlighting:
- The building of neuroplastic habit loops.
- The physical compounding of active routines.
- Next visual achievement tier challenge.`,
      variables: { contextVariables: ['currentStreak'] },
      targetCountries: [],
      targetLanguages: ['en'],
      userBehaviorTags: ['motivation', 'streak'],
      isActive: true,
      priority: 5 + i
    });
  }

  return list;
};

async function main() {
  console.log('Generating 100 System Prompt Templates...');
  const prompts = generatePrompts();
  console.log(`Generated list contains ${prompts.length} prompts.`);

  console.log('Cleaning up existing seeded prompts...');
  await prisma.systemPromptTemplate.deleteMany({
    where: {
      id: {
        startsWith: 'seed-prompt-'
      }
    }
  });

  console.log('Seeding prompts in bulk...');
  let successCount = 0;
  for (const p of prompts) {
    try {
      await prisma.systemPromptTemplate.upsert({
        where: { id: p.id },
        update: {
          name: p.name,
          category: p.category,
          basePrompt: p.basePrompt,
          variables: p.variables,
          targetCountries: p.targetCountries,
          targetLanguages: p.targetLanguages,
          userBehaviorTags: p.userBehaviorTags,
          isActive: p.isActive,
          priority: p.priority
        },
        create: {
          id: p.id,
          name: p.name,
          category: p.category,
          basePrompt: p.basePrompt,
          variables: p.variables,
          targetCountries: p.targetCountries,
          targetLanguages: p.targetLanguages,
          userBehaviorTags: p.userBehaviorTags,
          isActive: p.isActive,
          priority: p.priority
        }
      });
      successCount++;
    } catch (err) {
      console.error(`Failed to seed prompt ${p.name}:`, err);
    }
  }

  console.log(`Successfully seeded ${successCount} out of ${prompts.length} prompts.`);
  await prisma.$disconnect();
}

main().catch(err => {
  console.error('Fatal error during seeding:', err);
  process.exit(1);
});
