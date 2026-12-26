import { Schema, model, type InferSchemaType } from "mongoose";

// How far a recurring job has got, so it picks up where it left off after a restart
const jobCursorSchema = new Schema({ _id: { type: String, required: true }, at: { type: Date, required: true } }, { versionKey: false });

export type JobCursor = InferSchemaType<typeof jobCursorSchema>;
export const JobCursorModel = model("JobCursor", jobCursorSchema);
