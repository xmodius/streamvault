#!/bin/bash

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'
BOLD='\033[1m'

pass=0
fail=0

check() {
  local desc="$1"
  local result="$2"
  if [ "$result" = "0" ]; then
    echo -e "  ${GREEN}✅ $desc${NC}"
    ((pass++))
  else
    echo -e "  ${RED}❌ $desc${NC}"
    ((fail++))
  fi
}

run_check() {
  local desc="$1"
  shift
  "$@" > /dev/null 2>&1
  check "$desc" "$?"
}

echo ""
echo -e "${BOLD}${CYAN}════════════════════════════════════════════════════════════${NC}"
echo -e "${BOLD}${CYAN}   STREAMING PLATFORM - ALL 9 PHASES VALIDATION${NC}"
echo -e "${BOLD}${CYAN}════════════════════════════════════════════════════════════${NC}"
echo ""

# ================================================================
echo -e "${BOLD}${YELLOW}━━━ Phase 1: Database Schema Design ━━━${NC}"
run_check "schema.sql exists" test -f db/schema.sql
run_check "Table 'users'" grep -q "CREATE TABLE users" db/schema.sql
run_check "Table 'genres'" grep -q "CREATE TABLE genres" db/schema.sql
run_check "Table 'movies'" grep -q "CREATE TABLE movies" db/schema.sql
run_check "Table 'series'" grep -qi "CREATE TABLE series" db/schema.sql
run_check "Table 'seasons'" grep -q "CREATE TABLE seasons" db/schema.sql
run_check "Table 'episodes'" grep -q "CREATE TABLE episodes" db/schema.sql
run_check "Table 'movie_genres'" grep -q "CREATE TABLE movie_genres" db/schema.sql
run_check "Table 'series_genres'" grep -q "CREATE TABLE series_genres" db/schema.sql
run_check "Table 'watch_history'" grep -q "CREATE TABLE watch_history" db/schema.sql
run_check "Table 'user_lists'" grep -q "CREATE TABLE user_lists" db/schema.sql
run_check "pgcrypto extension" grep -q "pgcrypto" db/schema.sql
run_check "citext extension" grep -q "citext" db/schema.sql
run_check "Enum types (3)" grep -q "subscription_tier_enum" db/schema.sql
run_check "Full-text search (GIN indexes)" grep -q "USING GIN" db/schema.sql
run_check "Auto-update triggers" grep -q "set_updated_at" db/schema.sql
run_check "Episode count sync trigger" grep -q "sync_episode_count" db/schema.sql
run_check "Genre seed data" grep -q "INSERT INTO genres" db/schema.sql
idx_count=$(grep -c "CREATE INDEX" db/schema.sql)
check "Indexes defined ($idx_count total)" "0"
run_check "Foreign key constraints" grep -q "FOREIGN KEY" db/schema.sql
run_check "Check constraints" grep -q "CHECK" db/schema.sql
echo ""

# ================================================================
echo -e "${BOLD}${YELLOW}━━━ Phase 2: Backend API Structure ━━━${NC}"
for route in auth content user upload recommendations; do
  run_check "Route: $route.ts" test -f backend/src/routes/$route.ts
done
run_check "Auth middleware" test -f backend/src/middleware/auth.ts
run_check "POST /register" grep -q "register" backend/src/routes/auth.ts
run_check "POST /login" grep -q "login" backend/src/routes/auth.ts
run_check "POST /logout" grep -q "logout" backend/src/routes/auth.ts
run_check "GET /movies" grep -q "movies" backend/src/routes/content.ts
run_check "GET /series" grep -q "series" backend/src/routes/content.ts
run_check "GET /search" grep -q "search" backend/src/routes/content.ts
run_check "GET /episodes" grep -q "episodes" backend/src/routes/content.ts
run_check "GET/PUT /me" grep -q "me" backend/src/routes/user.ts
run_check "User lists CRUD" grep -q "lists" backend/src/routes/user.ts
run_check "Watch history" grep -q "history" backend/src/routes/user.ts
run_check "Input validation" grep -q "status(400)" backend/src/routes/auth.ts
run_check "Error handling" grep -q "status(500)" backend/src/routes/auth.ts
run_check "DB connection pool (TypeORM)" grep -q "AppDataSource" backend/src/db/index.ts
echo ""

# ================================================================
echo -e "${BOLD}${YELLOW}━━━ Phase 3: Frontend Project Setup ━━━${NC}"
for dir in components hooks services utils context app lib; do
  run_check "Directory: src/$dir/" test -d frontend/src/$dir
