// =========================================================================
// Web Audio API Ringtone Generator (Zero external assets, 100% reliable)
// =========================================================================

let audioCtx: AudioContext | null = null;
let ringInterval: NodeJS.Timeout | null = null;
let isRinging = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  return audioCtx;
}

/**
 * Plays a single modern, gentle dual-frequency phone chime.
 */
function playChimePair(ctx: AudioContext, gainNode: GainNode) {
  const now = ctx.currentTime;

  // Tone 1: 523.25 Hz (C5) + 659.25 Hz (E5)
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const toneGain = ctx.createGain();

  osc1.type = "sine";
  osc2.type = "sine";
  osc1.frequency.setValueAtTime(523.25, now);
  osc2.frequency.setValueAtTime(659.25, now);

  toneGain.gain.setValueAtTime(0.01, now);
  toneGain.gain.exponentialRampToValueAtTime(0.3, now + 0.05);
  toneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

  osc1.connect(toneGain);
  osc2.connect(toneGain);
  toneGain.connect(gainNode);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + 0.55);
  osc2.stop(now + 0.55);

  // Tone 2 (0.6s later): 659.25 Hz (E5) + 783.99 Hz (G5)
  const osc3 = ctx.createOscillator();
  const osc4 = ctx.createOscillator();
  const toneGain2 = ctx.createGain();

  osc3.type = "sine";
  osc4.type = "sine";
  osc3.frequency.setValueAtTime(659.25, now + 0.6);
  osc4.frequency.setValueAtTime(783.99, now + 0.6);

  toneGain2.gain.setValueAtTime(0.01, now + 0.6);
  toneGain2.gain.exponentialRampToValueAtTime(0.32, now + 0.65);
  toneGain2.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

  osc3.connect(toneGain2);
  osc4.connect(toneGain2);
  toneGain2.connect(gainNode);

  osc3.start(now + 0.6);
  osc4.start(now + 0.6);
  osc3.stop(now + 1.25);
  osc4.stop(now + 1.25);
}

/**
 * Starts continuous ringtone loop until stopRingtone() is called.
 */
export async function startRingtone(): Promise<void> {
  if (isRinging) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
  } catch (err) {
    console.warn("[Ringtone] Audio context resume error (waiting for user gesture):", err);
    return;
  }

  isRinging = true;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.7, ctx.currentTime);
  masterGain.connect(ctx.destination);

  // Play immediately
  playChimePair(ctx, masterGain);

  // Repeat every 3 seconds
  ringInterval = setInterval(() => {
    if (!isRinging || !ctx || ctx.state !== "running") return;
    playChimePair(ctx, masterGain);
  }, 3000);
}

/**
 * Stops the ringtone immediately.
 */
export function stopRingtone(): void {
  isRinging = false;
  if (ringInterval) {
    clearInterval(ringInterval);
    ringInterval = null;
  }
}
