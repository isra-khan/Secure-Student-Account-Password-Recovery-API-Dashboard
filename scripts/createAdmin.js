require("dotenv").config();

const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const Student = require("../models/Student");

async function createAdmin() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_PROFILE_IMAGE } =
    process.env;

  if (
    !ADMIN_NAME ||
    !ADMIN_EMAIL ||
    !ADMIN_PASSWORD ||
    !ADMIN_PROFILE_IMAGE
  ) {
    throw new Error(
      "ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_PROFILE_IMAGE are required",
    );
  }

  if (ADMIN_PASSWORD.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters");
  }

  await mongoose.connect(process.env.MONGO_URI);

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const admin = await Student.findOneAndUpdate(
    { email: ADMIN_EMAIL.trim().toLowerCase() },
    {
      name: ADMIN_NAME.trim(),
      email: ADMIN_EMAIL.trim().toLowerCase(),
      password: passwordHash,
      course: "Administration",
      profileImage: ADMIN_PROFILE_IMAGE,
      role: "admin",
      isVerified: true,
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  ).select("-password");

  console.log(`Admin ready: ${admin.email}`);
}

createAdmin()
  .catch((error) => {
    console.error("Admin seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
