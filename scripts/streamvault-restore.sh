#!/bin/bash
#============================================================
# StreamVault Restore Script
# Restores to latest stable checkpoint
# Must confirm with: back streamvault return
#============================================================

PROJECT_ROOT="/home/xmodius/.gemini/antigravity/scratch/streaming-platform"
BACKUP_DIR="/home/xmodius/Backups/streamvault"
CONFIRMATION="$1"

echo "=========================================="
echo " StreamVault Restore"
echo "=========================================="

# --- Safety check ---
if [ "$CONFIRMATION" != "back streamvault return" ]; then
  echo ""
  echo " ERROR: Restore requires exact confirmation phrase."
  echo " You must run: ./scripts/back streamvault return"
  echo ""
  exit 1
fi

cd "$PROJECT_ROOT"

# --- Emergency backup of current state ---
echo "[1/6] Creating emergency backup of current state..."
EMERGENCY_TS=$(date +%Y-%m-%d-%H-%M-%S)
EMERGENCY_FILE="$BACKUP_DIR/emergency-pre-restore-$EMERGENCY_TS.tar.gz"

tar \
  --exclude='node_modules' \
  --exclude='**/node_modules' \
  --exclude='.next' \
  --exclude='**/.next' \
  --exclude='dist' \
  --exclude='build' \
  --exclude='.venv' \
  --exclude='**/__pycache__' \
  --exclude='logs' \
  --exclude='.git' \
  --exclude='**/.env*' \
  --exclude='**/*.sqlite*' \
  --exclude='dev_streaming.sqlite' \
  --exclude='**/data/' \
  --exclude='*.tar.gz' \
  --exclude='.cache' \
  --exclude='**/*.pyc' \
  --exclude='**/*.pyo' \
  -czf "$EMERGENCY_FILE" . 2>/dev/null

echo "      Emergency backup: $EMERGENCY_FILE"

# --- Fetch latest from GitHub if remote exists ---
echo "[2/6] Fetching latest from GitHub..."
if git remote -v | grep -q origin; then
  git fetch origin --tags 2>/dev/null && echo "      Fetched tags" || echo "      Fetch failed (no internet?)"
  git fetch origin backup/streamvault-latest 2>/dev/null && echo "      Fetched backup branch" || echo "      No backup branch on remote"
else
  echo "      No remote origin - using local git only"
fi

# --- Find latest stable tag ---
echo "[3/6] Finding latest stable tag..."
LATEST_TAG=$(git tag | grep "^streamvault-stable-" | sort -V | tail -1)
if [ -z "$LATEST_TAG" ]; then
  echo "      No stable tag found locally"
  LATEST_TAG=$(git tag | grep "^streamvault-backup-" | sort -V | tail -1)
fi

if [ -z "$LATEST_TAG" ]; then
  echo "      ERROR: No StreamVault backup tag found!"
  echo "      Restore from local tar.gz manually:"
  echo "      tar -xzf $EMERGENCY_FILE"
  exit 1
fi

echo "      Using tag: $LATEST_TAG"

# --- Restore to tag ---
echo "[4/6] Restoring to $LATEST_TAG..."
git reset --hard "$LATEST_TAG"

# --- Sync backup branch ---
echo "[5/6] Syncing backup branch..."
git branch -f backup/streamvault-latest "$LATEST_TAG" 2>/dev/null || true

# --- Push to GitHub if remote exists ---
echo "[6/6] Pushing restored state..."
if git remote -v | grep -q origin; then
  git push origin master --force-with-lease 2>/dev/null && echo "      Pushed master" || echo "      Push failed"
  git push origin backup/streamvault-latest --force-with-lease 2>/dev/null && echo "      Pushed backup branch" || echo "      Push failed"
  git push origin --tags 2>/dev/null && echo "      Pushed tags" || echo "      Push failed"
else
  echo "      No remote origin - push skipped"
fi

echo ""
echo "=========================================="
echo " RESTORE COMPLETE"
echo "=========================================="
echo ""
echo " Restored to tag: $LATEST_TAG"
echo " Commit:          $(git log --oneline -1)"
echo " Branch:          $(git branch --show-current)"
echo ""
echo " To run the site:"
echo "  cd $PROJECT_ROOT"
echo "  # Backend (port 4000):  cd backend && npm run dev"
echo "  # Frontend (port 3000): cd frontend && npm run dev"
echo "  # Rec service (8001):   cd recommendation-service && python app.py"
echo ""
echo " Emergency backup saved at:"
echo "  $EMERGENCY_FILE"
echo ""
