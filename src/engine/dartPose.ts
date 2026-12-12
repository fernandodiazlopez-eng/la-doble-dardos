import { OFFICIAL_BOARD_ORDER } from './dartsEngine';
import type { DartThrow } from '../types/darts';

// The immutable throw ID seeds each sample so redraw, reload and undo preserve the pose.
export function dartPose(dart: Pick<DartThrow, 'id' | 'ring' | 'target'>) {
  let seed = 2166136261;
  for (const char of dart.id) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  function sample() {
    seed = (seed + 0x6d2b79f5) | 0;
    let bits = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    bits ^= bits + Math.imul(bits ^ (bits >>> 7), 61 | bits);
    return ((bits ^ (bits >>> 14)) >>> 0) / 4294967296;
  }
  const limits = {MISS:[181,200], INNER_BULL:[0,14], OUTER_BULL:[16,32],
    SINGLE_INNER:[34,94], TRIPLE:[96,116], SINGLE_OUTER:[118,154], DOUBLE:[156,177]}[dart.ring];
  const [inner, outer] = limits;
  const radius = Math.sqrt(inner*inner + sample()*(outer*outer-inner*inner));
  const index = OFFICIAL_BOARD_ORDER.indexOf(dart.target);
  const angle = index < 0 ? sample()*2*Math.PI : -Math.PI/2 + (index + (sample()-.5)*.95)*Math.PI/10;
  return {x: radius*Math.cos(angle), y: radius*Math.sin(angle), rotation: sample()*360};
}
