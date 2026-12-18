import { registerUploadPurpose } from "../../core/uploads/index.js";

// Everyone picks their own picture, and only their own
registerUploadPurpose("user.avatar", {
  async authorize(user, userId) {
    return user.id === userId;
  },
});
