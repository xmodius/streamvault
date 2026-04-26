from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import pandas as pd
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import uvicorn
import math
import random
import time
import httpx
import asyncio
import os

app = FastAPI(title="StreamVault Recommendation Engine v2")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Content catalogue — in production this is fetched from PostgreSQL
# ---------------------------------------------------------------------------
MOCK_CONTENT = [
    {"id": "mov-001",    "type": "movie",  "title": "Fight Club",                                      "description": "An underground fight club that evolves into something much more.",                                                                          "genres": ["Drama", "Thriller"],                               "rating": 8.8, "release_year": 1999, "popularity": 88},
    {"id": "mov-002",    "type": "movie",  "title": "Forrest Gump",                                    "description": "The world will never be the same once you have seen it through the eyes of Forrest Gump.",                                                   "genres": ["Drama", "Romance", "Comedy"],                      "rating": 8.8, "release_year": 1994, "popularity": 88},
    {"id": "mov-003",    "type": "movie",  "title": "Interstellar",                                    "description": "A group of explorers travel through a wormhole in space.",                                                                                   "genres": ["Drama", "Science Fiction", "Adventure"],           "rating": 8.4, "release_year": 2014, "popularity": 84},
    {"id": "mov-004",    "type": "movie",  "title": "Inception",                                       "description": "A thief who steals corporate secrets through the use of dream-sharing technology.",                                                          "genres": ["Adventure", "Science Fiction", "Action"],          "rating": 8.3, "release_year": 2010, "popularity": 83},
    {"id": "mov-005",    "type": "movie",  "title": "The Dark Knight",                                 "description": "When the menace known as the Joker wreaks havoc and chaos on the people of Gotham.",                                                         "genres": ["Drama", "Action", "Crime", "Thriller"],            "rating": 8.5, "release_year": 2008, "popularity": 85},
    {"id": "mov-006",    "type": "movie",  "title": "Pulp Fiction",                                    "description": "The lives of two mob hitmen, a boxer, a gangster and his wife.",                                                                              "genres": ["Crime", "Thriller"],                               "rating": 8.9, "release_year": 1994, "popularity": 89},
    {"id": "mov-007",    "type": "movie",  "title": "The Lord of the Rings: The Return of the King",   "description": "Gandalf and Aragorn lead the World of Men against Sauron's army.",                                                                            "genres": ["Adventure", "Action", "Fantasy"],                  "rating": 8.9, "release_year": 2003, "popularity": 89},
    {"id": "mov-008",    "type": "movie",  "title": "Schindler's List",                                "description": "In German-occupied Poland during World War II, industrialist Oskar Schindler.",                                                               "genres": ["Drama", "History", "War"],                         "rating": 8.6, "release_year": 1993, "popularity": 86},
    {"id": "mov-009",    "type": "movie",  "title": "Goodfellas",                                      "description": "The story of Henry Hill and his life in the mob.",                                                                                            "genres": ["Drama", "Crime"],                                  "rating": 8.5, "release_year": 1990, "popularity": 85},
    {"id": "mov-010",    "type": "movie",  "title": "The Godfather",                                   "description": "Spanning the years 1945 to 1955, a chronicle of the fictional Italian-American Corleone crime family.",                                       "genres": ["Drama", "Crime"],                                  "rating": 9.2, "release_year": 1972, "popularity": 92},
    {"id": "mov-011",    "type": "movie",  "title": "The Godfather Part II",                           "description": "The early life and career of Vito Corleone in 1920s New York City.",                                                                          "genres": ["Drama", "Crime"],                                  "rating": 9.0, "release_year": 1974, "popularity": 90},
    {"id": "mov-00497",  "type": "movie",  "title": "The Green Mile",                                  "description": "The lives of guards on Death Row are affected by one of their charges: a man with a mysterious gift.",                                         "genres": ["Fantasy", "Drama", "Crime"],                       "rating": 8.5, "release_year": 1999, "popularity": 85},
    {"id": "mov-372058", "type": "movie",  "title": "Your Name",                                       "description": "Two strangers find themselves linked in a bizarre way.",                                                                                       "genres": ["Animation", "Drama", "Romance"],                   "rating": 8.4, "release_year": 2016, "popularity": 84},
    {"id": "mov-00129",  "type": "movie",  "title": "Spirited Away",                                   "description": "During her family's move to the suburbs, a sullen 10-year-old girl wanders into a world ruled by gods.",                                       "genres": ["Fantasy", "Animation", "Family"],                  "rating": 8.5, "release_year": 2001, "popularity": 85},
    {"id": "mov-11216",  "type": "movie",  "title": "Cinema Paradiso",                                 "description": "A filmmaker recalls his childhood, when he fell in love with the movies at his village's theater.",                                            "genres": ["Drama", "Romance"],                                "rating": 8.4, "release_year": 1988, "popularity": 84},
    {"id": "mov-00429",  "type": "movie",  "title": "The Good the Bad and the Ugly",                   "description": "A bounty hunting scam joins two men in an uneasy alliance against a third in a race to find a fortune.",                                      "genres": ["Drama", "Western"],                                "rating": 8.5, "release_year": 1966, "popularity": 85},
    {"id": "mov-00637",  "type": "movie",  "title": "Life is Beautiful",                               "description": "A Jewish man has a wonderful romance with the help of his humour, but must use that same guile to protect his son in a Nazi death camp.",      "genres": ["Drama", "Comedy", "Romance"],                      "rating": 8.4, "release_year": 1997, "popularity": 84},
    {"id": "mov-19404",  "type": "movie",  "title": "Dilwale Dulhania Le Jayenge",                     "description": "When two Indians meet while traveling through Europe they fall in love, only to find out they are getting arranged marriages.",                 "genres": ["Drama", "Comedy", "Romance"],                      "rating": 8.6, "release_year": 1995, "popularity": 86},
    {"id": "mov-346364", "type": "movie",  "title": "It",                                              "description": "A group of bullied kids band together when a shapeshifting monster uses their greatest fears to prey on them.",                                "genres": ["Drama", "Horror"],                                 "rating": 7.3, "release_year": 2017, "popularity": 73},
    {"id": "mov-475557", "type": "movie",  "title": "Joker",                                           "description": "In Gotham City, mentally troubled comedian Arthur Fleck embarks on a downward spiral that leads to nihilism.",                                 "genres": ["Drama", "Thriller", "Crime"],                      "rating": 8.2, "release_year": 2019, "popularity": 82},
    {"id": "mov-299536", "type": "movie",  "title": "Avengers: Infinity War",                          "description": "The Avengers and their allies must be willing to sacrifice all in an attempt to defeat the powerful Thanos.",                                  "genres": ["Adventure", "Action", "Science Fiction"],          "rating": 8.3, "release_year": 2018, "popularity": 83},
    {"id": "mov-01726",  "type": "movie",  "title": "Iron Man",                                        "description": "After being held captive in an Afghan cave, billionaire engineer Tony Stark creates a unique weaponized suit.",                                "genres": ["Adventure", "Action", "Science Fiction"],          "rating": 7.6, "release_year": 2008, "popularity": 76},
    {"id": "mov-37165",  "type": "movie",  "title": "The Truman Show",                                 "description": "An insurance salesman discovers his whole life is actually a reality TV show.",                                                                "genres": ["Drama", "Comedy"],                                 "rating": 8.2, "release_year": 1998, "popularity": 82},
    {"id": "mov-09806",  "type": "movie",  "title": "The Incredibles",                                 "description": "A family of undercover superheroes must save the world while simultaneously trying to cope with their family life.",                           "genres": ["Adventure", "Animation", "Action", "Comedy"],      "rating": 8.0, "release_year": 2004, "popularity": 80},
    {"id": "mov-00603",  "type": "movie",  "title": "The Matrix",                                      "description": "A computer hacker learns from mysterious rebels about the true nature of his reality and his role in the war against its controllers.",        "genres": ["Action", "Science Fiction"],                       "rating": 8.7, "release_year": 1999, "popularity": 87},
    {"id": "mov-496243", "type": "movie",  "title": "Parasite",                                        "description": "Greed and class discrimination threaten the newly formed symbiotic relationship between the wealthy Park family and the destitute Kim clan.",  "genres": ["Drama", "Comedy", "Thriller"],                     "rating": 8.5, "release_year": 2019, "popularity": 85},
    {"id": "mov-324857", "type": "movie",  "title": "Spider-Man: Into the Spider-Verse",               "description": "Teen Miles Morales becomes the Spider-Man of his universe, and must join with five spider-powered individuals from other dimensions.",          "genres": ["Adventure", "Animation", "Action", "Science Fiction"], "rating": 8.4, "release_year": 2018, "popularity": 84},
    {"id": "ser-01396",  "type": "series", "title": "Breaking Bad",                                    "description": "A chemistry teacher turned meth manufacturer partners with a former student to secure his family future.",                                     "genres": ["Drama", "Crime"],                                  "rating": 9.5, "release_year": 2008, "popularity": 95},
    {"id": "ser-94997",  "type": "series", "title": "House of the Dragon",                             "description": "The Targaryen dynasty at the height of its power, 200 years before Game of Thrones.",                                                         "genres": ["Drama", "Action", "Fantasy"],                      "rating": 8.4, "release_year": 2022, "popularity": 84},
    {"id": "ser-01399",  "type": "series", "title": "Game of Thrones",                                 "description": "Nine noble families fight for control of the mythical land of Westeros.",                                                                      "genres": ["Drama", "Action", "Fantasy"],                      "rating": 9.3, "release_year": 2011, "popularity": 93},
    {"id": "ser-66732",  "type": "series", "title": "Stranger Things",                                 "description": "When a young boy disappears his mother and friends must confront terrifying supernatural forces.",                                             "genres": ["Drama", "Mystery", "Horror", "Science Fiction"],   "rating": 8.7, "release_year": 2016, "popularity": 87},
    {"id": "ser-76479",  "type": "series", "title": "The Boys",                                        "description": "A group of vigilantes set out to take down corrupt superheroes who abuse their powers.",                                                       "genres": ["Drama", "Action", "Science Fiction"],              "rating": 8.7, "release_year": 2019, "popularity": 87},
    {"id": "ser-87108",  "type": "series", "title": "Chernobyl",                                       "description": "A dramatization of the 1986 Chernobyl nuclear disaster and its aftermath.",                                                                    "genres": ["Drama", "History"],                                "rating": 9.4, "release_year": 2019, "popularity": 94},
    {"id": "ser-100088", "type": "series", "title": "The Last of Us",                                  "description": "Joel and Ellie must survive a post-apocalyptic America ravaged by a fungal infection.",                                                        "genres": ["Drama", "Science Fiction", "Horror"],              "rating": 8.8, "release_year": 2023, "popularity": 88},
    {"id": "ser-01402",  "type": "series", "title": "The Walking Dead",                                "description": "Rick Grimes wakes from a coma into a post-apocalyptic world dominated by zombies.",                                                            "genres": ["Drama", "Horror"],                                 "rating": 8.1, "release_year": 2010, "popularity": 81},
    {"id": "ser-01668",  "type": "series", "title": "Friends",                                         "description": "Six friends navigate work, love and life in New York City.",                                                                                   "genres": ["Comedy", "Drama", "Romance"],                      "rating": 8.9, "release_year": 1994, "popularity": 89},
    {"id": "ser-60574",  "type": "series", "title": "Peaky Blinders",                                  "description": "A gangster family epic set in 1919 Birmingham centred on the Shelby crime family.",                                                            "genres": ["Drama", "Crime", "History"],                       "rating": 8.8, "release_year": 2013, "popularity": 88},
]

