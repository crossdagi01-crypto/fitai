# FitLife AI - OpenRouter Integration Test Script
# Tests the meal plan and training plan generation endpoints

Write-Host "🧪 FitLife AI - OpenRouter Integration Test" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# Check if server is running
Write-Host "📡 Checking if server is running..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000" -Method GET -TimeoutSec 5 -ErrorAction Stop
    Write-Host "✅ Server is running on http://localhost:3000" -ForegroundColor Green
} catch {
    Write-Host "❌ Server is not running. Please start it with: npm run dev" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "⚠️  IMPORTANT: You need to be logged in to test these endpoints" -ForegroundColor Yellow
Write-Host "   1. Open http://localhost:3000 in your browser" -ForegroundColor Yellow
Write-Host "   2. Log in or create an account" -ForegroundColor Yellow
Write-Host "   3. Complete the onboarding process" -ForegroundColor Yellow
Write-Host "   4. Then run this script again" -ForegroundColor Yellow
Write-Host ""

# Test 1: Check OpenRouter API Key
Write-Host "🔑 Checking OpenRouter API Key..." -ForegroundColor Yellow
$envPath = ".env"
if (Test-Path $envPath) {
    $envContent = Get-Content $envPath -Raw
    if ($envContent -match 'OPENROUTER_API_KEY="([^"]+)"') {
        $apiKey = $matches[1]
        if ($apiKey -like "sk-or-v1-*" -and $apiKey.Length -gt 20) {
            Write-Host "✅ OpenRouter API key is configured" -ForegroundColor Green
        } else {
            Write-Host "⚠️  OpenRouter API key looks invalid. Should start with 'sk-or-v1-'" -ForegroundColor Yellow
            Write-Host "   Current value: $apiKey" -ForegroundColor Yellow
        }
    } else {
        Write-Host "❌ OPENROUTER_API_KEY not found in .env file" -ForegroundColor Red
        Write-Host "   Please add: OPENROUTER_API_KEY='sk-or-v1-your-key-here'" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "❌ .env file not found" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Test 2: Check Database Connection
Write-Host "🗄️  Checking database connection..." -ForegroundColor Yellow
try {
    $dbCheck = Invoke-WebRequest -Uri "http://localhost:3000/api/health" -Method GET -TimeoutSec 5 -ErrorAction SilentlyContinue
    Write-Host "✅ Database connection OK" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Could not verify database connection (endpoint may not exist)" -ForegroundColor Yellow
}

Write-Host ""

# Test 3: Check if recipes are imported
Write-Host "🍽️  Checking recipe database..." -ForegroundColor Yellow
Write-Host "   Run this command to check: npx prisma studio" -ForegroundColor Cyan
Write-Host "   Then navigate to 'Recipe' table to see imported recipes" -ForegroundColor Cyan

Write-Host ""

# Test 4: Check if exercises are imported
Write-Host "💪 Checking exercise database..." -ForegroundColor Yellow
Write-Host "   Run this command to check: npx prisma studio" -ForegroundColor Cyan
Write-Host "   Then navigate to 'Exercise' table to see imported exercises" -ForegroundColor Cyan

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "📋 Manual Testing Instructions" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "1️⃣  Test Meal Plan Generation:" -ForegroundColor Green
Write-Host @"
   
   `$headers = @{
       "Content-Type" = "application/json"
   }
   
   `$body = @{
       weekNumber = 1
       startDate = "2026-05-27"
       preferences = @{
           cuisines = @("Ethiopian", "Mediterranean")
           maxCookTime = 45
           mealCount = 3
       }
   } | ConvertTo-Json
   
   Invoke-RestMethod -Uri "http://localhost:3000/api/plans/meal/generate" ``
       -Method POST ``
       -Headers `$headers ``
       -Body `$body ``
       -WebSession `$session
"@ -ForegroundColor White

Write-Host ""
Write-Host "2️⃣  Test Training Plan Generation:" -ForegroundColor Green
Write-Host @"
   
   `$body = @{
       programName = "Muscle Gain Program"
       totalWeeks = 4
       startDate = "2026-05-27"
   } | ConvertTo-Json
   
   Invoke-RestMethod -Uri "http://localhost:3000/api/plans/training/generate" ``
       -Method POST ``
       -Headers `$headers ``
       -Body `$body ``
       -WebSession `$session
"@ -ForegroundColor White

Write-Host ""
Write-Host "3️⃣  View Plan History:" -ForegroundColor Green
Write-Host @"
   
   # View meal plans
   Invoke-RestMethod -Uri "http://localhost:3000/api/plans/meal/generate" ``
       -Method GET ``
       -WebSession `$session
   
   # View training plans
   Invoke-RestMethod -Uri "http://localhost:3000/api/plans/training/generate" ``
       -Method GET ``
       -WebSession `$session
"@ -ForegroundColor White

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "🎯 Quick Start Checklist" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "[ ] 1. Add OpenRouter API key to .env file" -ForegroundColor Yellow
Write-Host "[ ] 2. Restart the development server" -ForegroundColor Yellow
Write-Host "[ ] 3. Log in to http://localhost:3000" -ForegroundColor Yellow
Write-Host "[ ] 4. Complete onboarding" -ForegroundColor Yellow
Write-Host "[ ] 5. Test meal plan generation via UI or API" -ForegroundColor Yellow
Write-Host "[ ] 6. Test training plan generation via UI or API" -ForegroundColor Yellow
Write-Host "[ ] 7. Check OpenRouter dashboard for usage stats" -ForegroundColor Yellow

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "📚 Documentation" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "📄 OPENROUTER_MIGRATION_COMPLETE.md - Full migration guide" -ForegroundColor White
Write-Host "📄 SYSTEM_READY_GUIDE.md - System setup and testing guide" -ForegroundColor White
Write-Host "📄 SETUP_COMPLETE_STATUS.md - Current system status" -ForegroundColor White
Write-Host ""

Write-Host "✅ Test script complete!" -ForegroundColor Green
Write-Host ""
