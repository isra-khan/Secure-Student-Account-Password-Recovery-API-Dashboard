const express = require("express");
const {
  register,
  verifyEmail,
  login,
  forgotPassword,
  resetPassword,
} = require("../controllers/authController");
const {
  validateRegistration,
  validateLogin,
  validateForgotPassword,
  validateResetPassword,
} = require("../middleware/validationMiddleware");
const {
  uploadProfileImage,
  handleUploadError,
} = require("../middleware/uploadMiddleware");
const { loginLimiter } = require("../middleware/rateLimitMiddleware");

const router = express.Router();

router.post(
  "/register",
  uploadProfileImage,
  handleUploadError,
  validateRegistration,
  register,
);

router.post("/login", loginLimiter, validateLogin, login);
router.get("/verify/:token", verifyEmail);
router.post("/forgot-password", validateForgotPassword, forgotPassword);
router.post(
  "/reset-password/:token",
  validateResetPassword,
  resetPassword,
);

module.exports = router;