df = pd.DataFrame(MOCK_CONTENT)

# ---------------------------------------------------------------------------
# Precompute TF-IDF + cosine similarity at startup
# ---------------------------------------------------------------------------
df['features'] = (
    df['genres'].apply(lambda x: ' '.join(x) + ' ') * 3  # genre weight boost
    + df['description']
)
tfidf = TfidfVectorizer(stop_words='english', ngram_range=(1, 2))
tfidf_matrix = tfidf.fit_transform(df['features'])
cosine_sim = cosine_similarity(tfidf_matrix, tfidf_matrix)

# ---------------------------------------------------------------------------
# Trending score model — incorporates popularity, rating, and recency
# ---------------------------------------------------------------------------
current_year = 2024

def _compute_trending_scores(noise_factor: float = 0.8) -> pd.Series:
    """
    Composite trending score:
      - 50% normalised popularity
      - 30% normalised rating
      - 20% recency (newer = higher)
    A small random noise is added so the trending list rotates naturally.
    """
    pop_norm    = (df['popularity'] - df['popularity'].min()) / (df['popularity'].max() - df['popularity'].min() + 1e-9)
    rating_norm = (df['rating']     - df['rating'].min())     / (df['rating'].max()     - df['rating'].min()     + 1e-9)
    age_years   = current_year - df['release_year']
    recency_norm = 1 / (1 + age_years)

    noise = pd.Series([random.uniform(-noise_factor, noise_factor) for _ in range(len(df))])

    return 0.50 * pop_norm + 0.30 * rating_norm + 0.20 * recency_norm + 0.10 * noise


# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------
class PersonalizedRequest(BaseModel):
    history_ids: List[str]

class ViralScoreRequest(BaseModel):
    content_ids: List[str]
    social_signals: Optional[dict] = None  # e.g. {"mov-001": {"views": 5000, "shares": 200}}


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/health")
def health():
    return {"status": "ok", "content_count": len(df)}


@app.get("/api/recommendations/similar/{content_id}")
async def get_similar(content_id: str, limit: int = 4):
    """TF-IDF + cosine similarity — 'More like this'."""
    if content_id not in df['id'].values:
        raise HTTPException(status_code=404, detail=f"Content '{content_id}' not found")

    idx = df[df['id'] == content_id].index[0]
    sim_scores = sorted(enumerate(cosine_sim[idx]), key=lambda x: x[1], reverse=True)
    sim_scores = [s for s in sim_scores if s[0] != idx][: limit]

    result_ids = df['id'].iloc[[s[0] for s in sim_scores]].tolist()
    return {"results": [sid for sid in result_ids]}


@app.post("/api/recommendations/personalized")
async def get_personalized(req: PersonalizedRequest, limit: int = 5):
    """Builds a taste profile from watch history and finds unseen matches."""
    history = req.history_ids
    valid_ids = [h for h in history if h in df['id'].values]

    if not valid_ids:
        top = df.sort_values('rating', ascending=False).head(limit)['id'].tolist()
        return {"results": top}

    indices = df[df['id'].isin(valid_ids)].index
    profile_vector = np.asarray(tfidf_matrix[indices].mean(axis=0))
    profile_sim = cosine_similarity(profile_vector, tfidf_matrix).flatten()

    sim_scores = sorted(enumerate(profile_sim), key=lambda x: x[1], reverse=True)

    recommended = []
    for i, _ in sim_scores:
        if len(recommended) >= limit:
            break
        if df.iloc[i]['id'] not in valid_ids:
            recommended.append(i)

    results = df.iloc[recommended]['id'].tolist()

    # Pad with top-rated if needed
    if len(results) < limit:
        seen = set(valid_ids + results)
        pad = df[~df['id'].isin(seen)].sort_values('rating', ascending=False)['id'].tolist()
        results.extend(pad[: limit - len(results)])

    return {"results": results}


