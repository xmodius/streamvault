export type SubscriptionTier = 'free' | 'basic' | 'standard' | 'premium';
export type ContentType = 'movie' | 'series';
export type ListType = 'watchlist' | 'favorites' | 'completed';

export interface Genre {
  id: number;
  name: string;
}

export interface Movie {
  id: string;
  title: string;
  description: string;
  release_year: number;
  rating: number;
  duration_min: number;
  poster_url: string;
  backdrop_url: string;
  trailer_url?: string;
  genres: Genre[];
  is_published: boolean;
  imdb_id?: string;
  imdb_rating?: number;
  imdb_votes?: string;
}

export interface Series {
  id: string;
  title: string;
  description: string;
  release_year: number;
  rating: number;
  poster_url: string;
  backdrop_url: string;
  status: 'ongoing' | 'completed' | 'cancelled' | 'upcoming';
  seasons: number;
  genres: Genre[];
  is_published: boolean;
  imdb_id?: string;
  imdb_rating?: number;
  imdb_votes?: string;
}

export type Content = Movie | Series;

export const GENRES: Genre[] = [
  { id: 1, name: 'Action' },
  { id: 2, name: 'Adventure' },
  { id: 3, name: 'Animation' },
  { id: 4, name: 'Comedy' },
  { id: 5, name: 'Crime' },
  { id: 6, name: 'Documentary' },
  { id: 7, name: 'Drama' },
  { id: 8, name: 'Fantasy' },
  { id: 9, name: 'Horror' },
  { id: 10, name: 'Mystery' },
  { id: 11, name: 'Romance' },
  { id: 12, name: 'Science Fiction' },
  { id: 13, name: 'Thriller' },
];

export const FEATURED_MOVIE: Movie = {
  id: 'mov-001',
  title: 'Celestial Horizon',
  description:
    'In 2157, a lone astronaut discovers an alien megastructure at the edge of the solar system. As humanity races to decode its secrets, she must choose between revealing the truth — or protecting Earth from what lies beyond.',
  release_year: 2024,
  rating: 9.1,
  duration_min: 148,
  poster_url: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=400&q=80',
  backdrop_url: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=1600&q=85',
  genres: [{ id: 12, name: 'Science Fiction' }, { id: 1, name: 'Action' }, { id: 2, name: 'Adventure' }],
  is_published: true,
};

export const MOVIES: Movie[] = [
  FEATURED_MOVIE,
  {
    id: 'mov-002',
    title: 'Neon Requiem',
    description: 'A disgraced detective hunts a serial killer through the rain-soaked neon alleys of Neo-Osaka.',
    release_year: 2023,
    rating: 8.4,
    duration_min: 121,
    poster_url: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=400&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1536098561742-ca998e48cbcc?w=1600&q=85',
    genres: [{ id: 5, name: 'Crime' }, { id: 13, name: 'Thriller' }],
    is_published: true,
  },
  {
    id: 'mov-003',
    title: 'The Last Meridian',
    description: 'An explorer discovers a hidden civilization beneath the Sahara that has thrived in secret for millennia.',
    release_year: 2024,
    rating: 7.9,
    duration_min: 135,
    poster_url: 'https://images.unsplash.com/photo-1509023464722-18d996393ca8?w=400&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=1600&q=85',
    genres: [{ id: 2, name: 'Adventure' }, { id: 7, name: 'Drama' }],
    is_published: true,
  },
  {
    id: 'mov-004',
    title: 'Static Bloom',
    description: 'A coming-of-age drama set in 1990s Portland, following four teenagers through a summer that changes everything.',
    release_year: 2023,
    rating: 8.7,
    duration_min: 108,
    poster_url: 'https://images.unsplash.com/photo-1500462918059-b1a0cb512f1d?w=400&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?w=1600&q=85',
    genres: [{ id: 7, name: 'Drama' }, { id: 11, name: 'Romance' }],
    is_published: true,
  },
  {
    id: 'mov-005',
    title: 'Fracture Point',
    description: 'When a deep-sea research station begins to fracture, its crew of eight must outwit the ocean itself to survive.',
    release_year: 2024,
    rating: 8.2,
    duration_min: 119,
    poster_url: 'https://images.unsplash.com/photo-1559825481-12a05cc00344?w=400&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1484291470158-b8f8d608850d?w=1600&q=85',
    genres: [{ id: 13, name: 'Thriller' }, { id: 1, name: 'Action' }],
    is_published: true,
  },
  {
    id: 'mov-006',
    title: 'Ember & Ash',
    description: 'A wildfire fighter and an arson investigator must trust each other to stop a catastrophic inferno threatening a mountain town.',
    release_year: 2023,
    rating: 7.6,
    duration_min: 112,
    poster_url: 'https://images.unsplash.com/photo-1474631245212-32dc3c8310c6?w=400&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1503264116251-35a269479413?w=1600&q=85',
    genres: [{ id: 1, name: 'Action' }, { id: 11, name: 'Romance' }],
    is_published: true,
  },
  {
    id: 'mov-007',
    title: 'Pale Witness',
    description: 'A forensic psychologist enters the mind of a catatonic patient to uncover the truth behind a ten-year-old murder.',
    release_year: 2024,
    rating: 8.9,
    duration_min: 127,
    poster_url: 'https://images.unsplash.com/photo-1516912481808-3406841bd33c?w=400&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1498036882173-b41c28a8ba34?w=1600&q=85',
    genres: [{ id: 10, name: 'Mystery' }, { id: 9, name: 'Horror' }],
    is_published: true,
  },
  {
    id: 'mov-008',
    title: 'Kingdom of Wolves',
    description: 'In medieval Scandinavia, a disgraced shield-maiden seeks revenge and redemption across a brutal frozen landscape.',
    release_year: 2024,
    rating: 8.5,
    duration_min: 157,
    poster_url: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=400&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=1600&q=85',
    genres: [{ id: 1, name: 'Action' }, { id: 8, name: 'Fantasy' }],
    is_published: true,
  },
];

