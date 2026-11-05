import cs2 from "./games/cs2/index.js";
import dota2 from "./games/dota-2/index.js";
import generic from "./games/generic/index.js";
import leagueOfLegends from "./games/league-of-legends/index.js";
import valorant from "./games/valorant/index.js";

export { defineGame, type GameDefinition } from "./define.js";

export const games = [generic, cs2, valorant, leagueOfLegends, dota2] as const;

export type GameId = (typeof games)[number]["id"];

export const GENERIC_GAME_ID = generic.id;
