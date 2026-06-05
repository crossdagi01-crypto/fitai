#!/bin/bash
# Exit on error
set -e

echo "=== Starting deployment steps ==="
export DEPLOYPATH="/home/gnexusqa/fitness.gnexuset.com"
cd "$DEPLOYPATH"

# 1. Try to locate and activate cPanel nodevenv
if [ -d "/home/gnexusqa/nodevenv/fitness.gnexuset.com" ]; then
  echo "Found nodevenv directory. Looking for activate script..."
  ACTIVATE_PATH=$(find /home/gnexusqa/nodevenv/fitness.gnexuset.com -name activate | sort -V | tail -n 1)
  if [ -n "$ACTIVATE_PATH" ]; then
    echo "Activating virtualenv: $ACTIVATE_PATH"
    source "$ACTIVATE_PATH"
  else
    echo "No activate script found in nodevenv."
  fi
# 2. Try to locate and source NVM
elif [ -d "${HOME}/.nvm" ]; then
  echo "Found NVM directory. Sourcing NVM..."
  export NVM_DIR="${HOME}/.nvm"
  source "${NVM_DIR}/nvm.sh"
  nvm use --lts || nvm use node
else
  echo "Neither nodevenv nor NVM directory found. Using system Node."
fi

# 3. Print environment information
echo "Node version: $(node -v 2>&1 || echo 'not found')"
echo "NPM version: $(npm -v 2>&1 || echo 'not found')"

# 4. Install dependencies and build
if [ -d "node_modules" ] && [ ! -L "node_modules" ]; then
  echo "Found physical node_modules directory. Removing it to allow CloudLinux Selector to use its symlink..."
  rm -rf node_modules
fi

# Set memory limit to prevent processes from getting killed on shared hosting
export NODE_OPTIONS="--max-old-space-size=1536"
export NEXT_PUBLIC_SENTRY_DISABLED="true"

echo "Running npm install..."
npm install --production=false --legacy-peer-deps --no-audit --no-fund --prefer-offline --maxsockets 1

echo "Running npm run build..."
npm run build

echo "Restarting application..."
mkdir -p tmp
touch tmp/restart.txt

echo "=== Deployment steps completed successfully ==="
