import 'reflect-metadata';
import { AppDataSource } from './src/database';

async function debug() {
    await AppDataSource.initialize();
    const res = await AppDataSource.query("SELECT * FROM movie_genres");
    console.log(JSON.stringify(res, null, 2));
    process.exit(0);
}

debug();
