import { AppDataSource } from '../database';

/**
 * Utility wrapper for database queries
 * Uses the fallback-enabled AppDataSource under the hood.
 */
export const db = {
  async query<T = any>(text: string, params?: any[]) {
    const start = Date.now();
    try {
      let queryText = text;
      const isSqlite = AppDataSource.options.type === 'sqlite';
      
      // Convert PostgreSQL $1, $2, ... to SQLite ? placeholders
      if (isSqlite && params && params.length > 0) {
        queryText = text.replace(/\$(\d+)/g, '?');
        
        // Handle ILIKE (Postgres specific) -> LIKE (SQLite)
        queryText = queryText.replace(/ILIKE/gi, 'LIKE');
        
        // Handle type casts (Postgres specific)
        queryText = queryText.replace(/::[a-zA-Z]+/g, '');

        // Handle standard full-text search syntax if needed (optional, simplified)
        if (queryText.includes('to_tsvector')) {
           console.warn('[DB] Full-text search (tsvector) not supported in SQLite. Using simplified LIKE.');
           queryText = queryText.replace(/to_tsvector\([^)]+\)\s*@@\s*websearch_to_tsquery\([^,]+,\s*([?$]\d+|\?)\)/gi, 'title LIKE ? OR description LIKE ?');
           // Duplicate params if we split it
           if (params.length === 1) {
             params = [`%${params[0]}%`, `%${params[0]}%`];
           }
        }

        // Handle json_agg/json_build_object -> json_group_array/json_object
        queryText = queryText.replace(/json_agg\(json_build_object\(([^)]+)\)\)/gi, 'json_group_array(json_object($1))');
        queryText = queryText.replace(/FILTER\s*\(WHERE\s+[^)]+\)/gi, ''); // SQLite doesn't support FILTER on aggregates
      }

      let res = await AppDataSource.query(queryText, params);
      const duration = Date.now() - start;
      console.log(`[DB] Executed query in ${duration}ms: ${queryText.slice(0, 50)}...`);

      // Transform results if they contain 'genres' as a string or malformed objects
      if (Array.isArray(res)) {
        res.forEach(row => {
          if (row && typeof row.genres === 'string') {
            try {
              row.genres = JSON.parse(row.genres);
            } catch {
              row.genres = [];
            }
          }
          if (row && Array.isArray(row.genres)) {
            const originalCount = row.genres.length;
            row.genres = row.genres.filter((g: any) => 
              g && typeof g === 'object' && g.id !== null && g.name !== null && g.id !== undefined
            );
            if (row.genres.length !== originalCount) {
              console.log(`[DB] Cleaned up ${originalCount - row.genres.length} null genres for row ${row.id || 'unknown'}`);
            }
            // If empty after filter, make it []
            if (row.genres.length === 0) row.genres = [];
          } else if (row && (row.genres === null || row.genres === undefined)) {
            row.genres = [];
          }
        });
      }

      // TypeORM raw query returns just the rows array, pg-pool returns { rows: [], rowCount: n }
      return { 
        rows: Array.isArray(res) ? res : (res ? [res] : []),
        rowCount: Array.isArray(res) ? res.length : (res ? 1 : 0)
      } as any;
    } catch (err) {
      console.error('[DB] Query Error:', err);
      throw err;
    }
  },
  async getClient() {
    return {
      query: this.query.bind(this),
      release: () => {}
    };
  },
};

export default AppDataSource;
