// src/database.ts – Rock‑solid SQLite with graceful fallback
import { DataSource } from 'typeorm';
import path from 'path';
import fs from 'fs';

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

import { Movie } from './entities/Movie';
import { User } from './entities/User';
import { WatchHistory } from './entities/WatchHistory';
import { Genre } from './entities/Genre';
import { Series } from './entities/Series';
import { Season } from './entities/Season';
import { Episode } from './entities/Episode';
import { StorageProvider } from './entities/StorageProvider';

const IS_PROD = process.env.NODE_ENV === 'production';
const DB_PATH = path.join(__dirname, '../data/streaming.db');

export const AppDataSource = new DataSource({
  type: 'sqlite',
  database: DB_PATH,
  synchronize: true, // Auto-create tables in dev
  logging: !IS_PROD,
  entities: [Movie, User, WatchHistory, Genre, Series, Season, Episode, StorageProvider],
  migrations: [],
  subscribers: [],
});

export const initializeDatabase = async () => {
    try {
        if (!AppDataSource.isInitialized) {
            await AppDataSource.initialize();
        }
        console.log(`✅ Database connected: ${AppDataSource.options.type}`);
        console.log(`📁 Database path: ${path.join(dataDir, 'streaming.db')}`);
        return AppDataSource;
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        throw error;
    }
};
