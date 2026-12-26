import { describe, expect, it } from "vitest";
import { handleVote, resolveVote } from "../src/engine/day";
import { playerView, publicJournal } from "../src/engine/view";
import { newGame, startGame } from "../src/engine/engine";
import { beginDayFromDawn, finishNight, openCurrentNightStep, handleNightChoose } from "../src/engine/night";
import { applyDeal, createLobbyState } from "../src/engine/setup";
import { buildJournalFeed, journalPeriod, periodLabel } from "../src/lib/journalPhase";
import type { JournalEntry } from "../src/engine/types";

function seats(count = 7) {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `P${i + 1}`,
    isBot: true,
  }));
}

describe("journal phase metadata", () => {
  it("records night, day, and phase on setup and public log entries", () => {
    const game = startGame(createLobbyState({ discussionSeconds: 30, voteSeconds: 10, nominationSeconds: 30, teensyville: false }), seats());
    const player = game.players[0]!;
    const journal = game.journals[player.id] ?? [];

    expect(journal[0]?.phase).toBe("lobby");
    expect(journal[0]?.private).toBe(true);
    expect(journal.some((entry) => entry.text === "Night 1 begins." && entry.phase === "night" && !entry.private)).toBe(true);
    expect(game.publicLog.some((entry) => entry.phase === "lobby" || entry.phase === "night")).toBe(true);
    expect(game.publicLog.every((entry) => entry.phase)).toBe(true);
  });

  it("stamps dawn announcements as dawn so they group with the following day", () => {
    const game = startGame(createLobbyState({ discussionSeconds: 30, voteSeconds: 10, nominationSeconds: 30, teensyville: false }), seats());
    game.nightActions.deathsTonight = [];
    finishNight(game);

    const player = game.players[0]!;
    const dawnEntry = (game.journals[player.id] ?? []).find((entry) => entry.text === "No one died in the night.");
    expect(dawnEntry?.phase).toBe("dawn");
    expect(dawnEntry?.private).toBe(false);
    expect(game.publicLog.at(-1)?.phase).toBe("dawn");

    beginDayFromDawn(game);
    expect(game.dayNumber).toBe(1);
    expect((game.journals[player.id] ?? []).some((entry) => entry.text === "Day 1 discussion begins." && entry.phase === "discussion")).toBe(true);
  });
});

describe("journal period grouping", () => {
  it("derives Night and Day labels from stored metadata", () => {
    expect(periodLabel(journalPeriod({ night: 0, day: 0, phase: "lobby" }))).toBe("Setup");
    expect(periodLabel(journalPeriod({ night: 1, day: 0, phase: "night" }))).toBe("Night 1");
    expect(periodLabel(journalPeriod({ night: 1, day: 0, phase: "dawn" }))).toBe("Day 1");
    expect(periodLabel(journalPeriod({ night: 2, day: 1, phase: "dawn" }))).toBe("Day 2");
    expect(periodLabel(journalPeriod({ night: 2, day: 2, phase: "nominations" }))).toBe("Day 2");
  });

  it("falls back cleanly when older entries lack phase metadata", () => {
    expect(periodLabel(journalPeriod({ night: 1, day: 0, text: "You checked Alice and Bob." }))).toBe("Night 1");
    expect(periodLabel(journalPeriod({ night: 1, day: 0, text: "No one died in the night." }))).toBe("Day 1");
    expect(periodLabel(journalPeriod({ night: 2, day: 2, text: "Alice nominates Bob." }))).toBe("Day 2");
  });

  it("inserts phase dividers and groups consecutive private or public bubbles", () => {
    const entries: JournalEntry[] = [
      { id: "1", night: 0, day: 0, phase: "lobby", text: "You are the Chef.", private: true },
      { id: "2", night: 1, day: 0, phase: "night", text: "You learn 1.", private: true },
      { id: "3", night: 1, day: 0, phase: "night", text: "You checked Alice.", private: true },
      { id: "4", night: 1, day: 0, phase: "dawn", text: "No one died in the night.", private: false },
    ];

    const items = buildJournalFeed(entries);
    expect(items.filter((item) => item.type === "divider").map((item) => periodLabel(item.period))).toEqual([
      "Setup",
      "Night 1",
      "Day 1",
    ]);

    const nightGroup = items.find((item) => item.type === "group" && item.group.period.kind === "night");
    expect(nightGroup?.type === "group" && nightGroup.group.entries).toHaveLength(2);
  });
});

