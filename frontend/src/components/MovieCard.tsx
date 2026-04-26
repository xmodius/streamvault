import Link from 'next/link';
import SafeImage from './SafeImage';
import { formatRating } from '@/utils/format';

interface Movie {
  id: string;
  title: string;
  poster_url: string;
  rating: number;
  imdb_rating?: number;
}

interface MovieCardProps {
  movie: Movie;
  contentType: 'movie' | 'series';
}

export const MovieCard = ({ movie, contentType }: MovieCardProps) => {
  return (
    <Link href={`/watch/${contentType}/${movie.id}`} className="group relative block transition-all duration-300 ease-out transform hover:scale-105 shrink-0 hover:z-50 rounded-xl overflow-hidden shadow-lg w-[260px] h-[390px]">
      <div className="relative w-full h-full">
        <SafeImage
          src={movie.poster_url}
          alt={movie.title}
          variant="poster"
          fill
          sizes="260px"
          className="object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
          <p className="text-white font-bold text-sm line-clamp-2">{movie.title}</p>
          <div className="flex items-center mt-1">
            <span className="text-yellow-400 text-xs font-semibold bg-black/60 px-2 py-1 rounded-md backdrop-blur-sm">★ {formatRating(movie.imdb_rating ?? movie.rating)}/10</span>
          </div>
        </div>
      </div>
    </Link>
  );
};
