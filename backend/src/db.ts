// src/db.ts — SQLite-compatible query wrapper for pg-style code
import { AppDataSource } from './database';

type QueryResult = {
  rows: any[];
  rowCount: number;
};

type Client = {
  query(sql: string, params?: any[]): Promise<QueryResult>;
  release(): void;
};

function normalizeSQL(sql: string): string {
  let s = sql;

  // json_agg(json_build_object(...)) → json_group_array(json_object(...))
  s = s.replace(/json_agg\s*\(\s*json_build_object\s*\(/gi, 'json_group_array(json_object(');

  // array_agg(...) → json_group_array(...)
  s = s.replace(/\barray_agg\s*\(/gi, 'json_group_array(');

  // Remove FILTER (WHERE ...) clauses
  s = s.replace(/\s+FILTER\s*\([^)]+\)/gi, '');

  // Remove NULLS LAST / NULLS FIRST
  s = s.replace(/\s+NULLS\s+(LAST|FIRST)/gi, '');

  // Remove PostgreSQL type casts (::type, ::type[])
  s = s.replace(/::[a-zA-Z_]+(\[\])?/g, '');

  // ILIKE → LIKE (SQLite LIKE is case-insensitive for ASCII)
  s = s.replace(/\bILIKE\b/g, 'LIKE');

  // NOW() → datetime('now')
  s = s.replace(/\bNOW\s*\(\s*\)/gi, "datetime('now')");

  return s;
}

function adaptQuery(sql: string, params?: any[]): { sql: string; params: any[] } {
  let adaptedSql = normalizeSQL(sql);

  if (!params || params.length === 0) {
    return { sql: adaptedSql, params: [] };
  }

  const consumedIndices = new Set<number>();

  // Pass 1: Expand = ANY($N) where param is an array → IN ('v1','v2',...)
  adaptedSql = adaptedSql.replace(/=\s*ANY\s*\(\s*\$(\d+)\s*\)/gi, (_, n) => {
    const idx = parseInt(n, 10) - 1;
    if (idx >= 0 && idx < params.length && Array.isArray(params[idx])) {
      consumedIndices.add(idx);
      const quoted = (params[idx] as any[])
        .map((v: any) => `'${String(v).replace(/'/g, "''")}'`)
        .join(', ');
      return `IN (${quoted})`;
    }
    return `= ANY(?)`;
  });

  // Pass 2: Replace remaining $N → ?, collecting params in appearance order
  // This correctly handles parameters used multiple times (e.g. $1 in LIKE $1 OR LIKE $1)
  const outParams: any[] = [];
  adaptedSql = adaptedSql.replace(/\$(\d+)/g, (_, n) => {
    const idx = parseInt(n, 10) - 1;
    if (idx >= 0 && idx < params.length && !consumedIndices.has(idx)) {
      outParams.push(params[idx]);
    }
    return '?';
  });

  return { sql: adaptedSql, params: outParams };
}

// Remove RETURNING clause — SQLite doesn't support it in queryRunner.query
function stripReturning(sql: string): string {
  const idx = sql.toUpperCase().lastIndexOf('RETURNING');
  if (idx === -1) return sql;
  return sql.substring(0, idx).trimEnd();
}

async function runQuery(sql: string, params?: any[]): Promise<QueryResult> {
  const { sql: adaptedSql, params: adaptedParams } = adaptQuery(sql, params);
  const cleanSql = stripReturning(adaptedSql);

  let rawResult: any;
  try {
    rawResult = await AppDataSource.query(cleanSql, adaptedParams);
  } catch (err: any) {
    console.error('[db] Query error:', err.message);
    console.error('[db] SQL:', cleanSql);
    throw err;
  }

  const rows = (Array.isArray(rawResult) ? rawResult : []).map((row: any) => {
    const parsed: any = {};
    for (const [key, value] of Object.entries(row)) {
      // Parse JSON-string columns returned by json_group_array
      if (typeof value === 'string' && value.startsWith('[') && value.endsWith(']')) {
        try {
          parsed[key] = JSON.parse(value);
        } catch {
          parsed[key] = value;
        }
      } else {
        parsed[key] = value;
      }
    }
    return parsed;
  });
  return { rows, rowCount: rows.length };
}

export const db = {
  async query(sql: string, params?: any[]): Promise<QueryResult> {
    return runQuery(sql, params);
  },

  async getClient(): Promise<Client> {
    const queryRunner = AppDataSource.createQueryRunner();

    return {
      async query(sql: string, params?: any[]): Promise<QueryResult> {
        const upper = sql.trim().toUpperCase();
        if (upper === 'BEGIN') {
          await queryRunner.startTransaction();
          return { rows: [], rowCount: 0 };
        }
        if (upper === 'COMMIT') {
          await queryRunner.commitTransaction();
          return { rows: [], rowCount: 0 };
        }
        if (upper === 'ROLLBACK') {
          await queryRunner.rollbackTransaction();
          return { rows: [], rowCount: 0 };
        }

        const { sql: adaptedSql, params: adaptedParams } = adaptQuery(sql, params);
        const cleanSql = stripReturning(adaptedSql);
        let rawResult = await queryRunner.query(cleanSql, adaptedParams);
        const rows = (Array.isArray(rawResult) ? rawResult : []).map((row: any) => {
          const parsed: any = {};
          for (const [key, value] of Object.entries(row)) {
            if (typeof value === 'string' && value.startsWith('[') && value.endsWith(']')) {
              try { parsed[key] = JSON.parse(value); } catch { parsed[key] = value; }
            } else {
              parsed[key] = value;
            }
          }
          return parsed;
        });
        return { rows, rowCount: rows.length };
      },

      release() {
        queryRunner.release();
      }
    };
  }
};
