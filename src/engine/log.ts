import { makeId } from "./ids";
import type { GameState, Phase } from "./types";

export function addPublicLog(state: GameState, text: string): void {
  state.publicLog.push({
    id: makeId("p"),
    night: state.nightNumber,
    day: state.dayNumber,
    text,
  });
}

export function addJournal(
  state: GameState,
  playerId: string,
  text: string,
  isPrivate = true,
  phase: Phase = state.phase,
): void {
  const list = state.journals[playerId] ?? [];
  list.push({
    id: makeId("j"),
    night: state.nightNumber,
    day: state.dayNumber,
    phase,
    text,
    private: isPrivate,
  });
  state.journals[playerId] = list;
}

export function addJournalAll(state: GameState, text: string): void {
  for (const player of state.players) {
    addJournal(state, player.id, text, false);
  }
}