export const SERIES_LIST: Series[] = [
  {
    id: 'ser-001',
    title: 'Void Protocol',
    description: 'An elite government unit discovers that reality itself is being rewritten by an unknown force. Each episode peels back another layer of a conspiracy that spans centuries.',
    release_year: 2023,
    rating: 9.3,
    poster_url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1464802686167-b939a6910659?w=1600&q=85',
    status: 'ongoing',
    seasons: 3,
    genres: [{ id: 12, name: 'Science Fiction' }, { id: 13, name: 'Thriller' }, { id: 10, name: 'Mystery' }],
    is_published: true,
  },
  {
    id: 'ser-002',
    title: 'The Crimson District',
    description: 'A political thriller set in a fictional European capital where power, corruption, and survival collide at every corner.',
    release_year: 2022,
    rating: 8.8,
    poster_url: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=400&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1502899576159-f224dc2349fa?w=1600&q=85',
    status: 'ongoing',
    seasons: 4,
    genres: [{ id: 7, name: 'Drama' }, { id: 5, name: 'Crime' }],
    is_published: true,
  },
  {
    id: 'ser-003',
    title: 'Deep Folklore',
    description: 'Anthropologists document isolated communities that harbour ancient supernatural traditions — with increasingly dangerous consequences.',
    release_year: 2023,
    rating: 8.6,
    poster_url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=400&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1511497584788-876760111969?w=1600&q=85',
    status: 'completed',
    seasons: 2,
    genres: [{ id: 9, name: 'Horror' }, { id: 6, name: 'Documentary' }],
    is_published: true,
  },
  {
    id: 'ser-004',
    title: 'Meridian City',
    description: 'A sprawling ensemble drama following the interconnected lives of twelve strangers in a city on the verge of transformation.',
    release_year: 2024,
    rating: 8.1,
    poster_url: 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=400&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=1600&q=85',
    status: 'ongoing',
    seasons: 1,
    genres: [{ id: 7, name: 'Drama' }, { id: 11, name: 'Romance' }],
    is_published: true,
  },
  {
    id: 'ser-005',
    title: 'Blackwood Academy',
    description: 'Students at an elite boarding school uncover a dark secret buried in its centuries-old walls — and realise they are the next targets.',
    release_year: 2023,
    rating: 8.3,
    poster_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=1600&q=85',
    status: 'ongoing',
    seasons: 2,
    genres: [{ id: 10, name: 'Mystery' }, { id: 9, name: 'Horror' }],
    is_published: true,
  },
  {
    id: 'ser-006',
    title: 'Iron Horizon',
    description: 'In a post-collapse world, rival factions fight for control of the last functional power grid spanning the North American continent.',
    release_year: 2024,
    rating: 8.7,
    poster_url: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=400&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1600&q=85',
    status: 'upcoming',
    seasons: 1,
    genres: [{ id: 1, name: 'Action' }, { id: 12, name: 'Science Fiction' }],
    is_published: true,
  },
];

export const TRENDING: (Movie | Series)[] = [
  MOVIES[6], // Pale Witness
  SERIES_LIST[0], // Void Protocol
  MOVIES[1], // Neon Requiem
  SERIES_LIST[1], // Crimson District
  MOVIES[7], // Kingdom of Wolves
  SERIES_LIST[4], // Blackwood Academy
];

export function isSeries(content: Movie | Series): content is Series {
  return 'seasons' in content;
}
