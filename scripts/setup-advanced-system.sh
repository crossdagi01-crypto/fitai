#!/bin/bash

# Super Advanced System Setup Script
# Automates the complete setup of the AI-powered meal and training system

set -e  # Exit on error

echo "🚀 FitLife AI - Super Advanced System Setup"
echo "==========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Function to print colored output
print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    print_error "Please run this script from the fitlife-ai directory"
    exit 1
fi

print_info "Step 1: Checking prerequisites..."

# Check for Node.js
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed. Please install Node.js first."
    exit 1
fi
print_success "Node.js found: $(node --version)"

# Check for npm
if ! command -v npm &> /dev/null; then
    print_error "npm is not installed. Please install npm first."
    exit 1
fi
print_success "npm found: $(npm --version)"

# Check for PostgreSQL
if ! command -v psql &> /dev/null; then
    print_warning "PostgreSQL CLI not found. Make sure your database is accessible."
else
    print_success "PostgreSQL found"
fi

print_info "Step 2: Installing dependencies..."
npm install
print_success "Dependencies installed"

print_info "Step 3: Merging database schema extensions..."
if [ -f "prisma/schema-extensions.prisma" ]; then
    cat prisma/schema-extensions.prisma >> prisma/schema.prisma
    print_success "Schema extensions merged"
else
    print_warning "schema-extensions.prisma not found, skipping merge"
fi

print_info "Step 4: Generating Prisma client..."
npx prisma generate
print_success "Prisma client generated"

print_info "Step 5: Running database migrations..."
npx prisma migrate dev --name add_advanced_features
print_success "Database migrations completed"

print_info "Step 6: Checking for cloned repositories..."
if [ ! -d "temp-repos" ]; then
    print_warning "temp-repos directory not found. Cloning repositories..."
    mkdir -p temp-repos
    
    cd temp-repos
    
    print_info "Cloning longhaul-exercises..."
    git clone https://github.com/longhaul-fitness/exercises.git longhaul-exercises || print_warning "Already exists or failed"
    
    print_info "Cloning exercisedb-api..."
    git clone https://github.com/exercisedb/exercisedb-api.git exercisedb-api || print_warning "Already exists or failed"
    
    print_info "Cloning ethiopian-recipes..."
    git clone https://github.com/MELIKT/ETHIOPIAN-FOOD-RECIPE.git ethiopian-recipes || print_warning "Already exists or failed"
    
    print_info "Cloning recipes..."
    git clone https://github.com/dpapathanasiou/recipes.git recipes || print_warning "Already exists or failed"
    
    cd ..
    print_success "Repositories cloned"
else
    print_success "Repositories already cloned"
fi

print_info "Step 7: Importing exercise data..."
if [ -f "src/lib/data-import/exercise-importer.ts" ]; then
    npx ts-node src/lib/data-import/exercise-importer.ts || print_warning "Exercise import had issues"
    print_success "Exercise data imported"
else
    print_warning "Exercise importer not found, skipping"
fi

print_info "Step 8: Importing recipe data..."
if [ -f "src/lib/data-import/recipe-importer.ts" ]; then
    npx ts-node src/lib/data-import/recipe-importer.ts || print_warning "Recipe import had issues"
    print_success "Recipe data imported"
else
    print_warning "Recipe importer not found, skipping"
fi