@app.get("/api/recommendations/trending")
async def get_trending(limit: int = 5):
    """Popularity + rating + recency weighted trending list with natural churn."""
    df_copy = df.copy()
    df_copy['trending_score'] = _compute_trending_scores()
    trending = df_copy.sort_values('trending_score', ascending=False).head(limit)['id'].tolist()
    return {"results": trending}


@app.post("/api/recommendations/viral-scores")
async def get_viral_scores(req: ViralScoreRequest):
    """
    Returns ML-enhanced viral scores for a list of content IDs.
    Optionally blends in external social signals (view counts, share counts)
    fetched from the YouTube/social layer.
    """
    results = {}
    social = req.social_signals or {}

    for cid in req.content_ids:
        row = df[df['id'] == cid]
        if row.empty:
            results[cid] = 0
            continue

        r = row.iloc[0]
        # Base score from catalogue data
        pop_norm   = float(r['popularity']) / 100.0
        rating_norm = (float(r['rating']) - 1) / 9.0  # assumes 1-10 scale
        age_years  = current_year - int(r['release_year'])
        recency    = 1 / (1 + age_years)

        base_score = 0.5 * pop_norm + 0.3 * rating_norm + 0.2 * recency

        # Blend external social signals if provided
        if cid in social:
            sig = social[cid]
            views  = float(sig.get('views', 0))
            shares = float(sig.get('shares', 0))
            # Log-scale normalisation — avoids mega-viral domination
            social_boost = math.log1p(views / 1000) * 0.01 + math.log1p(shares / 10) * 0.02
            base_score = min(1.0, base_score + social_boost)

        results[cid] = round(base_score * 100, 1)

    return {"scores": results}


@app.get("/api/recommendations/genre-affinity/{genre}")
async def genre_affinity(genre: str, limit: int = 8):
    """Returns top content for a specific genre, ranked by trending score."""
    genre_lower = genre.lower()
    mask = df['genres'].apply(lambda gs: any(g.lower() == genre_lower for g in gs))
    subset = df[mask].copy()

    if subset.empty:
        raise HTTPException(status_code=404, detail=f"No content found for genre '{genre}'")

    subset['score'] = _compute_trending_scores(noise_factor=0.3)[subset.index]
    top = subset.sort_values('score', ascending=False).head(limit)['id'].tolist()
    return {"genre": genre, "results": top}


if __name__ == "__main__":
    uvicorn.run("app:app", host="127.0.0.1", port=8001, reload=True)
