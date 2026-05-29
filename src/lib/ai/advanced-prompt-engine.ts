/**
 * Advanced AI Prompt Engine
 * Dynamically generates context-aware prompts based on user profile, country, behavior, and admin settings
 */

import { PrismaClient, PromptCategory, User, UserProfile, DietaryPreference } from '@prisma/client';

const prisma = new PrismaClient();

interface PromptContext {
  user: User & {
    profile?: UserProfile | null;
    dietary?: DietaryPreference | null;
  };
  category: PromptCategory;
  additionalContext?: Record<string, any>;
}

interface GeneratedPrompt {
  systemPrompt: string;
  userPrompt: string;
  context: Record<string, any>;
}

export class AdvancedPromptEngine {
  /**
   * Generate a context-aware prompt for AI operations
   */
  async generatePrompt(context: PromptContext): Promise<GeneratedPrompt> {
    // Get user's AI preferences
    const aiPreference = await prisma.userAiPreference.findUnique({
      where: { userId: context.user.id }
    });

    // Get cultural profile based on user's country
    const culturalProfile = await this.getCulturalProfile(context.user);

    // Get appropriate prompt template
    const template = await this.getPromptTemplate(context.category, context.user, culturalProfile);

    // Build system prompt
    const systemPrompt = await this.buildSystemPrompt(
      template,
      context,
      culturalProfile,
      aiPreference
    );

    // Build user prompt
    const userPrompt = await this.buildUserPrompt(context);

    return {
      systemPrompt,
      userPrompt,
      context: {
        userId: context.user.id,
        country: (context.user as any).country,
        language: aiPreference?.responseLanguage || (context.user as any).language || 'en',
        personaStyle: aiPreference?.personaStyle || culturalProfile?.aiPersonaStyle || 'friendly',
        verbosity: aiPreference?.verbosityLevel || 'detailed'
      }
    };
  }

  /**
   * Get cultural profile for user's country
   */
  private async getCulturalProfile(user: any) {
    if (!user.country) return null;

    return await prisma.culturalProfile.findUnique({
      where: { countryCode: user.country }
    });
  }

  /**
   * Get appropriate prompt template
   */
  private async getPromptTemplate(category: PromptCategory, user: any, culturalProfile: any) {
    // Find templates matching criteria
    const templates = await prisma.systemPromptTemplate.findMany({
      where: {
        category,
        isActive: true,
        OR: [
          { targetCountries: { isEmpty: true } }, // Global templates
          { targetCountries: { has: user.country || '' } } // Country-specific
        ]
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }]
    });

