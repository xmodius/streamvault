import axios from 'axios';
import fs from 'fs';
import path from 'path';
import os from 'os';

const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';

/**
 * Generate WebVTT subtitles from an audio/video file using OpenAI Whisper.
 * @param filePath - Local path to the audio/video file
 * @param language - Optional BCP-47 language code (e.g. 'en', 'ar', 'fr')
 * @returns WebVTT subtitle string
 */
export async function generateSubtitles(
  filePath: string,
  language?: string
): Promise<string> {
  if (!OPENAI_API_KEY || OPENAI_API_KEY.includes('REPLACE')) {
    throw new Error(
      'OPENAI_API_KEY not configured. Add your key to backend/.env'
    );
  }

  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  const FormData = (await import('form-data')).default;
  const form = new FormData();

  form.append('file', fs.createReadStream(filePath));
  form.append('model', 'whisper-1');
  form.append('response_format', 'vtt');

  if (language) {
    form.append('language', language);
  }

  const response = await axios.post(
    'https://api.openai.com/v1/audio/transcriptions',
    form,
    {
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        ...form.getHeaders(),
      },
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
    }
  );

  return response.data; // WebVTT content as string
}

/**
 * Generate subtitles and save them as a .vtt file next to the source.
 * @returns Path to the saved .vtt file
 */
export async function generateAndSaveSubtitles(
  filePath: string,
  language?: string
): Promise<string> {
  const vttContent = await generateSubtitles(filePath, language);

  const baseName = path.basename(filePath, path.extname(filePath));
  const outputDir = path.dirname(filePath);
  const langSuffix = language ? `.${language}` : '';
  const vttPath = path.join(outputDir, `${baseName}${langSuffix}.vtt`);

  fs.writeFileSync(vttPath, vttContent, 'utf-8');
  console.log(`[Whisper] Subtitles saved to: ${vttPath}`);

  return vttPath;
}
