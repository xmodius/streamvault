# StreamVault Backup & Restore Guide

## Quick Commands

### Create Backup
```bash
cd /home/xmodius/.gemini/antigravity/scratch/streaming-platform
./scripts/back streamvault backup
```

### Restore (Emergency)
```bash
cd /home/xmodius/.gemini/antigravity/scratch/streaming-platform
./scripts/back streamvault return
```
> Requires the exact phrase: `back streamvault return`

---

## How It Works

### Local Backups
Backups are saved as `.tar.gz` archives in:
```
/home/xmodius/Backups/streamvault/
streamvault-backup-YYYY-MM-DD-HH-MM-SS.tar.gz
```

### Git Backups
The project uses Git for version control:
- Branch `master` = main development branch
- Branch `backup/streamvault-latest` = always points to last stable checkpoint
- Tags: `streamvault-stable-YYYY-MM-DD-HH-MM-SS` mark each backup

### GitHub Backup
If a remote origin is configured, scripts automatically push to GitHub.

---

## How to Create a Backup

```bash
cd /home/xmodius/.gemini/antigravity/scratch/streaming-platform
./scripts/back streamvault backup
```

This will:
1. Create a `.tar.gz` local backup (excluding heavy/generated folders)
2. Commit current state to Git
3. Tag the checkpoint with timestamp
4. Update `backup/streamvault-latest` branch
5. Push to GitHub if remote is configured

---

## How to Restore

### Automatic Restore (Recommended)
```bash
./scripts/back streamvault return
```
This will:
1. Save an emergency backup of current state first
2. Find the latest `streamvault-stable-*` tag
3. Reset to that tag
4. Update backup branch
5. Show restart instructions

### Manual Restore from Local Tar
```bash
cd /home/xmodius/.gemini/antigravity/scratch/streaming-platform
tar -xzf /home/xmodius/Backups/streamvault/streamvault-backup-YYYY-MM-DD-HH-MM-SS.tar.gz
```

### Manual Git Restore
```bash
cd /home/xmodius/.gemini/antigravity/scratch/streaming-platform
git log --oneline                            # find commit
git reset --hard <commit-hash>               # restore to commit
git checkout backup/streamvault-latest        # or restore from backup branch
```

### Manual Git Restore from Tag
```bash
git tag | grep streamvault-stable             # list tags
git reset --hard streamvault-stable-YYYY-MM-DD-HH-MM-SS
```

---

## How to Check Backup Branch

```bash
cd /home/xmodius/.gemini/antigravity/scratch/streaming-platform
git log backup/streamvault-latest --oneline   # see last backup commit
git show backup/streamvault-latest            # see what changed
```

---

## How to Check GitHub Status

```bash
cd /home/xmodius/.gemini/antigravity/scratch/streaming-platform
git remote -v                                 # check if origin exists
git log origin/master --oneline -5            # see remote commits
git status                                   # see uncommitted changes
```

---

## Protected Files & Folders

These are automatically excluded from backups (not committed to git):

### Excluded from Git
- `node_modules/` — npm dependencies
- `.next/` — Next.js build output
- `dist/` — compiled output
- `build/` — build artifacts
- `.venv/` — Python virtual environment
- `__pycache__/` — Python bytecode
- `logs/` — log files
- `.git/` — git data (backup is separate)
- `*.env*` — all env files
- `*.sqlite*` — database files
- `dev_streaming.sqlite` — local dev DB
- `data/` — data folder
- `*.pyc`, `*.pyo` — Python compiled
- `.cache/` — cache folders
- `*.tar.gz` — backup archives themselves

### Protected Important Files (committed to git)
```
recommendation-service/app.py
backend/src/routes/recommendations.ts
frontend/src/context/ProfileContext.tsx
frontend/src/components/ProfileSelector.tsx
frontend/src/components/RecommendedRow.tsx
frontend/src/app/profile/page.tsx
frontend/src/app/watch/[type]/[id]/page.tsx
frontend/src/components/Navbar.tsx
frontend/src/app/search/page.tsx
frontend/src/components/SearchBar.tsx
```

---

## Emergency Recovery

If the site breaks and restore also fails:

1. **Find the last good local backup:**
   ```bash
   ls -lt /home/xmodius/Backups/streamvault/*.tar.gz | head -5
   ```

2. **Restore from local backup:**
   ```bash
   cd /home/xmodius/.gemini/antigravity/scratch/streaming-platform
   tar -xzf /home/xmodius/Backups/streamvault/streamvault-backup-YYYY-MM-DD-HH-MM-SS.tar.gz
   ```

3. **Restart servers:**
   ```bash
   cd /home/xmodius/.gemini/antigravity/scratch/streaming-platform
   
   # Terminal 1 - Backend
   cd backend && npm run dev
   
   # Terminal 2 - Frontend
   cd frontend && npm run dev
   
   # Terminal 3 - Recommendation Service
   cd recommendation-service && python app.py
   ```

---

## Adding a GitHub Remote (Optional)

If you want GitHub backup and have a token:

```bash
cd /home/xmodius/.gemini/antigravity/scratch/streaming-platform
git remote add origin https://github.com/YOUR_USERNAME/streamvault.git
git push -u origin master
git push origin backup/streamvault-latest
git push origin --tags
```

Do NOT commit this command or share the token. Use `gh auth login` or SSH keys instead for secure authentication.

---

## Testing the Backup

Verify your backup is valid:
```bash
tar -tzf /home/xmodius/Backups/streamvault/streamvault-backup-YYYY-MM-DD-HH-MM-SS.tar.gz | head -20
```

Check git status:
```bash
cd /home/xmodius/.gemini/antigravity/scratch/streaming-platform
git status
git log --oneline -3
git tag | tail -5
```