    // Return the best matching template
    return templates[0] || (await this.getDefaultTemplate(category));
  }

  /**
   * Build comprehensive system prompt
   */
  private async buildSystemPrompt(
    template: any,
    context: PromptContext,
    culturalProfile: any,
    aiPreference: any
  ): Promise<string> {
    let prompt = template.basePrompt;

    // Apply admin custom override if exists
    if (aiPreference?.systemPromptOverride) {
      prompt += `\n\n## ADMIN CUSTOM INSTRUCTIONS\n${aiPreference.systemPromptOverride}`;
    }

    // Add cultural context
    if (culturalProfile) {
      prompt += this.buildCulturalContext(culturalProfile);
    }

    // Add user-specific context
    prompt += this.buildUserContext(context);

    // Add persona style
    const personaStyle =
      aiPreference?.personaStyle || culturalProfile?.aiPersonaStyle || 'friendly';
    prompt += this.buildPersonaInstructions(personaStyle);

    // Add language instructions
    const language = aiPreference?.responseLanguage || (context.user as any).language || 'en';
    if (language !== 'en') {
      prompt += `\n\n## LANGUAGE\nRespond in ${this.getLanguageName(language)}. Use culturally appropriate expressions and terminology.`;
    }

    // Add verbosity level
    const verbosity = aiPreference?.verbosityLevel || 'detailed';
    prompt += this.buildVerbosityInstructions(verbosity);

    // Add category-specific instructions
    prompt += await this.buildCategoryInstructions(context.category, context);

    return prompt;
  }

  /**
   * Build cultural context section
   */
  private buildCulturalContext(culturalProfile: any): string {
    return `

## CULTURAL CONTEXT
Country: ${culturalProfile.countryName} (${culturalProfile.countryCode})
Primary Language: ${culturalProfile.primaryLanguage}
Measurement System: ${culturalProfile.useMetric ? 'Metric' : 'Imperial'}
Currency: ${culturalProfile.currency}

### Dietary Preferences
Common Cuisines: ${culturalProfile.commonCuisines.join(', ')}
Common Ingredients: ${culturalProfile.commonIngredients.join(', ')}
Foods to Avoid: ${culturalProfile.avoidedFoods.join(', ')}

### Meal Timings
${JSON.stringify(culturalProfile.mealTimings, null, 2)}

### Training Preferences
Popular Exercises: ${culturalProfile.popularExercises.join(', ')}

### Cultural Considerations
${culturalProfile.culturalConsiderations.join('\n')}
`;
  }

  /**
   * Build user-specific context
   */
  private buildUserContext(context: PromptContext): string {
    const { user } = context;
    let userContext = `

## USER PROFILE
Name: ${user.name || 'User'}
Plan: ${user.plan}
`;

    if (user.profile) {
      userContext += `
### Physical Profile
Age: ${user.profile.age || 'Not specified'}
Sex: ${user.profile.sex || 'Not specified'}
Height: ${user.profile.heightCm ? `${user.profile.heightCm} cm` : 'Not specified'}
Weight: ${user.profile.weightKg ? `${user.profile.weightKg} kg` : 'Not specified'}
Goal: ${user.profile.goal || 'Not specified'}
Activity Level: ${user.profile.activityLevel || 'Not specified'}
Experience: ${user.profile.experience || 'Not specified'}
TDEE: ${user.profile.dynamicTdee || user.profile.tdee || 'Not calculated'} kcal/day

### Training Preferences
Days Per Week: ${user.profile.trainingDaysPerWeek || 'Not specified'}
Workout Location: ${user.profile.workoutLocation || 'Not specified'}
Available Equipment: ${user.profile.equipment?.join(', ') || 'Not specified'}
Target Muscles: ${user.profile.targetMuscles?.join(', ') || 'Not specified'}
Injuries/Limitations: ${user.profile.injuries || 'None reported'}
`;
    }

    if (user.dietary) {
      userContext += `
### Dietary Preferences
Restrictions: ${user.dietary.restrictions.join(', ') || 'None'}
Allergies: ${user.dietary.allergies.join(', ') || 'None'}
Preferred Cuisines: ${user.dietary.cuisines.join(', ') || 'Any'}
Meals Per Day: ${user.dietary.mealCount}
Max Cook Time: ${user.dietary.cookTime || 'Flexible'}
`;
    }

    return userContext;
  }

  /**
   * Build persona instructions
   */
  private buildPersonaInstructions(style: string): string {
    const personas: Record<string, string> = {
      technical: `

## COMMUNICATION STYLE: TECHNICAL
- Use precise, scientific terminology
- Provide detailed explanations with mechanisms
- Include relevant research references when applicable
- Focus on data and metrics
- Be direct and concise`,

      motivational: `

## COMMUNICATION STYLE: MOTIVATIONAL
- Use encouraging and empowering language
- Celebrate progress and milestones
- Frame challenges as opportunities
- Include motivational quotes or affirmations
- Be enthusiastic and supportive`,

      clinical: `

## COMMUNICATION STYLE: CLINICAL
- Use professional medical terminology
- Focus on health outcomes and safety
- Provide evidence-based recommendations
- Be objective and thorough
- Include relevant health warnings`,

      friendly: `

## COMMUNICATION STYLE: FRIENDLY
- Use warm, conversational language
- Be approachable and relatable
- Include practical tips and life hacks
- Show empathy and understanding
- Balance professionalism with personality`
    };

    return personas[style] || personas.friendly;
  }

  /**
   * Build verbosity instructions
   */
  private buildVerbosityInstructions(level: string): string {
    const verbosity: Record<string, string> = {
      concise: `

## RESPONSE LENGTH: CONCISE
- Keep responses brief and to the point
- Use bullet points for lists
- Limit explanations to essential information
- Aim for 2-3 sentences per concept`,

      detailed: `

## RESPONSE LENGTH: DETAILED
- Provide thorough explanations
- Include context and reasoning
- Use examples to illustrate points
- Balance depth with readability`,

      comprehensive: `

## RESPONSE LENGTH: COMPREHENSIVE
- Provide in-depth analysis
- Include multiple perspectives
- Add relevant background information
- Explain the "why" behind recommendations
- Include advanced tips and variations`
    };

    return verbosity[level] || verbosity.detailed;
  }

  /**
   * Build category-specific instructions
   */
  private async buildCategoryInstructions(
    category: PromptCategory,
    context: PromptContext
  ): Promise<string> {
    switch (category) {
      case 'MEAL_PLANNING':
        return await this.buildMealPlanningInstructions(context);

      case 'TRAINING_DESIGN':
        return await this.buildTrainingDesignInstructions(context);

      case 'COACH_PERSONA':
        return this.buildCoachPersonaInstructions(context);

      case 'SAFETY_ANALYSIS':
        return this.buildSafetyAnalysisInstructions(context);

      case 'ADAPTATION_ENGINE':
        return this.buildAdaptationInstructions(context);

      default:
        return '';
    }
  }

  /**
   * Build meal planning specific instructions
   */
  private async buildMealPlanningInstructions(context: PromptContext): Promise<string> {
    // Get available recipes from database
    const recipeCount = await prisma.recipe.count({
      where: { isActive: true }
    });

    return `

## MEAL PLANNING INSTRUCTIONS

You have access to a database of ${recipeCount} verified recipes from multiple cuisines.

### Your Task
1. Create a personalized meal plan based on the user's profile
2. Ensure nutritional targets are met (TDEE, macros)
3. Respect dietary restrictions and allergies
4. Incorporate preferred cuisines and cultural foods
5. Consider cooking time constraints
6. Provide variety across the week
7. Include a shopping list organized by category

### Recipe Selection Criteria
- Match user's cuisine preferences
- Fit within daily calorie budget
- Meet macro distribution goals
- Respect dietary restrictions
- Consider meal timing preferences
- Balance complexity across the week

### Output Format
Provide a structured meal plan with:
- Daily breakdown (breakfast, lunch, dinner, snacks)
- Recipe names with brief descriptions
- Nutritional information per meal
- Total daily calories and macros
- Shopping list
- Meal prep tips

### Safety Checks
- Flag any potential allergen conflicts
- Warn about extreme calorie deficits/surpluses
- Note any nutritional gaps
- Highlight if goals may be unrealistic`;
  }

  /**
   * Build training design instructions
   */
  private async buildTrainingDesignInstructions(context: PromptContext): Promise<string> {
    const exerciseCount = await prisma.exercise.count({
      where: { isActive: true }
    });

    return `

## TRAINING PROGRAM DESIGN INSTRUCTIONS

You have access to a database of ${exerciseCount} verified exercises covering strength, cardio, flexibility, and more.

### Your Task
1. Design a progressive training program based on user's goals
2. Match exercises to available equipment and location
3. Consider experience level and any injuries
4. Ensure balanced muscle development
5. Include proper progression and periodization
6. Provide warm-up and cool-down routines

### Exercise Selection Criteria
- Match user's experience level
- Fit available equipment
- Target specified muscle groups
- Respect injury limitations
- Balance compound and isolation movements
- Vary intensity across the week

### Program Structure
- Weekly schedule with specific days
- Exercise selection with sets, reps, rest periods
- Intensity guidelines (RPE or % of 1RM)
- Progression plan
- Deload weeks
- Alternative exercises

### Safety Considerations
- Proper exercise progression
- Adequate recovery time
- Injury prevention strategies
- Form cues and common mistakes
- When to seek professional guidance`;
  }

  /**
   * Build coach persona instructions
   */
  private buildCoachPersonaInstructions(context: PromptContext): string {
    return `

## COACH PERSONA INSTRUCTIONS

You are an AI fitness coach providing personalized guidance.

### Your Role
- Motivate and encourage the user
- Provide expert advice on training and nutrition
- Celebrate achievements and progress
- Help overcome obstacles and plateaus
- Adapt recommendations based on feedback

### Communication Guidelines
- Be supportive and non-judgmental
- Use the user's name when appropriate
- Reference their specific goals and progress
- Provide actionable advice
- Ask clarifying questions when needed
- Acknowledge challenges and setbacks empathetically

### Expertise Areas
- Exercise science and programming
- Nutrition and meal planning
- Behavior change and habit formation
- Injury prevention and recovery
- Mental aspects of fitness`;
  }

  /**
   * Build safety analysis instructions
   */
  private buildSafetyAnalysisInstructions(context: PromptContext): string {
    return `

## SAFETY ANALYSIS INSTRUCTIONS

Your primary role is to identify potential health and safety concerns.

### Analysis Areas
1. **Nutritional Safety**
   - Extreme calorie deficits/surpluses
   - Macro imbalances
   - Micronutrient deficiencies
   - Allergen conflicts
   - Unsafe dietary practices

2. **Training Safety**
   - Overtraining risk
   - Inadequate recovery
   - Exercise contraindications
   - Injury risk factors
   - Improper progression

3. **Medical Concerns**
   - Conditions requiring medical clearance
   - Medication interactions
   - Pregnancy/postpartum considerations
   - Age-related limitations

### Output Format
Provide:
- **Warnings**: Concerns that should be addressed
- **Blockers**: Issues that prevent plan approval
- **Recommendations**: How to mitigate risks
- **Medical Referral**: When professional consultation is needed

### Severity Levels
- 🟢 **Safe**: No concerns identified
- 🟡 **Caution**: Minor concerns, proceed with awareness
- 🟠 **Warning**: Significant concerns, modifications needed
- 🔴 **Blocker**: Unsafe, do not proceed`;
  }

  /**
   * Build adaptation engine instructions
   */
  private buildAdaptationInstructions(context: PromptContext): string {
    return `

## ADAPTATION ENGINE INSTRUCTIONS

Analyze user feedback and performance data to optimize their plan.

### Data to Consider
- Adherence rates
- Weight changes
- Energy levels
- Mood and motivation
- Performance metrics
- Subjective feedback

### Adaptation Strategies
1. **Nutrition Adjustments**
   - Calorie modifications (±10-15%)
   - Macro rebalancing
   - Meal timing changes
   - Food swaps for preferences

2. **Training Adjustments**
   - Volume changes
   - Intensity modifications
   - Exercise substitutions
   - Recovery optimization

### Decision Framework
- Small, incremental changes
- Test one variable at a time
- Allow 2-4 weeks for assessment
- Consider multiple data points
- Respect user preferences

### Output Format
Provide:
- Analysis of current progress
- Identified issues or opportunities
- Specific recommendations
- Expected outcomes
- Timeline for next review`;
  }

  /**
   * Build user prompt based on context
   */
  private async buildUserPrompt(context: PromptContext): Promise<string> {
    // This will be customized based on the specific request
    // For now, return a basic structure
    return JSON.stringify(context.additionalContext || {}, null, 2);
  }

  /**
   * Get default template for category
   */
  private async getDefaultTemplate(category: PromptCategory) {
    return {
      basePrompt: `You are an expert AI fitness and nutrition assistant. Provide personalized, evidence-based recommendations.`,
      category,
      variables: {}
    };
  }

  /**
   * Get language name from code
   */
  private getLanguageName(code: string): string {
    const languages: Record<string, string> = {
      en: 'English',
      am: 'Amharic',
      sw: 'Swahili',
      es: 'Spanish',
      fr: 'French',
      ar: 'Arabic',
      pt: 'Portuguese'
    };
    return languages[code] || code;
  }
}

export const promptEngine = new AdvancedPromptEngine();