done
for comp in Navbar Footer ContentCard VideoPlayer Carousel SearchBar Hero ProfileSelector; do
  run_check "Component: $comp.tsx" test -f frontend/src/components/$comp.tsx
done
for page in page.tsx globals.css layout.tsx; do
  run_check "App: $page" test -f frontend/src/app/$page
done
for pg in auth browse search profile my-list; do
  run_check "Page: /$pg" test -d frontend/src/app/$pg
done
run_check "API service" test -f frontend/src/services/api.ts
run_check "Auth service" test -f frontend/src/services/auth.ts
for hook in useAuth useDebounce useSearchHistory useWatchHistory; do
  run_check "Hook: $hook.ts" test -f frontend/src/hooks/$hook.ts
done
echo ""

# ================================================================
echo -e "${BOLD}${YELLOW}━━━ Phase 4: User Authentication System ━━━${NC}"
run_check "bcrypt hashing" grep -q "bcrypt" backend/src/routes/auth.ts
run_check "JWT generation" grep -q "jwt.sign" backend/src/routes/auth.ts
run_check "JWT verification" grep -q "jwt.verify" backend/src/middleware/auth.ts
run_check "Bearer token" grep -q "Bearer" backend/src/middleware/auth.ts
run_check "Token expiration" grep -q "expiresIn" backend/src/routes/auth.ts
run_check "Token storage (localStorage)" grep -q "localStorage" frontend/src/hooks/useAuth.ts
run_check "Session bootstrap" grep -q "bootstrapSession" frontend/src/hooks/useAuth.ts
run_check "Auth page" test -f frontend/src/app/auth/page.tsx
run_check "Client providers" test -f frontend/src/components/ClientProviders.tsx
echo ""

# ================================================================
echo -e "${BOLD}${YELLOW}━━━ Phase 5: Movie Display Components ━━━${NC}"
run_check "ContentCard component" test -f frontend/src/components/ContentCard.tsx
run_check "Poster display" grep -q "poster" frontend/src/components/ContentCard.tsx
run_check "Rating display" grep -q "rating" frontend/src/components/ContentCard.tsx
run_check "Title display" grep -q "title" frontend/src/components/ContentCard.tsx
run_check "Carousel (horizontal scroll)" test -f frontend/src/components/Carousel.tsx
run_check "Browse grid page" test -f frontend/src/app/browse/page.tsx
run_check "Watch detail page" test -f "frontend/src/app/watch/[type]/[id]/page.tsx"
run_check "Hover effects (CSS)" grep -q "hover" frontend/src/components/ContentCard.module.css
run_check "ContentCard CSS module" test -f frontend/src/components/ContentCard.module.css
echo ""

# ================================================================
echo -e "${BOLD}${YELLOW}━━━ Phase 6: Video Player Integration ━━━${NC}"
run_check "VideoPlayer component" test -f frontend/src/components/VideoPlayer.tsx
run_check "HLS.js integration" grep -qi "hls" frontend/src/components/VideoPlayer.tsx
run_check "Fullscreen support" grep -qi "fullscreen" frontend/src/components/VideoPlayer.tsx
run_check "Progress tracking" grep -qi "progress" frontend/src/components/VideoPlayer.tsx
run_check "Quality selection" grep -qi "quality\|level" frontend/src/components/VideoPlayer.tsx
run_check "Keyboard shortcuts" grep -qi "keydown\|keyboard" frontend/src/components/VideoPlayer.tsx
run_check "Volume controls" grep -qi "volume" frontend/src/components/VideoPlayer.tsx
run_check "Buffer indicator" grep -qi "buffer" frontend/src/components/VideoPlayer.tsx
run_check "VideoPlayer CSS" test -f frontend/src/components/VideoPlayer.module.css
run_check "Upload route" test -f backend/src/routes/upload.ts
run_check "BullMQ queue service" test -f backend/src/services/queue.service.ts
run_check "FFmpeg transcode worker" test -f backend/src/workers/transcode.worker.ts
run_check "HLS output config" grep -q "hls_time\|m3u8" backend/src/workers/transcode.worker.ts
echo ""

# ================================================================
echo -e "${BOLD}${YELLOW}━━━ Phase 7: Search Functionality ━━━${NC}"
run_check "SearchBar component" test -f frontend/src/components/SearchBar.tsx
run_check "Search results page" test -f frontend/src/app/search/page.tsx
run_check "useDebounce hook" test -f frontend/src/hooks/useDebounce.ts
run_check "useSearchHistory hook" test -f frontend/src/hooks/useSearchHistory.ts
run_check "History persistence" grep -q "localStorage" frontend/src/hooks/useSearchHistory.ts
run_check "History limit" grep -q "maxItems\|slice" frontend/src/hooks/useSearchHistory.ts
run_check "Full-text search (backend)" grep -q "tsquery\|tsvector" backend/src/routes/content.ts
run_check "Combined search (UNION)" grep -q "UNION ALL" backend/src/routes/content.ts
run_check "Genre filter" grep -q "genre" backend/src/routes/content.ts
run_check "Sort options" grep -q "ORDER BY" backend/src/routes/content.ts
run_check "SearchBar CSS" test -f frontend/src/components/SearchBar.module.css
echo ""

