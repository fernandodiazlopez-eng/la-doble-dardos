import { OFFICIAL_BOARD_ORDER } from './dartsEngine';
import type { DartThrow } from '../types/darts';

// The immutable throw ID seeds each sample so redraw, reload and undo preserve the pose.
export function dartPose(dart: Pick<DartThrow, 'id' | 'ring' | 'target' | 'poseVersion'>) {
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
  const index = OFFICIAL_BOARD_ORDER.indexOf(dart.target);
  const sectorWidth = Math.PI / 10;
  const sectorCentre = -Math.PI / 2 + index * sectorWidth;

  // Preserve coordinates already shown on older boards and saved heat maps.
  if (!dart.poseVersion) {
    const radius = Math.sqrt(inner*inner + sample()*(outer*outer-inner*inner));
    const angle = index < 0 ? sample()*2*Math.PI : sectorCentre + (sample()-.5)*.95*sectorWidth;
    return {x: radius*Math.cos(angle), y: radius*Math.sin(angle), rotation: sample()*360};
  }

  // A triangular spread favours the intended line while leaving room for outliers.
  const centred = () => sample() - sample();
  const radius = dart.ring === 'INNER_BULL'
    ? outer * Math.abs(centred())
    : (inner + outer) / 2 + centred() * (outer - inner) * 0.42;
  const angle = index < 0
    ? sample() * 2 * Math.PI
    : sectorCentre + centred() * sectorWidth * 0.40;
  const rotation = 22 + centred() * 14;
  return {x: radius*Math.cos(angle), y: radius*Math.sin(angle), rotation};
}
