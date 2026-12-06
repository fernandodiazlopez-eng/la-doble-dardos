import React from 'react';
import { OFFICIAL_BOARD_ORDER } from '../engine/dartsEngine';
import { BoardRing, DartTarget, DartThrow } from '../types/darts';

interface DartboardSVGProps {
  selectedTarget: DartTarget | null;
  currentTurnDarts: DartThrow[];
  disabled?: boolean;
  onSelectNumber: (
    target: Exclude<DartTarget, 0 | 25>,
    singleRingHint: 'SINGLE_INNER' | 'SINGLE_OUTER'
  ) => void;
  onSelectBull: () => void;
}

const R_INNER_BULL = 15;
const R_OUTER_BULL = 33;
const R_TRIPLE_INNER = 95;
const R_TRIPLE_OUTER = 117;
const R_DOUBLE_INNER = 155;
const R_DOUBLE_OUTER = 178;
const R_NUMBER_RING = 208;
const R_BOARD_EDGE = 237;

const SECTOR_ANGLE = (Math.PI * 2) / 20;

function polarToCartesian(r: number, angleRad: number): { x: number; y: number } {
  return {
    x: r * Math.cos(angleRad),
    y: r * Math.sin(angleRad),
  };
}

function describeAnnularSector(
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number
): string {
  const p1 = polarToCartesian(outerR, startAngle);
  const p2 = polarToCartesian(outerR, endAngle);
  const p3 = polarToCartesian(innerR, endAngle);
  const p4 = polarToCartesian(innerR, startAngle);

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function getDartLandingCoordinates(
  dart: DartThrow,
  dartIndex: number
): { x: number; y: number } {
  const spreadAngles = [-0.088, 0, 0.088];
  const spreadRadii = [-3.5, 2.5, -1];
  const angleSpread = spreadAngles[dartIndex % 3];
  const radialSpread = spreadRadii[dartIndex % 3];

  if (dart.ring === 'MISS' || dart.target === 0) {
    const missAngles = [Math.PI * 0.72, Math.PI * 0.28, Math.PI * 0.86];
    const r = 191 + (dartIndex % 2) * 5;
    return polarToCartesian(r, missAngles[dartIndex % 3]);
  }

  if (dart.ring === 'INNER_BULL') {
    const bullAngles = [-Math.PI / 3, Math.PI / 3, Math.PI];
    const r = dartIndex === 0 ? 3 : 7.5;
    return polarToCartesian(r, bullAngles[dartIndex % 3]);
  }

  if (dart.ring === 'OUTER_BULL') {
    const outerBullAngles = [-Math.PI * 0.65, Math.PI * 0.15, Math.PI * 0.8];
    const r = 23 + (dartIndex % 2) * 2;
    return polarToCartesian(r, outerBullAngles[dartIndex % 3]);
  }

  const sectorIdx = OFFICIAL_BOARD_ORDER.indexOf(dart.target);
  const baseAngle = -Math.PI / 2 + (sectorIdx >= 0 ? sectorIdx : 0) * SECTOR_ANGLE;
  const angle = baseAngle + angleSpread;

  let baseRadius = 136;
  switch (dart.ring as BoardRing) {
    case 'SINGLE_INNER':
      baseRadius = 64 + radialSpread * 2.2;
      break;
    case 'TRIPLE':
      baseRadius = (R_TRIPLE_INNER + R_TRIPLE_OUTER) / 2 + radialSpread * 0.6;
      break;
    case 'SINGLE_OUTER':
      baseRadius = 136 + radialSpread * 2;
      break;
    case 'DOUBLE':
      baseRadius = (R_DOUBLE_INNER + R_DOUBLE_OUTER) / 2 + radialSpread * 0.6;
      break;
    default:
      baseRadius = 136;
  }

  return polarToCartesian(baseRadius, angle);
}

export const DartboardSVG: React.FC<DartboardSVGProps> = ({
  selectedTarget,
  currentTurnDarts,
  disabled = false,
  onSelectNumber,
  onSelectBull,
}) => {
  const handleSectorActivate = (
    target: Exclude<DartTarget, 0 | 25>,
    hint: 'SINGLE_INNER' | 'SINGLE_OUTER'
  ) => {
    if (disabled) return;
    onSelectNumber(target, hint);
  };

  const handleBullActivate = () => {
    if (disabled) return;
    onSelectBull();
  };

  return (
    <div className="relative w-full h-full min-h-0 flex items-center justify-center select-none">
      <svg
        viewBox="-240 -240 480 480"
        className="w-full h-full max-w-full max-h-full aspect-square block touch-manipulation drop-shadow-[0_8px_18px_rgba(9,37,26,0.28)]"
        role="group"
        aria-label="Diana reglamentaria interactiva"
      >
        <defs><linearGradient id="tungsten"><stop stopColor="#566064"/><stop offset=".38" stopColor="#f4f4e9"/><stop offset=".68" stopColor="#9babad"/><stop offset="1" stopColor="#40494a"/></linearGradient></defs>
        <circle cx={0} cy={0} r={R_BOARD_EDGE + 2} fill="#09241A" />
        <circle
          cx={0}
          cy={0}
          r={R_BOARD_EDGE - 1}
          fill="#0F261D"
          stroke="#9C7836"
          strokeWidth="2.2"
        />

        <circle
          cx={0}
          cy={0}
          r={R_DOUBLE_OUTER + 2}
          fill="none"
          stroke="#B8A988"
          strokeWidth="1"
          opacity="0.65"
        />

        {OFFICIAL_BOARD_ORDER.map((num, index) => {
          const centerAngle = -Math.PI / 2 + index * SECTOR_ANGLE;
          const startAngle = centerAngle - SECTOR_ANGLE / 2;
          const endAngle = centerAngle + SECTOR_ANGLE / 2;
          const isEven = index % 2 === 0;
          const targetNum = num as Exclude<DartTarget, 0 | 25>;
          const isSelected = selectedTarget === targetNum;

          const singleFill = isEven ? '#13221C' : '#EFE6D1';
          const ringFill = isEven ? '#D33A25' : '#114A34';
          const numPos = polarToCartesian(R_NUMBER_RING, centerAngle);

          return (
            <g key={num}>
              <path
                d={describeAnnularSector(R_DOUBLE_OUTER, R_BOARD_EDGE - 2, startAngle, endAngle)}
                fill={isSelected ? 'rgba(211, 58, 37, 0.4)' : 'transparent'}
                className={
                  disabled
                    ? 'cursor-default'
                    : 'cursor-pointer active:fill-[rgba(244,239,226,0.18)]'
                }
                role="button"
                tabIndex={disabled ? -1 : 0}
                aria-label={`Número ${num}`}
                onClick={() => handleSectorActivate(targetNum, 'SINGLE_OUTER')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSectorActivate(targetNum, 'SINGLE_OUTER');
                  }
                }}
              />

              <path
                d={describeAnnularSector(R_OUTER_BULL, R_TRIPLE_INNER, startAngle, endAngle)}
                fill={singleFill}
                stroke="#C4B697"
                strokeWidth="1.15"
                className={disabled ? 'cursor-default' : 'cursor-pointer active:brightness-125'}
                onClick={() => handleSectorActivate(targetNum, 'SINGLE_INNER')}
              />

              <path
                d={describeAnnularSector(R_TRIPLE_INNER, R_TRIPLE_OUTER, startAngle, endAngle)}
                fill={ringFill}
                stroke="#C4B697"
                strokeWidth="1.15"
                className={disabled ? 'cursor-default' : 'cursor-pointer active:brightness-125'}
                onClick={() => handleSectorActivate(targetNum, 'SINGLE_OUTER')}
              />

              <path
                d={describeAnnularSector(R_TRIPLE_OUTER, R_DOUBLE_INNER, startAngle, endAngle)}
                fill={singleFill}
                stroke="#C4B697"
                strokeWidth="1.15"
                className={disabled ? 'cursor-default' : 'cursor-pointer active:brightness-125'}
                onClick={() => handleSectorActivate(targetNum, 'SINGLE_OUTER')}
              />

              <path
                d={describeAnnularSector(R_DOUBLE_INNER, R_DOUBLE_OUTER, startAngle, endAngle)}
                fill={ringFill}
                stroke="#C4B697"
                strokeWidth="1.15"
                className={disabled ? 'cursor-default' : 'cursor-pointer active:brightness-125'}
                onClick={() => handleSectorActivate(targetNum, 'SINGLE_OUTER')}
              />

              {isSelected && (
                <path
                  d={describeAnnularSector(R_OUTER_BULL, R_DOUBLE_OUTER, startAngle, endAngle)}
                  fill="rgba(244, 239, 226, 0.25)"
                  stroke="#FAF6EC"
                  strokeWidth="2.6"
                  pointerEvents="none"
                />
              )}

              <text
                x={numPos.x}
                y={numPos.y}
                textAnchor="middle"
                dominantBaseline="central"
                fill={isSelected ? '#FAF6EC' : '#EFE6D1'}
                fontFamily="Barlow Condensed, sans-serif"
                fontWeight={isSelected ? '800' : '700'}
                fontSize={isSelected ? '31' : '28'}
                letterSpacing="0.01em"
                className="pointer-events-none select-none"
              >
                {num}
              </text>
            </g>
          );
        })}

        <circle
          cx={0}
          cy={0}
          r={R_OUTER_BULL}
          fill="#114A34"
          stroke="#C4B697"
          strokeWidth="1.35"
          className={disabled ? 'cursor-default' : 'cursor-pointer active:brightness-125'}
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-label="Centro 25 o 50"
          onClick={handleBullActivate}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleBullActivate();
            }
          }}
        />

        <circle
          cx={0}
          cy={0}
          r={R_INNER_BULL}
          fill="#D33A25"
          stroke="#C4B697"
          strokeWidth="1.35"
          className={disabled ? 'cursor-default' : 'cursor-pointer active:brightness-125'}
          onClick={handleBullActivate}
        />

        {selectedTarget === 25 && (
          <circle
            cx={0}
            cy={0}
            r={R_OUTER_BULL + 2.5}
            fill="rgba(244, 239, 226, 0.24)"
            stroke="#FAF6EC"
            strokeWidth="2.8"
            pointerEvents="none"
          />
        )}

        <g pointerEvents="none">
          {currentTurnDarts.map((dart, idx) => {
            const { x, y } = getDartLandingCoordinates(dart, idx);
            return (
              <g key={dart.id} transform={`translate(${x.toFixed(2)}, ${y.toFixed(2)})`}>
                <g className="animate-dart-stick">
                  <g transform={`rotate(${32 + idx * 6})`}>
                    <path d="M0 0 L-1.1 -12 L1.1 -12 Z" fill="#cad2d4" stroke="#354146" strokeWidth=".45"/>
                    <path d="M-1 -10 Q-3.6 -12 -3 -20 L-2 -28 L2 -28 L3 -20 Q3.6 -12 1 -10Z" fill="url(#tungsten)" stroke="#273539" strokeWidth=".65"/>
                    {[-14,-17,-20,-23,-26].map(y => <path key={y} d={`M-2.2 ${y} h4.4`} stroke="#495352" strokeWidth=".9"/>)}
                    <path d="M0 -27 L0 -47" stroke="#272d2c" strokeWidth="2.7"/>
                    <path d="M0 -33 L-7 -41 Q-8 -44 -5 -52 L0 -48 Z" fill="#b13d25" stroke="#53261c" strokeWidth=".8"/>
                    <path d="M0 -33 L7 -42 Q8 -45 5 -52 L0 -48 Z" fill="#f07744" stroke="#783521" strokeWidth=".8"/>
                    <path d="M0 -33 L-1.5 -44 L0 -53 L1.5 -46Z" fill="#ffe1aa"/>
                  </g>
                </g>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
};
