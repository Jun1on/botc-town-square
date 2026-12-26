import { makeId } from "./ids";
import type { GameState, NightPrompt, Phase, PublicLogKind } from "./types";

export function addPublicLog(
  state: GameState,
  text: string,
  kind?: PublicLogKind,
  phase: Phase = state.phase,
): void {
  state.publicLog.push({
    id: makeId("p"),
    night: state.nightNumber,
    day: state.dayNumber,
    phase,
    text,
    kind,
  });
  for (const player of state.players) {
    addJournal(state, player.id, text, false, phase);
  }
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

// Save exactly what was shown. Recomputing a clue can change it or reveal impairment.
export function setNightPrompt(state: GameState, playerId: string, prompt: NightPrompt): void {
  state.nightPrompts[playerId] = prompt;
  const { evilInfo, infoLines, grimoire, title } = prompt;
  if (evilInfo) {
    const minions = evilInfo.minionNames?.join(", ") || "none";
    addJournal(state, playerId, evilInfo.bluffs
      ? `Your Minions: ${minions}. Bluffs: ${evilInfo.bluffs.join(", ")}.`
      : `You are evil. The Demon is ${evilInfo.demonName ?? "unknown"}. Fellow Minions: ${minions}.`);
  }

  // Promotions are already recorded when the role changes, even if the game ends.
  const step = state.nightWaveSteps?.[playerId];
  if (infoLines?.length && step !== "starPass" && step !== "scarletWoman") {
    const label = step === "savant" ? "Savant (1 true, 1 false)" : title;
    addJournal(state, playerId, `${label}: ${infoLines.join(" / ")}`);
  }

  if (grimoire) {
    addJournal(state, playerId, `${title} · Grimoire`);
    for (const seat of grimoire) {
      const details = [
        seat.roleName,
        seat.alignment,
        seat.alive ? "alive" : "dead",
        seat.believedRole !== seat.role && `believes ${seat.believedRoleName}`,
        seat.isDrunk && "drunk",
        seat.poisoned && "poisoned",
        seat.isRedHerring && "red herring",
      ].filter(Boolean);
      addJournal(state, playerId, `Seat ${seat.seat + 1} · ${seat.name}: ${details.join(", ")}.`);
    }
  }
}

// Preserve the public ballots as submitted, without exposing hidden vote modifiers.
export function ballotSummary(state: GameState, votes: Record<string, boolean>): string {
  const names = (vote: boolean | undefined) =>
    state.players.filter((p) => votes[p.id] === vote).map((p) => p.name).join(", ") || "none";
  return `Yes: ${names(true)}. No: ${names(false)}. No ballot: ${names(undefined)}.`;
}
