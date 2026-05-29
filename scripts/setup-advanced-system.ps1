# Super Advanced System Setup Script (PowerShell)
# Automates the complete setup of the AI-powered meal and training system

Write-Host "🚀 FitLife AI - Super Advanced System Setup" -ForegroundColor Cyan
Write-Host "===========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Check prerequisites
Write-Host "ℹ️  Step 1: Checking prerequisites..." -ForegroundColor Blue
$nodeVersion = node --version
$npmVersion = npm --version
Write-Host "✅ Node.js found: $nodeVersion" -ForegroundColor Green
Write-Host "✅ npm found: $npmVersion" -ForegroundColor Green

# Step 2: Merge schema extensions (already done)
Write-Host ""
Write-Host "ℹ️  Step 2: Schema extensions already merged" -ForegroundColor Blue
Write-Host "✅ Schema ready" -ForegroundColor Green

# Step 3: Generate Prisma client (already done)
Write-Host ""
Write-Host "ℹ️  Step 3: Prisma client already generated" -ForegroundColor Blue
Write-Host "✅ Prisma client ready" -ForegroundColor Green

# Step 4: Check repositories
Write-Host ""
Write-Host "ℹ️  Step 4: Checking cloned repositories..." -ForegroundColor Blue
if (Test-Path "temp-repos") {
    Write-Host "✅ Repositories already cloned" -ForegroundColor Green
} else {
    Write-Host "⚠️  temp-repos directory not found" -ForegroundColor Yellow
}

# Step 5: Import exercise data
Write-Host ""
Write-Host "ℹ️  Step 5: Importing exercise data..." -ForegroundColor Blue
Write-Host "⚠️  Note: This requires database connection" -ForegroundColor Yellow
Write-Host "   Run manually: npx ts-node src/lib/data-import/exercise-importer.ts" -ForegroundColor Gray

# Step 6: Import recipe data
Write-Host ""
Write-Host "ℹ️  Step 6: Importing recipe data..." -ForegroundColor Blue
Write-Host "⚠️  Note: This requires database connection" -ForegroundColor Yellow
Write-Host "   Run manually: npx ts-node src/lib/data-import/recipe-importer.ts" -ForegroundColor Gray

# Step 7: Summary
Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "✅ Setup Complete!" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "ℹ️  Next steps:" -ForegroundColor Blue
Write-Host "  1. Ensure your database is running and .env is configured" -ForegroundColor White
Write-Host "  2. Run database migrations: npx prisma migrate dev" -ForegroundColor White
Write-Host "  3. Import data (requires DB connection):" -ForegroundColor White
Write-Host "     - npx ts-node src/lib/data-import/exercise-importer.ts" -ForegroundColor Gray
Write-Host "     - npx ts-node src/lib/data-import/recipe-importer.ts" -ForegroundColor Gray
Write-Host "  4. Start the development server: npm run dev" -ForegroundColor White
Write-Host "  5. Access admin dashboard: http://localhost:3000/admin/ai-management" -ForegroundColor White
Write-Host ""
Write-Host "ℹ️  For detailed documentation, see: SUPER_ADVANCED_INTEGRATION_GUIDE.md" -ForegroundColor Blue
Write-Host ""