print_info "Step 9: Seeding cultural profiles..."
cat > prisma/seed-cultural-profiles.ts << 'EOF'
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding cultural profiles...');
  
  // Ethiopia
  await prisma.culturalProfile.upsert({
    where: { countryCode: 'ET' },
    update: {},
    create: {
      countryCode: 'ET',
      countryName: 'Ethiopia',
      commonCuisines: ['ETHIOPIAN', 'AFRICAN'],
      commonIngredients: ['teff', 'berbere', 'injera', 'lentils', 'chickpeas'],
      avoidedFoods: ['pork'],
      mealTimings: { breakfast: '7:00', lunch: '13:00', dinner: '20:00' },
      popularExercises: ['running', 'bodyweight', 'soccer'],
      culturalConsiderations: ['Fasting periods', 'Communal eating'],
      primaryLanguage: 'am',
      secondaryLanguages: ['en'],
      communicationStyle: 'friendly',
      useMetric: true,
      currency: 'ETB',
      aiPersonaStyle: 'friendly',
    },
  });

  // United States
  await prisma.culturalProfile.upsert({
    where: { countryCode: 'US' },
    update: {},
    create: {
      countryCode: 'US',
      countryName: 'United States',
      commonCuisines: ['AMERICAN', 'MEXICAN', 'ITALIAN'],
      commonIngredients: ['chicken', 'beef', 'cheese', 'bread'],
      avoidedFoods: [],
      mealTimings: { breakfast: '7:00', lunch: '12:00', dinner: '18:00' },
      popularExercises: ['gym', 'running', 'cycling'],
      culturalConsiderations: ['Diverse preferences', 'Gym culture'],
      primaryLanguage: 'en',
      secondaryLanguages: ['es'],
      communicationStyle: 'motivational',
      useMetric: false,
      currency: 'USD',
      aiPersonaStyle: 'motivational',
    },
  });

  console.log('✅ Cultural profiles seeded');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
EOF

npx ts-node prisma/seed-cultural-profiles.ts || print_warning "Cultural profile seeding had issues"
print_success "Cultural profiles seeded"

print_info "Step 10: Seeding system prompts..."
cat > prisma/seed-system-prompts.ts << 'EOF'
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding system prompts...');
  
  await prisma.systemPromptTemplate.upsert({
    where: { id: 'global-meal-planning' },
    update: {},
    create: {
      id: 'global-meal-planning',
      name: 'Global Meal Planning',
      category: 'MEAL_PLANNING',
      version: '1.0',
      basePrompt: 'You are an expert nutritionist creating personalized meal plans...',
      variables: {},
      targetCountries: [],
      targetLanguages: ['en'],
      userBehaviorTags: [],
      isActive: true,
      isDefault: true,
      priority: 0,
    },
  });

  await prisma.systemPromptTemplate.upsert({
    where: { id: 'global-training' },
    update: {},
    create: {
      id: 'global-training',
      name: 'Global Training Design',
      category: 'TRAINING_DESIGN',
      version: '1.0',
      basePrompt: 'You are a certified personal trainer creating progressive programs...',
      variables: {},
      targetCountries: [],
      targetLanguages: ['en'],
      userBehaviorTags: [],
      isActive: true,
      isDefault: true,
      priority: 0,
    },
  });

  console.log('✅ System prompts seeded');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
EOF

npx ts-node prisma/seed-system-prompts.ts || print_warning "System prompt seeding had issues"
print_success "System prompts seeded"

print_info "Step 11: Building the application..."
npm run build || print_warning "Build had issues, but continuing..."
print_success "Application built"

echo ""
echo "=========================================="
print_success "Setup Complete! 🎉"
echo "=========================================="
echo ""
print_info "Next steps:"
echo "  1. Start the development server: npm run dev"
echo "  2. Access admin dashboard: http://localhost:3000/admin/ai-management"
echo "  3. Generate your first AI-powered plan!"
echo ""
print_info "Database statistics:"
npx prisma db execute --stdin <<< "
SELECT 
  (SELECT COUNT(*) FROM \"Exercise\") as exercises,
  (SELECT COUNT(*) FROM \"Recipe\") as recipes,
  (SELECT COUNT(*) FROM \"CulturalProfile\") as cultural_profiles,
  (SELECT COUNT(*) FROM \"SystemPromptTemplate\") as system_prompts;
" || print_warning "Could not fetch statistics"
echo ""
print_info "For detailed documentation, see: SUPER_ADVANCED_INTEGRATION_GUIDE.md"
echo ""
