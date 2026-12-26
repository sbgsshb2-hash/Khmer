import {
  buildKhmerVoiceMessage,
  buildKhmerVoiceSpeechText,
  type KhmerVoiceAlertKind,
} from './trafficLogic';

export interface VoiceAlertCallbacks {
  onStart?: (message: string) => void;
  onEnd?: () => void;
  onError?: (errorMessage: string) => void;
}

let lastAlertTimeMs = 0;
let activeAudio: HTMLAudioElement | null = null;
const clientAudioCache = new Map<string, string>();
const COOLDOWN_STORAGE_KEY = 'khmer_road_tts_cooldown_until_v1';
let clientCooldownUntilMs = readStoredCooldown();

function readStoredCooldown(): number {
  try {
    const raw = window.localStorage.getItem(COOLDOWN_STORAGE_KEY);
    const val = raw ? Number(raw) : 0;
    return Number.isFinite(val) && val > Date.now() ? val : 0;
  } catch {
    return 0;
  }
}

function setStoredCooldown(untilMs: number): void {
  clientCooldownUntilMs = untilMs;
  try {
    if (untilMs > Date.now()) {
      window.localStorage.setItem(COOLDOWN_STORAGE_KEY, String(untilMs));
    } else {
      window.localStorage.removeItem(COOLDOWN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Plays a crisp, instant caution chime via Web Audio API so drivers hear
 * immediate feedback (0ms latency) before the spoken Khmer voice begins.
 */
function playCautionChime(urgent: boolean): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext})
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = urgent ? 'triangle' : 'sine';

    if (urgent) {
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(660, ctx.currentTime + 0.12);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.24);
      gain.gain.setValueAtTime(0.11, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.38);
      osc.start();
      osc.stop(ctx.currentTime + 0.39);
    } else {
      osc.frequency.setValueAtTime(640, ctx.currentTime);
      osc.frequency.setValueAtTime(780, ctx.currentTime + 0.11);
      gain.gain.setValueAtTime(0.07, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.26);
      osc.start();
      osc.stop(ctx.currentTime + 0.27);
    }

    osc.onended = () => {
      void ctx.close();
    };
  } catch {
    // AudioContext may be blocked before a user gesture
  }
}

function tryBrowserKhmerSpeechFallback(
  text: string,
  callbacks?: VoiceAlertCallbacks
): boolean {
  try {
    if (!('speechSynthesis' in window)) return false;
    const voices = window.speechSynthesis.getVoices();
    const khmerVoice = voices.find(v =>
      v.lang.toLowerCase().startsWith('km')
    );
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'km-KH';
    if (khmerVoice) utterance.voice = khmerVoice;
    utterance.rate = 0.98;
    utterance.volume = 0.95;
    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = () => callbacks?.onEnd?.();
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopActiveKhmerVoice(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  try {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }
}

/**
 * Displays rich live Khmer road safety text while speaking concise reusable
 * cached Khmer voice clips via /api/tts/khmer. When daily TTS quota is reached,
 * seamlessly falls back to the instant chime and browser speechSynthesis.
 */
export async function speakKhmerRoadAlert(params: {
  kind: KhmerVoiceAlertKind;
  limitKmh: number;
  currentKmh?: number;
  distanceMeters?: number;
  destinationName?: string;
  force?: boolean;
  callbacks?: VoiceAlertCallbacks;
}): Promise<void> {
  const {
    kind,
    limitKmh,
    currentKmh,
    distanceMeters,
    destinationName,
    force = false,
    callbacks,
  } = params;

  const now = Date.now();
  const minCooldownMs = kind === 'overspeed' ? 6500 : 8000;
  if (!force && now - lastAlertTimeMs < minCooldownMs) {
    return;
  }
  lastAlertTimeMs = now;

  // Full live text for on-screen Khmer subtitle banner
  const displayText = buildKhmerVoiceMessage({
    kind,
    limitKmh,
    currentKmh,
    distanceMeters,
    destinationName,
  });
  // Reusable concise text for TTS audio cache (stays inside Free Tier daily quota)
  const speechText = buildKhmerVoiceSpeechText(kind);
  const isUrgent = kind === 'overspeed' || kind === 'restricted';
  const style = isUrgent ? 'urgent' : 'clear';
  const cacheKey = `${style}::${speechText}`;

  playCautionChime(isUrgent);
  callbacks?.onStart?.(displayText);

  // Stop any overlapping previous alert clip
  stopActiveKhmerVoice();

  // Check client cache first
  const cachedUrl = clientAudioCache.get(cacheKey);
  if (cachedUrl) {
    const audio = new Audio(cachedUrl);
    activeAudio = audio;
    audio.volume = 1;
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      callbacks?.onEnd?.();
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      callbacks?.onEnd?.();
    };
    try {
      await audio.play();
      return;
    } catch {
      const usedFallback = tryBrowserKhmerSpeechFallback(speechText, callbacks);
      if (!usedFallback) callbacks?.onEnd?.();
      return;
    }
  }

  // If server TTS is currently cooling down after hitting Free Tier quota, skip fetch cleanly
  if (Date.now() < clientCooldownUntilMs) {
    const usedFallback = tryBrowserKhmerSpeechFallback(speechText, callbacks);
    if (kind === 'test') {
      callbacks?.onError?.(
        'កូតាសំឡេងខ្មែរប្រចាំថ្ងៃពេញហើយ — កំពុងប្រើសំឡេងបម្រុងលើឧបករណ៍។'
      );
    }
    if (!usedFallback) callbacks?.onEnd?.();
    return;
  }

  try {
    const response = await fetch('/api/tts/khmer', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({text: speechText, style}),
    });

    if (!response.ok) {
      throw new Error('fallback_needed');
    }

    const data = (await response.json()) as {
      audioBase64?: string | null;
      mimeType?: string;
      fallback?: boolean;
      rateLimited?: boolean;
      retryAfterSeconds?: number;
    };

    if (data.fallback || !data.audioBase64) {
      if (data.rateLimited) {
        const retrySec = Math.min(Math.max(data.retryAfterSeconds ?? 600, 60), 1800);
        setStoredCooldown(Date.now() + retrySec * 1000);
        if (kind === 'test') {
          callbacks?.onError?.(
            'កូតាសំឡេងខ្មែរប្រចាំថ្ងៃពេញហើយ — កំពុងប្រើសំឡេងបម្រុងលើឧបករណ៍។'
          );
        }
      }
      const usedFallback = tryBrowserKhmerSpeechFallback(speechText, callbacks);
      if (!usedFallback) callbacks?.onEnd?.();
      return;
    }

    const binary = atob(data.audioBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], {type: data.mimeType || 'audio/wav'});
    const audioUrl = URL.createObjectURL(blob);

    if (clientAudioCache.size >= 30) {
      const firstKey = clientAudioCache.keys().next().value;
      if (firstKey) {
        const oldUrl = clientAudioCache.get(firstKey);
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        clientAudioCache.delete(firstKey);
      }
    }
    clientAudioCache.set(cacheKey, audioUrl);

    const audio = new Audio(audioUrl);
    activeAudio = audio;
    audio.volume = 1;
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      callbacks?.onEnd?.();
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      callbacks?.onEnd?.();
    };

    await audio.play();
  } catch {
    const usedFallback = tryBrowserKhmerSpeechFallback(speechText, callbacks);
    if (!usedFallback) {
      callbacks?.onEnd?.();
    }
  }
}
