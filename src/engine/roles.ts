import type { Alignment, RoleDef, RoleId, RoleType } from "./types";

export const ROLES: Record<RoleId, RoleDef> = {
  washerwoman: {
    id: "washerwoman",
    name: "Washerwoman",
    type: "townsfolk",
    alignment: "good",
    ability: "You start knowing that 1 of 2 players is a particular Townsfolk.",
  },
  librarian: {
    id: "librarian",
    name: "Librarian",
    type: "townsfolk",
    alignment: "good",
    ability:
      "You start knowing that 1 of 2 players is a particular Outsider. (Or that zero are in play.)",
  },
  investigator: {
    id: "investigator",
    name: "Investigator",
    type: "townsfolk",
    alignment: "good",
    ability: "You start knowing that 1 of 2 players is a particular Minion.",
  },
  chef: {
    id: "chef",
    name: "Chef",
    type: "townsfolk",
    alignment: "good",
    ability: "You start knowing how many pairs of evil players there are.",
  },
  empath: {
    id: "empath",
    name: "Empath",
    type: "townsfolk",
    alignment: "good",
    ability: "Each night, you learn how many of your 2 alive neighbours are evil.",
  },
  fortuneteller: {
    id: "fortuneteller",
    name: "Fortune Teller",
    type: "townsfolk",
    alignment: "good",
    ability:
      "Each night, choose 2 players: you learn if either is a Demon. There is a good player that registers as a Demon to you.",
  },
  undertaker: {
    id: "undertaker",
    name: "Undertaker",
    type: "townsfolk",
    alignment: "good",
    ability: "Each night*, you learn which character died by execution today.",
  },
  monk: {
    id: "monk",
    name: "Monk",
    type: "townsfolk",
    alignment: "good",
    ability:
      "Each night*, choose a player (not yourself): they are safe from the Demon tonight.",
  },
  ravenkeeper: {
    id: "ravenkeeper",
    name: "Ravenkeeper",
    type: "townsfolk",
    alignment: "good",
    ability:
      "If you die at night, you are woken to choose a player: you learn their character.",
  },
  virgin: {
    id: "virgin",
    name: "Virgin",
    type: "townsfolk",
    alignment: "good",
    ability:
      "The 1st time you are nominated, if the nominator is a Townsfolk, they are executed immediately.",
  },
  slayer: {
    id: "slayer",
    name: "Slayer",
    type: "townsfolk",
    alignment: "good",
    ability:
      "Once per game, during the day, publicly choose a player: if they are the Demon, they die.",
  },
  soldier: {
    id: "soldier",
    name: "Soldier",
    type: "townsfolk",
    alignment: "good",
    ability: "You are safe from the Demon.",
  },
  mayor: {
    id: "mayor",
    name: "Mayor",
    type: "townsfolk",
    alignment: "good",
    ability:
      "If only 3 players live & no execution occurs, your team wins. If you die at night, another player might die instead.",
  },
  butler: {
    id: "butler",
    name: "Butler",
    type: "outsider",
    alignment: "good",
    ability:
      "Each night, choose a player (not yourself): tomorrow, you may only vote if they are voting too.",
  },
  drunk: {
    id: "drunk",
    name: "Drunk",
    type: "outsider",
    alignment: "good",
    ability:
      "You do not know you are the Drunk. You think you are a Townsfolk character, but you are not.",
  },
  recluse: {
    id: "recluse",
    name: "Recluse",
    type: "outsider",
    alignment: "good",
    ability: "You might register as evil & as a Minion or Demon, even if dead.",
  },
  saint: {
    id: "saint",
    name: "Saint",
    type: "outsider",
    alignment: "good",
    ability: "If you die by execution, your team loses.",
  },
  poisoner: {
    id: "poisoner",
    name: "Poisoner",
    type: "minion",
    alignment: "evil",
    ability: "Each night, choose a player: they are poisoned tonight and tomorrow day.",
  },
  spy: {
    id: "spy",
    name: "Spy",
    type: "minion",
    alignment: "evil",
    ability:
      "Each night, you see the Grimoire. You might register as good & as a Townsfolk or Outsider, even if dead.",
  },
  scarletwoman: {
    id: "scarletwoman",
    name: "Scarlet Woman",
    type: "minion",
    alignment: "evil",
    ability:
      "If there are 5 or more players alive & the Demon dies, you become the Demon.",
  },
  baron: {
    id: "baron",
    name: "Baron",
    type: "minion",
    alignment: "evil",
    ability: "There are extra Outsiders in play. [+2 Outsiders]",
  },
  imp: {
    id: "imp",
    name: "Imp",
    type: "demon",
    alignment: "evil",
    ability:
      "Each night*, choose a player: they die. If you kill yourself this way, a Minion becomes the Imp.",
  },
};

export const ALL_ROLE_IDS = Object.keys(ROLES) as RoleId[];

export const TOWNSFOLK_IDS = ALL_ROLE_IDS.filter((id) => ROLES[id].type === "townsfolk");
export const OUTSIDER_IDS = ALL_ROLE_IDS.filter((id) => ROLES[id].type === "outsider");
export const MINION_IDS = ALL_ROLE_IDS.filter((id) => ROLES[id].type === "minion");
export const DEMON_IDS = ALL_ROLE_IDS.filter((id) => ROLES[id].type === "demon");
export const GOOD_ROLE_IDS = ALL_ROLE_IDS.filter((id) => ROLES[id].alignment === "good");

export const DISTRIBUTION: Record<
  number,
  { townsfolk: number; outsiders: number; minions: number; demons: number }
> = {
  5: { townsfolk: 3, outsiders: 0, minions: 1, demons: 1 },
  6: { townsfolk: 3, outsiders: 1, minions: 1, demons: 1 },
  7: { townsfolk: 5, outsiders: 0, minions: 1, demons: 1 },
  8: { townsfolk: 5, outsiders: 1, minions: 1, demons: 1 },
  9: { townsfolk: 5, outsiders: 2, minions: 1, demons: 1 },
  10: { townsfolk: 7, outsiders: 0, minions: 2, demons: 1 },
  11: { townsfolk: 7, outsiders: 1, minions: 2, demons: 1 },
  12: { townsfolk: 7, outsiders: 2, minions: 2, demons: 1 },
  13: { townsfolk: 9, outsiders: 0, minions: 3, demons: 1 },
  14: { townsfolk: 9, outsiders: 1, minions: 3, demons: 1 },
  15: { townsfolk: 9, outsiders: 2, minions: 3, demons: 1 },
};

export function roleName(id: RoleId): string {
  return ROLES[id].name;
}

export function roleType(id: RoleId): RoleType {
  return ROLES[id].type;
}

export function roleAlignment(id: RoleId): Alignment {
  return ROLES[id].alignment;
}

export function isGoodRole(id: RoleId): boolean {
  return ROLES[id].alignment === "good";
}

export const FIRST_NIGHT_ORDER: RoleId[] = [
  "poisoner",
  "spy",
  "washerwoman",
  "librarian",
  "investigator",
  "chef",
  "empath",
  "fortuneteller",
  "butler",
];

export const OTHER_NIGHT_ORDER: RoleId[] = [
  "poisoner",
  "monk",
  "spy",
  "scarletwoman",
  "imp",
  "ravenkeeper",
  "undertaker",
  "empath",
  "fortuneteller",
  "butler",
];