describe("player journal history", () => {
  function gameWithHumans() {
    const game = newGame(undefined, 42);
    applyDeal(game, seats().map((seat) => ({ ...seat, isBot: false })));
    game.phase = "night";
    game.nightNumber = 1;
    for (const p of game.players) {
      p.role = p.believedRole = "soldier";
      game.journals[p.id] = [];
    }
    return game;
  }

  it("keeps the exact Washerwoman clue once and each Spy snapshot private across nights", () => {
    const game = gameWithHumans();
    const spy = game.players[0]!;
    const washer = game.players[1]!;
    const other = game.players[2]!;
    spy.role = spy.believedRole = "spy";
    washer.role = washer.believedRole = "washerwoman";
    washer.poisoned = true;
    other.role = "drunk";
    game.redHerringId = other.id;
    game.nightWaves = [["spy", "washerwoman"]];
    openCurrentNightStep(game);
    const clue = game.nightPrompts[washer.id]!.infoLines![0]!;
    const journal = (id: string) => playerView(game, id).you.journal;
    expect(journal(washer.id).map((e) => e.text)).toEqual([`Washerwoman: ${clue}`]);
    expect(journal(spy.id).some((e) => e.text.includes("believes Soldier, drunk, red herring"))).toBe(true);

    washer.poisoned = false;
    game.nightNumber++;
    game.nightWaves = [["spy"]];
    openCurrentNightStep(game);
    spy.alive = false;
    const rows = journal(spy.id).filter((e) => e.text.startsWith("Seat "));
    expect(rows).toHaveLength(2 * game.players.length);
    expect(rows.every((e) => e.private)).toBe(true);
    expect(rows.filter((e) => e.text.includes("poisoned")).map((e) => e.night)).toEqual([1]);
    expect(journal(other.id)).toEqual([]);
    expect(publicJournal(game)).toEqual([]);
  });

  it("retains both chosen targets and the follow-up result after the prompt closes", () => {
    const game = gameWithHumans();
    const actor = game.players[0]!;
    actor.role = actor.believedRole = "fortuneteller";
    game.nightWaves = [["fortuneTeller"]];
    openCurrentNightStep(game);
    const targets = game.players.slice(1, 3);
    handleNightChoose(game, actor.id, targets.map((p) => p.id));
    const result = game.nightPrompts[actor.id]!.infoLines![0]!;
    finishNight(game);
    expect(game.journals[actor.id]!.filter((e) => e.private).map((e) => e.text)).toEqual([
      `You checked ${targets.map((p) => p.name).join(" and ")}.`,
      `Fortune Teller: ${result}`,
    ]);
  });

  it("mirrors every public vote result once and keeps the personal ballot private", () => {
    const game = gameWithHumans();
    game.phase = "voting";
    const [a, b] = game.players;
    game.currentNomination = { nominatorId: a!.id, nomineeId: b!.id, votes: {}, endsAt: 0 };
    handleVote(game, a!.id, true);
    handleVote(game, b!.id, false);
    resolveVote(game);
    expect(game.publicLog[0]!.text).toContain(`Yes: ${a!.name}. No: ${b!.name}.`);
    for (const p of game.players) {
      const entries = game.journals[p.id]!;
      expect(entries.filter((e) => !e.private).map((e) => e.text)).toEqual(game.publicLog.map((e) => e.text));
      expect(entries.filter((e) => e.private)).toHaveLength(p === a || p === b ? 1 : 0);
    }
  });
});
