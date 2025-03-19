import mongoose from "mongoose";
const { Schema } = mongoose;

const moduleSchema = new Schema({
  title: { type: String, required: true },
  description: { type: String, trim: true },
  course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
  materials: [
    {
      // Type of material (quiz or assignment)
      type: { type: String, enum: ["quiz", "assignment"], required: true },
      // Dynamically references the type of material based on the provided id
      refId: {
        type: Schema.Types.ObjectId,
        required: true,
        refPath: "materials.type",
      },
    },
  ],
});

export const ModuleModel = mongoose.model("Module", moduleSchema);
