#!/bin/bash
#============================================================
# StreamVault Backup Script
# Creates local tar.gz + Git checkpoint
#============================================================

set -e

PROJECT_ROOT="/home/xmodius/.gemini/antigravity/scratch/streaming-platform"
BACKUP_DIR="/home/xmodius/Backups/streamvault"
TIMESTAMP=$(date +%Y-%m-%d-%H-%M-%S)
TAG="streamvault-stable-$TIMESTAMP"
COMMIT_MSG="checkpoint: stable StreamVault backup $(date +%Y-%m-%d\ %H:%M)"

echo "=========================================="
echo " StreamVault Backup"
echo "=========================================="

cd "$PROJECT_ROOT"

# --- Create local backup ---
echo "[1/5] Creating local backup..."
mkdir -p "$BACKUP_DIR"

BACKUP_FILE="$BACKUP_DIR/streamvault-backup-$TIMESTAMP.tar.gz"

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
  -czf "$BACKUP_FILE" . 2>/dev/null

echo "      Saved: $BACKUP_FILE"
echo "      Size: $(du -lh "$BACKUP_FILE" | cut -f1)"

# --- Git add & commit ---
echo "[2/5] Creating Git checkpoint..."
git add -A
if git diff --cached --quiet; then
  echo "      No changes to commit."
else
  git commit -m "$COMMIT_MSG"
  echo "      Committed: $(git log --oneline -1)"
fi

# --- Create tag ---
echo "[3/5] Tagging..."
git tag "$TAG"
echo "      Tag: $TAG"

# --- Update backup branch ---
echo "[4/5] Updating backup branch..."
git branch -f backup/streamvault-latest HEAD >/dev/null 2>&1
git checkout backup/streamvault-latest >/dev/null 2>&1
git merge --ff master -m "merge: update backup branch" >/dev/null 2>&1 || true
git checkout master >/dev/null 2>&1
echo "      backup/streamvault-latest updated"

# --- GitHub push ---
echo "[5/5] GitHub push..."
if git remote -v | grep -q origin; then
  git push origin master 2>/dev/null && echo "      Pushed master" || echo "      Push failed (check credentials)"
  git push origin backup/streamvault-latest --force-with-lease 2>/dev/null && echo "      Pushed backup branch" || echo "      Push failed (check credentials)"
  git push origin --tags 2>/dev/null && echo "      Pushed tags" || echo "      Push failed (check credentials)"
else
  echo "      No remote origin configured - skipping push"
fi

echo ""
echo "=========================================="
echo " Backup complete!"
echo "=========================================="
echo " Local:  $BACKUP_FILE"
echo " Commit: $(git log --oneline -1)"
echo " Tag:    $TAG"
echo ""
