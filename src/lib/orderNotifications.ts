const SOUND_PREF_KEY = 'eljoker_admin_sound_enabled';

let sharedAudioCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

export function unlockOrderAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

export function loadSoundEnabledPref(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(SOUND_PREF_KEY);
    if (saved === null) return true;
    return saved === '1';
  } catch {
    return true;
  }
}

export function saveSoundEnabledPref(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

/**
 * Plays a pleasant, unmistakable three-note bell chime using the Web Audio API.
 * Returns true if audio playback was scheduled successfully.
 */
export function playNewOrderChime(): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;
  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const notes = [
      { freq: 587.33, start: 0, duration: 0.24, gain: 0.16 }, // D5
      { freq: 880.0, start: 0.14, duration: 0.28, gain: 0.18 }, // A5
      { freq: 1174.66, start: 0.3, duration: 0.45, gain: 0.15 }, // D6
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      amp.gain.setValueAtTime(0.0001, now + note.start);
      amp.gain.exponentialRampToValueAtTime(note.gain, now + note.start + 0.02);
      amp.gain.exponentialRampToValueAtTime(
        0.0001,
        now + note.start + note.duration
      );

      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.duration + 0.02);
    }

    // Subtle vibration on supported mobile devices
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([120, 60, 120]);
    }
    return true;
  } catch {
    return false;
  }
}

export type BrowserNotifPermission =
  | 'granted'
  | 'denied'
  | 'default'
  | 'unsupported';

export function getBrowserNotifPermission(): BrowserNotifPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission as BrowserNotifPermission;
}

export async function requestBrowserNotifPermission(): Promise<BrowserNotifPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const res = await Notification.requestPermission();
    return res as BrowserNotifPermission;
  } catch {
    return getBrowserNotifPermission();
  }
}

export function showNewOrderBrowserNotification(info: {
  orderCode: string;
  customerName: string;
  productName: string;
  brandName: string;
  onFocus?: () => void;
}): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    const notif = new Notification(`طلب جديد — ${info.brandName}`, {
      body: `${info.orderCode} · ${info.customerName} (${info.productName})`,
      tag: `new-order-${info.orderCode}`,
    });
    notif.onclick = () => {
      window.focus();
      info.onFocus?.();
      notif.close();
    };
  } catch {
    // Ignore restricted notification environments
  }
}
