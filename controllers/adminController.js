const mongoose = require("mongoose");
const Student = require("../models/Student");

async function getAllStudents(req, res, next) {
  try {
    const students = await Student.find({})
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    students.forEach((student) => {
      delete student.password;
    });

    return res.status(200).json({
      message: "Students retrieved successfully",
      count: students.length,
      students,
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteStudent(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid student ID" });
    }

    const student = await Student.findByIdAndDelete(id)
      .select("-password")
      .lean();

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    delete student.password;

    return res.status(200).json({
      message: "Student deleted successfully",
      student,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getAllStudents, deleteStudent };
