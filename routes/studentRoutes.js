const express = require("express");
const { authenticate } = require("../middleware/authMiddleware");
const {
  uploadProfileImage,
  handleUploadError,
} = require("../middleware/uploadMiddleware");
const {
  getProfile,
  updateProfileImage,
} = require("../controllers/studentController");

const router = express.Router();

router.get("/profile", authenticate, getProfile);

router.patch(
  "/profile-image",
  authenticate,
  uploadProfileImage,
  handleUploadError,
  updateProfileImage,
);

module.exports = router;
