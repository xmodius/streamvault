'use client';

import { useState } from 'react';
import Image from 'next/image';

interface TestResponse {
  hasServerKey: boolean;
  error?: string;
  data?: {
    Title: string;
    Year: string;
    Plot: string;
    Poster: string;
    imdbRating: string;
    Response: string;
    Error?: string;
  };
}

export default function TestOmdbPage() {
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TestResponse | null>(null);

  const testApi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch(`/api/test-omdb?title=${encodeURIComponent(title)}`);
      const data: TestResponse = await res.json();
      setResult(data);
    } catch (err: any) {
      setResult({
        hasServerKey: false,
        error: err.message || 'Network error occurred while calling test route',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-8 md:p-16 flex flex-col items-center">
      <div className="w-full max-w-2xl">
        
        {/* Header & Status Badge */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
            OMDb API Test Tool
          </h1>
          
          {/* Server Key Status Badge */}
          {result && (
            <div className={`px-4 py-2 rounded-full text-sm font-semibold border ${
              result.hasServerKey 
                ? 'bg-green-500/10 text-green-400 border-green-500/30' 
                : 'bg-red-500/10 text-red-400 border-red-500/30'
            }`}>
              {result.hasServerKey ? '✅ Server Key Detected' : '❌ Server Key Missing'}
            </div>
          )}
        </div>

        {/* Search Form */}
        <form onSubmit={testApi} className="flex gap-3 mb-10">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter movie title, e.g., Inception"
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-5 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
            required
          />
          <button
            type="submit"
            disabled={loading || !title.trim()}
            className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-xl transition-colors min-w-[140px] flex justify-center items-center"
          >
            {loading ? (
              <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              'Test OMDb'
            )}
          </button>
        </form>

        {/* Results Area */}
        <div className="bg-[#111] border border-white/10 rounded-2xl p-6 min-h-[300px] flex flex-col justify-center">
          
          {!result && !loading && (
            <div className="text-center text-gray-500">
              Submit a title to test the API integration.
            </div>
          )}

          {loading && (
            <div className="text-center text-cyan-400 animate-pulse">
              Calling secure server route...
            </div>
          )}

          {/* Error Display */}
          {result?.error && !loading && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-5 text-center">
              <span className="text-red-400 font-semibold text-lg block mb-2">Error Occurred</span>
              <span className="text-red-300">{result.error}</span>
            </div>
          )}

          {/* Success Display */}
          {result?.data && !loading && (
            <div className="flex flex-col sm:flex-row gap-6">
              {result.data.Poster && result.data.Poster !== 'N/A' ? (
                <div className="relative w-48 h-72 shrink-0 rounded-xl overflow-hidden shadow-2xl mx-auto sm:mx-0 border border-white/10">
                  {/* Note: We use standard img here just for the raw test page to avoid SafeImage dependency issues during simple testing, though Image is fine since we updated next.config.ts */}
                  <Image 
                    src={result.data.Poster} 
                    alt={result.data.Title} 
                    fill 
                    className="object-cover"
                    unoptimized 
                  />
                </div>
              ) : (
                <div className="w-48 h-72 shrink-0 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-gray-500 mx-auto sm:mx-0">
                  No Poster
                </div>
              )}

              <div className="flex-1">
                <h2 className="text-2xl font-bold text-white mb-1">{result.data.Title}</h2>
                <div className="text-cyan-400 font-medium mb-4">{result.data.Year}</div>
                
                <div className="flex items-center gap-2 bg-yellow-500/10 text-yellow-400 w-max px-3 py-1.5 rounded-lg mb-6 border border-yellow-500/20">
                  <span className="font-bold">IMDb:</span>
                  <span>{result.data.imdbRating}/10</span>
                </div>

                <h3 className="text-gray-400 text-sm font-semibold mb-2 uppercase tracking-wider">Plot Summary</h3>
                <p className="text-gray-300 leading-relaxed">
                  {result.data.Plot}
                </p>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
