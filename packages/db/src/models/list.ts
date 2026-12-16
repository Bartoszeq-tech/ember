import { Schema, model, type InferSchemaType } from "mongoose";

// A column of cards inside a section. `board` is copied from the section so a whole board loads in one query
const listSchema = new Schema(
  {
    board: { type: Schema.Types.ObjectId, ref: "Board", required: true },
    section: { type: Schema.Types.ObjectId, ref: "Section", required: true },
    name: { type: String, required: true, trim: true },
    position: { type: Number, required: true },
  },
  { timestamps: true },
);

listSchema.index({ board: 1 });
listSchema.index({ section: 1, position: 1 });

export type List = InferSchemaType<typeof listSchema>;
export const ListModel = model("List", listSchema);
