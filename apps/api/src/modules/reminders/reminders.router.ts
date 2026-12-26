import { addReminderInput, objectId, updateReminderSettingsInput } from "@ember/contracts";
import { z } from "zod";
import { router } from "../../core/trpc/init.js";
import { protectedProcedure } from "../../core/trpc/procedures.js";
import { addReminder, getReminderSettings, listReminders, removeReminder, updateReminderSettings } from "./reminders.service.js";

// Personal and changed often, so none of it is written to the audit log
const personalProcedure = protectedProcedure.meta({ audit: false });

export const remindersRouter = router({
  list: protectedProcedure.input(z.object({ cardId: objectId })).query(({ ctx, input }) => listReminders(ctx.session.user.id, input.cardId)),
  add: personalProcedure.input(addReminderInput).mutation(({ ctx, input }) => addReminder(ctx.session.user.id, input)),
  remove: personalProcedure.input(z.object({ id: objectId })).mutation(({ ctx, input }) => removeReminder(ctx.session.user.id, input.id)),
  settings: protectedProcedure.query(({ ctx }) => getReminderSettings(ctx.session.user.id)),
  updateSettings: personalProcedure
    .input(updateReminderSettingsInput)
    .mutation(({ ctx, input }) => updateReminderSettings(ctx.session.user.id, input)),
});
