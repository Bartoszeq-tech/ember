import { Schema, model, type InferSchemaType } from "mongoose";
import { AUDIT_ACTOR_TYPES, AUDIT_TARGET_TYPES } from "@anymatch/contracts";

const actorSchema = new Schema(
  {
    type: { type: String, enum: AUDIT_ACTOR_TYPES, required: true },
    id: { type: String, default: null },
    name: { type: String, default: null },
    username: { type: String, default: null },
  },
  { _id: false },
);

const targetSchema = new Schema(
  {
    type: { type: String, enum: AUDIT_TARGET_TYPES, required: true },
    id: { type: String, required: true },
    label: { type: String, default: null },
  },
  { _id: false },
);

const changeSchema = new Schema(
  {
    field: { type: String, required: true },
    from: { type: Schema.Types.Mixed, default: null },
    to: { type: Schema.Types.Mixed, default: null },
  },
  { _id: false },
);

const requestSchema = new Schema(
  {
    id: { type: String, default: null },
    ip: { type: String, default: null },
    userAgent: { type: String, default: null },
  },
  { _id: false },
);

const auditEventSchema = new Schema(
  {
    action: { type: String, required: true },
    actor: { type: actorSchema, required: true },
    target: { type: targetSchema, default: null },
    tournament: { type: Schema.Types.ObjectId, ref: "Tournament", default: null },
    changes: { type: [changeSchema], default: undefined },
    meta: { type: Schema.Types.Mixed, default: undefined },
    request: { type: requestSchema, default: null },
  },
  { timestamps: { createdAt: "at", updatedAt: false }, versionKey: false },
);

auditEventSchema.index({ tournament: 1, _id: -1 });
auditEventSchema.index({ "actor.id": 1, _id: -1 });
auditEventSchema.index({ "target.type": 1, "target.id": 1, _id: -1 });
auditEventSchema.index({ action: 1, _id: -1 });

const appendOnly = () => {
  throw new Error("Audit events are append-only");
};
auditEventSchema.pre(
  ["updateOne", "updateMany", "replaceOne", "findOneAndUpdate", "findOneAndReplace", "findOneAndDelete", "deleteOne", "deleteMany"],
  { document: true, query: true },
  appendOnly,
);

export type AuditEvent = InferSchemaType<typeof auditEventSchema>;
export const AuditEventModel = model("AuditEvent", auditEventSchema);
