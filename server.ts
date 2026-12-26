import dotenv from 'dotenv';
import express, {type Request, type Response} from 'express';
import {GoogleGenAI} from '@google/genai';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Audio TTS requires v1beta on @google/genai (module-scope singleton)
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Bounded memory + disk cache so repeated alerts play instantaneously across restarts
const MAX_CACHE_ENTRIES = 40;
const DISK_CACHE_DIR = path.resolve(__dirname, '.cache', 'khmer-tts');
const ttsCache = new Map<string, string>();

// Circuit breaker for Free Tier daily/minute rate limits (avoids spamming 429 errors)
let ttsCooldownUntilMs = 0;
let loggedCooldownNotice = false;

function getCacheFilePath(key: string): string {
  const hash = crypto.createHash('sha256').update(key).digest('hex').slice(0, 24);
  return path.join(DISK_CACHE_DIR, `${hash}.wav`);
}

function getCachedAudio(key: string): string | undefined {
  const memHit = ttsCache.get(key);
  if (memHit) {
    ttsCache.delete(key);
    ttsCache.set(key, memHit);
    return memHit;
  }

  try {
    const filePath = getCacheFilePath(key);
    if (fs.existsSync(filePath)) {
      const base64 = fs.readFileSync(filePath).toString('base64');
      if (base64) {
        setCachedAudio(key, base64, false);
        return base64;
      }
    }
  } catch {
    // Ignore disk cache read errors
  }

  return undefined;
}

function setCachedAudio(key: string, base64Data: string, persist = true): void {
  if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey) ttsCache.delete(oldestKey);
  }
  ttsCache.set(key, base64Data);

  if (!persist) return;
  try {
    fs.mkdirSync(DISK_CACHE_DIR, {recursive: true});
    fs.writeFileSync(getCacheFilePath(key), Buffer.from(base64Data, 'base64'));
  } catch {
    // Ignore disk cache write errors
  }
}

function parseRetrySeconds(message: string): number {
  const hours = Number(message.match(/(\d+)\s*h/i)?.[1] ?? 0);
  const mins = Number(message.match(/(\d+)\s*m/i)?.[1] ?? 0);
  const secs = Number(message.match(/(\d+)\s*s/i)?.[1] ?? 0);
  const parsed = hours * 3600 + mins * 60 + secs;
  // Cap cooldown at 30 minutes so tier upgrades recover automatically without long locks
  if (parsed > 0) return Math.min(parsed, 1800);
  return 600;
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  app.post('/api/tts/khmer', async (req: Request, res: Response) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const styleKind = req.body?.style === 'urgent' ? 'urgent' : 'clear';

    if (!rawText) {
      res.status(400).json({error: 'សូមបញ្ចូលអត្ថបទសម្រាប់អានជាសំឡេងខ្មែរ។'});
      return;
    }

    if (rawText.length > 260) {
      res.status(400).json({error: 'អត្ថបទវែងពេក (អតិបរមា 260 តួអក្សរ)។'});
      return;
    }

    const cacheKey = `${styleKind}::${rawText}`;
    const cached = getCachedAudio(cacheKey);
    if (cached) {
      res.json({audioBase64: cached, mimeType: 'audio/wav', cached: true});
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.json({
        audioBase64: null,
        fallback: true,
        rateLimited: false,
        reason: 'missing_api_key',
      });
      return;
    }

    // Return clean HTTP 200 fallback immediately during active rate-limit cooldown
    if (Date.now() < ttsCooldownUntilMs) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((ttsCooldownUntilMs - Date.now()) / 1000)
      );
      res.json({
        audioBase64: null,
        fallback: true,
        rateLimited: true,
        retryAfterSeconds,
      });
      return;
    }

    try {
      const stylePrompt =
        styleKind === 'urgent'
          ? 'Clear, urgent, firm Cambodian Khmer road safety voice alert for drivers. Speak naturally and briskly in Khmer.'
          : 'Clear, calm, friendly Cambodian Khmer GPS navigation voice assistant. Speak naturally in Khmer.';

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: rawText,
            annotations: [
              {
                type: 'speech_metadata',
                style: stylePrompt,
              },
            ],
          },
        ],
        response_format: {type: 'audio'},
        generation_config: {
          speech_config: [
            {
              language: 'km-KH',
              voice: 'Kore',
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.json({
          audioBase64: null,
          fallback: true,
          rateLimited: false,
          reason: 'empty_audio',
        });
        return;
      }

      loggedCooldownNotice = false;
      setCachedAudio(cacheKey, audio.data);
      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
        cached: false,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'TTS generation failed';
      const isRateLimited =
        message.includes('429') ||
        message.includes('RESOURCE_EXHAUSTED') ||
        message.toLowerCase().includes('rate limit');

      if (isRateLimited) {
        const retrySeconds = parseRetrySeconds(message);
        ttsCooldownUntilMs = Date.now() + retrySeconds * 1000;
        if (!loggedCooldownNotice) {
          loggedCooldownNotice = true;
          console.warn(
            `Khmer TTS quota reached; using client voice fallback for ~${retrySeconds}s.`
          );
        }
        res.json({
          audioBase64: null,
          fallback: true,
          rateLimited: true,
          retryAfterSeconds: retrySeconds,
        });
        return;
      }

      console.warn('Khmer TTS unavailable, using client voice fallback:', message);
      res.json({
        audioBase64: null,
        fallback: true,
        rateLimited: false,
        reason: 'tts_unavailable',
      });
    }
  });

  if (!isProduction) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

void startServer();
