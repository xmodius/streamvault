import axios from 'axios';
import { db } from '../db';
import { tmdbSync } from './tmdbSync';

export class NasService {
  private static instance: NasService;
  private nasIp: string = process.env.NAS_IP || '';
  private nasUser: string = process.env.NAS_USER || '';
  private nasPass: string = process.env.NAS_PASS || '';

  private constructor() {}

  public static getInstance(): NasService {
    if (!NasService.instance) {
      NasService.instance = new NasService();
    }
    return NasService.instance;
  }

  /**
   * Scans a directory on the NAS for media files.
   * Uses WebDAV PROPFIND to list files.
   */
  public async scanDirectory(path: string = '/media/movies'): Promise<string[]> {
    if (!this.nasIp) throw new Error('NAS_IP not configured in .env');

    console.log(`[NasService] Scanning ${path} on ${this.nasIp}...`);

    try {
      // Basic WebDAV PROPFIND request using axios
      const url = `http://${this.nasIp}:8080${path}`; // UGREEN often uses 8080 for WebDAV
      const response = await axios({
        method: 'PROPFIND',
        url,
        auth: {
          username: this.nasUser,
          password: this.nasPass
        },
        headers: {
          'Depth': '1',
          'Content-Type': 'text/xml'
        }
      });

      // Simple parsing of WebDAV XML (we'd usually use a library, but this is a fallback)
      // For now, we'll assume the user might use a more direct API or we'll suggest installing 'webdav'
      const files: string[] = [];
      const matches = response.data.match(/<D:href>([^<]+)<\/D:href>/g);
      if (matches) {
        matches.forEach((m: string) => {
          const href = m.replace(/<\/?D:href>/g, '');
          if (href.endsWith('.mp4') || href.endsWith('.mkv') || href.endsWith('.avi')) {
            files.push(decodeURIComponent(href));
          }
        });
      }

      return files;
    } catch (err: any) {
      console.error('[NasService] Scan failed:', err.message);
      throw err;
    }
  }

  /**
   * Syncs discovered files with the database and TMDb
   */
  public async syncWithDatabase(files: string[]) {
    for (const filePath of files) {
      const fileName = filePath.split('/').pop() || '';
      const title = fileName.replace(/\.[^/.]+$/, "").replace(/[._]/g, ' ');

      console.log(`[NasService] Syncing: ${title}`);

      // Check if already exists
      const existing = await db.query('SELECT id FROM movies WHERE file_path = $1', [filePath]);
      if (existing.rowCount > 0) continue;

      // Use tmdbSync to fetch metadata
      try {
        await (tmdbSync as any).syncMovieByTitle(title, filePath);
      } catch (err) {
        console.error(`[NasService] Failed to sync metadata for ${title}:`, err);
      }
    }
  }
}

export const nasService = NasService.getInstance();
