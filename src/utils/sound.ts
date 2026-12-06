export type Impact = 'single' | 'double' | 'triple' | 'bull' | 'perfect' | 'win' | 'miss' | 'bust';

const clips = new Map<Impact, HTMLAudioElement>();
let playing: HTMLAudioElement | undefined;

export function prepareSounds() {
  if (clips.size) return;
  for (const kind of ['single','double','triple','bull','perfect','win','miss','bust'] as const) {
    const clip = new Audio('/audio/' + kind + '.wav');
    clip.preload = 'auto';
    clip.load();
    clips.set(kind, clip);
  }
}

export function playDartImpactSound(enabled: boolean, kind: Impact) {
  if (!enabled) return;
  prepareSounds();
  const clip = clips.get(kind)!;
  playing?.pause();
  playing = clip;
  clip.currentTime = 0;
  void clip.play().catch(() => {});
}
