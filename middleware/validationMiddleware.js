const { body, validationResult } = require("express-validator");

function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
  }

  return next();
}

const validateRegistration = [
  body("name")
    .isString()
    .withMessage("Name is required")
    .trim()
    .isLength({ min: 2 })
    .withMessage("Name must be at least 2 characters"),
  body("email")
    .isString()
    .withMessage("Email is required")
    .trim()
    .isEmail()
    .withMessage("Please enter a valid email"),
  body("password")
    .isString()
    .withMessage("Password is required")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters"),
  body("course")
    .isString()
    .withMessage("Course is required")
    .trim()
    .notEmpty()
    .withMessage("Course is required"),
  body("profileImage").custom((value, { req }) => {
    if (!req.file) {
      throw new Error("Profile image is required");
    }
    return true;
  }),
  handleValidationErrors,
];

const validateLogin = [
  body("email")
    .isString()
    .withMessage("Email is required")
    .trim()
    .isEmail()
    .withMessage("Please enter a valid email"),
  body("password")
    .isString()
    .withMessage("Password is required")
    .notEmpty()
    .withMessage("Password is required"),
  handleValidationErrors,
];

const validateForgotPassword = [
  body("email")
    .isString()
    .withMessage("Email is required")
    .trim()
    .isEmail()
    .withMessage("Please enter a valid email"),
  handleValidationErrors,
];

const validateResetPassword = [
  body("newPassword")
    .isString()
    .withMessage("New password is required")
    .isLength({ min: 8 })
    .withMessage("New password must be at least 8 characters"),
  handleValidationErrors,
];

module.exports = {
  validateRegistration,
  validateLogin,
  validateForgotPassword,
  validateResetPassword,
};
