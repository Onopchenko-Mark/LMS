// documentSchema.js
import mongoose from "mongoose";
const { Schema, model } = mongoose;

const documentSchema = new Schema({
  _id: String,
  data: Object,
  title: String,
  owner: { type: String, required: true }, // Store the owner's username
  sharedUsers: { type: [String], default: [] }, // Array of usernames with access
});

export const DocumentModel = model("Document", documentSchema);
