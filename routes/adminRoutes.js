const express = require("express");
const { authenticate } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const {
  getAllStudents,
  deleteStudent,
} = require("../controllers/adminController");

const router = express.Router();

router.use(authenticate, authorizeRoles("admin"));

router.get("/students", getAllStudents);
router.delete("/students/:id", deleteStudent);

module.exports = router;