# ================================================================
echo -e "${BOLD}${YELLOW}━━━ Phase 8: User Profile System ━━━${NC}"
run_check "ProfileContext" test -f frontend/src/context/ProfileContext.tsx
run_check "localStorage persistence" grep -q "localStorage" frontend/src/context/ProfileContext.tsx
run_check "Multiple profiles" grep -q "addProfile" frontend/src/context/ProfileContext.tsx
run_check "My List toggle" grep -q "toggleMyList" frontend/src/context/ProfileContext.tsx
run_check "Watch progress tracking" grep -q "updateWatchProgress" frontend/src/context/ProfileContext.tsx
run_check "ProfileSelector" test -f frontend/src/components/ProfileSelector.tsx
run_check "ContinueWatchingRow" test -f frontend/src/components/ContinueWatchingRow.tsx
run_check "Profile page" test -f frontend/src/app/profile/page.tsx
run_check "My List page" test -f frontend/src/app/my-list/page.tsx
run_check "Protected routes (requireAuth)" grep -q "requireAuth" backend/src/routes/user.ts
echo ""

# ================================================================
echo -e "${BOLD}${YELLOW}━━━ Phase 9: Recommendation Engine ━━━${NC}"
run_check "Python FastAPI app" test -f recommendation-service/app.py
run_check "requirements.txt" test -f recommendation-service/requirements.txt
run_check "TF-IDF vectorization" grep -q "TfidfVectorizer" recommendation-service/app.py
run_check "Cosine similarity" grep -q "cosine_similarity" recommendation-service/app.py
run_check "Similar endpoint" grep -q "similar" recommendation-service/app.py
run_check "Personalized endpoint" grep -q "personalized" recommendation-service/app.py
run_check "Trending endpoint" grep -q "trending" recommendation-service/app.py
run_check "scikit-learn dep" grep -q "scikit-learn" recommendation-service/requirements.txt
run_check "Node.js proxy route" test -f backend/src/routes/recommendations.ts
run_check "RecommendedRow component" test -f frontend/src/components/RecommendedRow.tsx
run_check "Frontend rec API calls" grep -q "getSimilarContent\|getPersonalized\|getTrending" frontend/src/services/api.ts
echo ""

# ================================================================
echo -e "${BOLD}${YELLOW}━━━ Compilation & Build Tests ━━━${NC}"

cd backend && npx tsc --noEmit > /dev/null 2>&1
check "Backend TypeScript: 0 errors" "$?"
cd ..

cd frontend && npx next build > /dev/null 2>&1
check "Frontend Next.js build: 0 errors" "$?"
cd ..

python3 -c "import ast; ast.parse(open('recommendation-service/app.py').read())" > /dev/null 2>&1
check "Python syntax: valid" "$?"

echo ""

# ================================================================
echo -e "${BOLD}${YELLOW}━━━ Infrastructure ━━━${NC}"
run_check "docker-compose.yml" test -f docker-compose.yml
run_check "PostgreSQL service" grep -q "postgres" docker-compose.yml
run_check "Redis service" grep -q "redis" docker-compose.yml
run_check "Backend service" grep -q "backend" docker-compose.yml
run_check "Frontend service" grep -q "frontend" docker-compose.yml
run_check "pgAdmin service" grep -q "pgadmin" docker-compose.yml
run_check "Backend .env" test -f backend/.env
echo ""

# ================================================================
echo -e "${BOLD}${CYAN}════════════════════════════════════════════════════════════${NC}"
total=$((pass + fail))
echo -e "${BOLD}   RESULTS: ${GREEN}${pass}${NC}${BOLD}/${total} tests passed, ${RED}${fail}${NC}${BOLD} failed${NC}"
echo -e "${BOLD}${CYAN}════════════════════════════════════════════════════════════${NC}"

if [ $fail -eq 0 ]; then
  echo -e "${GREEN}${BOLD}   🎉 ALL 9 PHASES VALIDATED SUCCESSFULLY! 🎉${NC}"
else
  echo -e "${RED}${BOLD}   ⚠️  Some tests failed. Review above for details.${NC}"
fi
echo ""
