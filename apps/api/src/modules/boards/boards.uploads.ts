import { registerUploadPurpose } from "../../core/uploads/index.js";
import { getBoardAccess, hasBoardRole } from "./boards.access.js";

// Same rule as changing the board's settings: board admins, or anyone holding "boards.manage"
registerUploadPurpose("board.banner", {
  async authorize(user, boardId) {
    try {
      const access = await getBoardAccess(user.id, boardId);
      return hasBoardRole(access.role, "admin");
    } catch {
      return false;
    }
  },
});
