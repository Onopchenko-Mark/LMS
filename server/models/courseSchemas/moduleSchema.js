import mongoose from "mongoose";
const { Schema } = mongoose;

const moduleSchema = new Schema({
  title: { type: String, required: true },
  description: { type: String, trim: true },
  course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
  activities: [
    {
      // Type of activity (quiz or assignment or exercise)
      // TODO: add exercise type
      type: { type: String, enum: ["Quiz", "Assignment"], required: true },
      // Dynamically references the type of material based on the provided id
      refId: {
        type: Schema.Types.ObjectId,
        required: true,
        refPath: "activities.type",
      },
    },
  ],
  files: [
    {
      type: Schema.Types.ObjectId,
      ref: "File",
    },
  ],
});

export const ModuleModel = mongoose.model("Module", moduleSchema);
