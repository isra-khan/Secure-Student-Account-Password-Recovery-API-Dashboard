const Student = require("../models/Student");
const { uploadProfileImage } = require("../config/cloudinary");

async function getProfile(req, res, next) {
  try {
    const student = await Student.findById(req.user.id).lean();

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    delete student.password;

    return res.status(200).json({
      message: "Profile retrieved successfully",
      student,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateProfileImage(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Profile image is required" });
    }

    const uploadResult = await uploadProfileImage(req.file.buffer);
    const student = await Student.findByIdAndUpdate(
      req.user.id,
      { profileImage: uploadResult.secure_url },
      { new: true, runValidators: true },
    ).lean();

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    delete student.password;

    return res.status(200).json({
      message: "Profile image updated successfully",
      student,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getProfile, updateProfileImage };
