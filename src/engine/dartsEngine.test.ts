import assert from 'node:assert/strict';
import test from 'node:test';
import {
  OFFICIAL_BOARD_ORDER,
  advanceTurn,
  applyDartThrow,
  computeMatchStats,
  createInitialGameState,
  getCheckoutSuggestion,
  undoLastAction,
} from './dartsEngine.ts';
import { CRICKET_TARGETS, GameConfig } from '../types/darts.ts';

function makeSoloConfig(mode: '301' | '501' | 'CRICKET', doubleOut = true): GameConfig {
  return {
    mode,
    doubleOut,
    participantMode: 'INDIVIDUAL',
    teams: [
      { id: 't1', name: 'Ana', members: [{ id: 'm1', name: 'Ana' }] },
      { id: 't2', name: 'Luis', members: [{ id: 'm2', name: 'Luis' }] },
    ],
  };
}

test('Orden oficial de la diana reglamentaria', () => {
  assert.deepEqual(
    [...OFFICIAL_BOARD_ORDER],
    [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
  );
  assert.equal(OFFICIAL_BOARD_ORDER.length, 20);
});

test('X01 301 con cierre doble: bust restaura puntuación de inicio de turno', () => {
  let state = createInitialGameState(makeSoloConfig('301', true));

  // Turn 1 Ana: 60 + 60 + 60 = 180 -> 121 remaining
  state = applyDartThrow(state, { target: 20, multiplier: 3 });
  state = applyDartThrow(state, { target: 20, multiplier: 3 });
  state = applyDartThrow(state, { target: 20, multiplier: 3 });
  assert.equal(state.teams[0].score, 121);
  assert.equal(state.currentTurn.turnEnded, true);
  state = advanceTurn(state);

  // Turn 1 Luis: 3 misses
  state = applyDartThrow(state, { target: 0, multiplier: 1 });
  state = applyDartThrow(state, { target: 0, multiplier: 1 });
  state = applyDartThrow(state, { target: 0, multiplier: 1 });
  state = advanceTurn(state);

  // Turn 2 Ana starts at 121.
  // Dart 1: T20 (60) -> 61
  state = applyDartThrow(state, { target: 20, multiplier: 3 });
  assert.equal(state.teams[0].score, 61);
  // Dart 2: T20 (60) -> candidate 1 -> BUST in Double Out! Must restore 121!
  state = applyDartThrow(state, { target: 20, multiplier: 3 });
  assert.equal(state.currentTurn.busted, true);
  assert.equal(state.currentTurn.turnEnded, true);
  assert.equal(state.teams[0].score, 121);
});

test('X01 301 con cierre doble: llegar a 0 sin doble es busto; con doble o 50 gana', () => {
  let state = createInitialGameState(makeSoloConfig('301', true));

  // Reduce Ana to 40: 301 - 180 = 121 -> next turn 121 - 81 (T19 + 24? Let's do T20 + 20 + 1? No, T20(60)+21)
  state = applyDartThrow(state, { target: 20, multiplier: 3 }); // 241
  state = applyDartThrow(state, { target: 20, multiplier: 3 }); // 181
  state = applyDartThrow(state, { target: 20, multiplier: 3 }); // 121
  state = advanceTurn(state);
  state = advanceTurn(state); // Luis skips

  state = applyDartThrow(state, { target: 20, multiplier: 3 }); // 61
  state = applyDartThrow(state, { target: 11, multiplier: 1 }); // 50!
  // Finishing on 50 (Doble Centro) is a valid double out!
  state = applyDartThrow(state, { target: 25, multiplier: 2 });
  assert.equal(state.status, 'FINISHED');
  assert.equal(state.winnerTeamId, 't1');
  assert.equal(state.teams[0].score, 0);

  // Undo the winning 50, then throw 25 + 25 (single bull, not double) -> Bust on 2nd 25!
  state = undoLastAction(state);
  assert.equal(state.status, 'PLAYING');
  assert.equal(state.teams[0].score, 50);

  // If throwing 50 with single 25 twice? Wait, only 1 dart left in that turn (dart 3), so test 25 -> 25 remaining
  state = applyDartThrow(state, { target: 25, multiplier: 1 }); // 25 remaining
  assert.equal(state.teams[0].score, 25);
  state = advanceTurn(state);
  state = advanceTurn(state);
  // Ana at 25: single 25 -> 0 without double -> BUST! Restores 25
  state = applyDartThrow(state, { target: 25, multiplier: 1 });
  assert.equal(state.currentTurn.busted, true);
  assert.equal(state.teams[0].score, 25);
});

test('X01 501 sin cierre doble (Straight Out): cerrar con simple gana', () => {
  let state = createInitialGameState(makeSoloConfig('501', false));
  // Bring Ana down fast: 180 + 180 + 141
  state = applyDartThrow(state, { target: 20, multiplier: 3 });
  state = applyDartThrow(state, { target: 20, multiplier: 3 });
  state = applyDartThrow(state, { target: 20, multiplier: 3 }); // 321
  state = advanceTurn(state);
  state = advanceTurn(state);

  state = applyDartThrow(state, { target: 20, multiplier: 3 });
  state = applyDartThrow(state, { target: 20, multiplier: 3 });
  state = applyDartThrow(state, { target: 20, multiplier: 3 }); // 141
  state = advanceTurn(state);
  state = advanceTurn(state);

  state = applyDartThrow(state, { target: 20, multiplier: 3 }); // 81
  state = applyDartThrow(state, { target: 20, multiplier: 3 }); // 21
  state = applyDartThrow(state, { target: 20, multiplier: 1 }); // 1
  assert.equal(state.teams[0].score, 1); // 1 is NOT bust in straight out!
  state = advanceTurn(state);
  state = advanceTurn(state);

  // Finish on Single 1
  state = applyDartThrow(state, { target: 1, multiplier: 1 });
  assert.equal(state.status, 'FINISHED');
  assert.equal(state.teams[0].score, 0);
});

test('Cricket clásico: 3 marcas, sobrantes puntúan solo si rival abierto, ganar cerrando todo con >= puntos', () => {
  let state = createInitialGameState(makeSoloConfig('CRICKET'));

  // Ana hits T20 (3 marks, closes 20, 0 pts), then T20 (3 overflow marks * 20 = 60 pts because Luis has 20 open)
  state = applyDartThrow(state, { target: 20, multiplier: 3 });
  assert.equal(state.teams[0].cricketMarks[20], 3);
  assert.equal(state.teams[0].score, 0);

  state = applyDartThrow(state, { target: 20, multiplier: 3 });
  assert.equal(state.teams[0].score, 60);

  // Non-cricket number (14) adds nothing
  state = applyDartThrow(state, { target: 14, multiplier: 3 });
  assert.equal(state.teams[0].score, 60);
  state = advanceTurn(state);

  // Luis closes 20 with T20, then hits 20 again -> 20 is now closed for BOTH, so 0 points!
  state = applyDartThrow(state, { target: 20, multiplier: 3 });
  state = applyDartThrow(state, { target: 20, multiplier: 3 });
  assert.equal(state.teams[1].cricketMarks[20], 3);
  assert.equal(state.teams[1].score, 0);

  // Luis hits T19 (closes 19), then next turn hits T19 for 57, then T19 for 57 -> 114 pts (ahead of Ana's 60)
  state = applyDartThrow(state, { target: 19, multiplier: 3 });
  state = advanceTurn(state);
  state = advanceTurn(state); // Ana skips

  state = applyDartThrow(state, { target: 19, multiplier: 3 }); // 57
  state = applyDartThrow(state, { target: 19, multiplier: 3 }); // 114
  assert.equal(state.teams[1].score, 114);
  state = advanceTurn(state);

  // Ana closes 19, 18, 17, 16, 15, Bull (still behind 60 vs 114 -> MUST NOT WIN YET!)
  state = applyDartThrow(state, { target: 19, multiplier: 3 });
  state = applyDartThrow(state, { target: 18, multiplier: 3 });
  state = applyDartThrow(state, { target: 17, multiplier: 3 });
  state = advanceTurn(state);
  state = advanceTurn(state); // Luis skips

  state = applyDartThrow(state, { target: 16, multiplier: 3 });
  state = applyDartThrow(state, { target: 15, multiplier: 3 });
  state = applyDartThrow(state, { target: 25, multiplier: 2 }); // 2 marks on bull
  state = advanceTurn(state);
  state = advanceTurn(state); // Luis skips

  // Ana hits single 25 -> closes all 7 targets! Score is 60 < 114 -> NOT finished yet!
  state = applyDartThrow(state, { target: 25, multiplier: 1 });
  assert.equal(
    CRICKET_TARGETS.every((t) => state.teams[0].cricketMarks[t] === 3),
    true
  );
  assert.equal(state.status, 'PLAYING');

  // Ana hits 50 (2 marks on Bull, which Luis still has open!) -> +50 pts -> 110 < 114 (still playing)
  state = applyDartThrow(state, { target: 25, multiplier: 2 });
  assert.equal(state.teams[0].score, 110);
  assert.equal(state.status, 'PLAYING');

  // Ana hits 25 (1 mark on Bull) -> +25 pts -> 135 >= 114 -> WINS IMMEDIATELY!
  state = applyDartThrow(state, { target: 25, multiplier: 1 });
  assert.equal(state.teams[0].score, 135);
  assert.equal(state.status, 'FINISHED');
  assert.equal(state.winnerTeamId, 't1');
});

test('Equipos con miembros rotativos, marcador compartido y deshacer entre turnos', () => {
  const teamConfig: GameConfig = {
    mode: '301',
    doubleOut: true,
    participantMode: 'TEAMS',
    teams: [
      {
        id: 'eqA',
        name: 'Los Verdes',
        members: [
          { id: 'a1', name: 'Carlos' },
          { id: 'a2', name: 'Elena' },
        ],
      },
      {
        id: 'eqB',
        name: 'Los Rojos',
        members: [
          { id: 'b1', name: 'Marco' },
          { id: 'b2', name: 'Sofía' },
          { id: 'b3', name: 'Hugo' },
        ],
      },
    ],
  };

  let state = createInitialGameState(teamConfig);
  assert.equal(state.currentTurn.memberName, 'Carlos');
  state = applyDartThrow(state, { target: 20, multiplier: 1 }); // 281
  state = applyDartThrow(state, { target: 20, multiplier: 1 }); // 261
  state = applyDartThrow(state, { target: 20, multiplier: 1 }); // 241
  state = advanceTurn(state);

  assert.equal(state.activeTeamIndex, 1);
  assert.equal(state.currentTurn.memberName, 'Marco');
  state = applyDartThrow(state, { target: 19, multiplier: 1 });
  state = advanceTurn(state);

  // Back to Los Verdes -> Elena throws with shared score 241!
  assert.equal(state.activeTeamIndex, 0);
  assert.equal(state.currentTurn.memberName, 'Elena');
  assert.equal(state.teams[0].score, 241);

  // Undo across turn boundary back to Marco's turn!
  state = undoLastAction(state);
  assert.equal(state.activeTeamIndex, 1);
  assert.equal(state.currentTurn.memberName, 'Marco');
  assert.equal(state.currentTurn.darts.length, 1);
  assert.equal(state.teams[1].score, 282);

  // Undo Marco's dart, then undo turn back to Carlos with his 3 darts intact!
  state = undoLastAction(state);
  assert.equal(state.currentTurn.darts.length, 0);
  assert.equal(state.teams[1].score, 301);

  state = undoLastAction(state);
  assert.equal(state.activeTeamIndex, 0);
  assert.equal(state.currentTurn.memberName, 'Carlos');
  assert.equal(state.currentTurn.darts.length, 3);
  assert.equal(state.teams[0].score, 241);

  const stats = computeMatchStats(state);
  assert.equal(stats[0].dartsThrown, 3);
  assert.equal(stats[0].members[0].totalPoints, 60);
});

test('Sugerencias de cierre X01', () => {
  assert.deepEqual(getCheckoutSuggestion(170, 3, true), ['T20', 'T20', '50']);
  assert.deepEqual(getCheckoutSuggestion(40, 1, true), ['D20']);
  assert.equal(getCheckoutSuggestion(169, 3, true), null);
  assert.equal(getCheckoutSuggestion(99, 2, true), null);
  assert.deepEqual(getCheckoutSuggestion(50, 1, true), ['50']);
});
