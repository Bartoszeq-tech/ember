import { router } from "../../core/trpc/init.js";
import { defineGameServer, gameProcedure } from "../define.js";

const procedure = gameProcedure("cs2");

export default defineGameServer({
  id: "cs2",
  router: router({
    overview: procedure.query(({ ctx }) => ({ tournamentName: ctx.tournament.name })),
  }),
});
