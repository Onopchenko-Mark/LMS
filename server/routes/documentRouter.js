import { Router } from "express";
import { checkObjectId } from "../src/middleware/validate.js";
import { DocumentModel } from "../models/documentSchema.js";
import { CourseModel } from "../models/courseSchemas/courseSchema.js"; // Import Course model
//import { UserModel } from "../models/userSchema.js"; // Import User model
const router = Router();
router.param("id", checkObjectId);
import { v4 as uuidv4 } from "uuid"; // generate unique id
import isAuthenticated from "./authenticationRouter.js";

// Create a new document with owner as the instructor
router.post("/:id", isAuthenticated, async (req, res) => {
  const { title, data } = req.body;
  const username = req.session.user._id;

  const courseId = req.params.id;

  const course = await CourseModel.findById(courseId).populate("instructor"); // Populate instructor to access instructor info

  if (!course) {
    return res.status(404).json({ message: "Course not found" });
  }

  // Authorization check: Ensure user is the instructor
  // Check if the user is the instructor of the course
  const isNotInstructor =
    req.session.user &&
    course.instructor._id.toString() !== req.session.user._id.toString();
  if (isNotInstructor) {
    return res
      .status(403)
      .json({ message: "You are not authorized to update this course" });
  }

  try {
    // Create the new document instance with the current user as the owner
    const newDocument = new DocumentModel({
      //_id: uuidv4(),
      _id: courseId, // Change or update if want to implement per module
      title: "Untitled Document",
      data: "",
      owner: username,
      sharedUsers: [], // Empty by default
    });

    // Save the document to generate
    await newDocument.save();

    // Format the newly created document for the response back
    const formattedDocument = {
      _id: newDocument._id,
      data: newDocument.data,
      title: newDocument.title,
      owner: newDocument.owner,
      sharedUsers: newDocument.sharedUsers,
    };

    res.status(201).json(formattedDocument);
  } catch (error) {
    console.error("Error occurred while creating the document:", error); // Log the entire error object
    res
      .status(500)
      .json({ message: "An error occurred while creating the document." });
  }
});

// Delete a document if user is the instructor (document owner)
router.delete("/:id", isAuthenticated, async (req, res) => {
  const id = req.params.id;
  const username = req.session.user._id;

  try {
    const document = await DocumentModel.findById(id);
    if (!document) {
      return res.status(404).json({ message: "Document not found" });
    }

    if (document.owner !== username) {
      return res
        .status(403)
        .json({ message: "You are not the owner of this document" });
    }

    // Delete the document
    await DocumentModel.deleteOne({ _id: id });

    res.status(200).json({ message: "Document deleted successfully" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "An error occurred while deleting the document." });
  }
});

export default router;
