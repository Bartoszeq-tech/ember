import { can } from "../../core/rbac/can.js";
import { registerUploadPurpose } from "../../core/uploads/index.js";

const canEditTournament = (user: { id: string }, tournamentId: string) => can(user, "tournaments.update", tournamentId);

registerUploadPurpose("tournament.logo", { authorize: canEditTournament });
registerUploadPurpose("tournament.banner", { authorize: canEditTournament });
