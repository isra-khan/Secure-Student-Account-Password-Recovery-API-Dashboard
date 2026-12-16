const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const Student = require("../models/Student");
const { uploadProfileImage } = require("../config/cloudinary");
const {
  sendVerificationEmail,
  sendPasswordResetEmail,
} = require("../config/mailer");

const PASSWORD_RESET_RESPONSE = {
  message: "If an account exists for that email, password reset instructions will be sent.",
};

async function register(req, res, next) {
  try {
    const { name, email, password, course } = req.body || {};

    const normalizedEmail = email.trim().toLowerCase();
    const existingStudent = await Student.findOne({ email: normalizedEmail })
      .select("_id")
      .lean();

    if (existingStudent) {
      return res.status(409).json({ message: "Email is already registered" });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const uploadResult = await uploadProfileImage(req.file.buffer);
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationTokenHash = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    const student = await Student.create({
      name: name.trim(),
      email: normalizedEmail,
      password: passwordHash,
      course: course.trim(),
      profileImage: uploadResult.secure_url,
      role: "student",
      isVerified: false,
      emailVerificationToken: verificationTokenHash,
      emailVerificationExpires: new Date(Date.now() + 15 * 60 * 1000),
    });

    await sendVerificationEmail({
      name: student.name,
      email: student.email,
      token: verificationToken,
    });

    const responseStudent = student.toObject();
    delete responseStudent.password;
    delete responseStudent.emailVerificationToken;
    delete responseStudent.emailVerificationExpires;

    return res.status(201).json({
      message: "Registration successful. Check your email to verify your account.",
      student: responseStudent,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email is already registered" });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return next(error);
  }
}

async function verifyEmail(req, res, next) {
  try {
    const { token } = req.params;

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({ message: "Invalid or expired token" });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const student = await Student.findOneAndUpdate(
      {
        emailVerificationToken: tokenHash,
        emailVerificationExpires: { $gt: new Date() },
        isVerified: false,
      },
      {
        $set: { isVerified: true },
        $unset: {
          emailVerificationToken: 1,
          emailVerificationExpires: 1,
        },
      },
      { returnDocument: "after", runValidators: true },
    ).select("-password");

    if (!student) {
      return res.status(400).json({ message: "Invalid or expired token" });
    }

    return res.status(200).json({ message: "Email verified successfully" });
  } catch (error) {
    return next(error);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const normalizedEmail = req.body.email.trim().toLowerCase();
    const student = await Student.findOne({ email: normalizedEmail })
      .select("_id name email")
      .lean();

    if (student) {
      const resetToken = crypto.randomBytes(32).toString("hex");
      const resetTokenHash = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

      await Student.findByIdAndUpdate(student._id, {
        passwordResetToken: resetTokenHash,
        passwordResetExpires: new Date(Date.now() + 15 * 60 * 1000),
      });

      try {
        await sendPasswordResetEmail({
          name: student.name,
          email: student.email,
          token: resetToken,
        });
      } catch (emailError) {
        await Student.updateOne(
          { _id: student._id, passwordResetToken: resetTokenHash },
          { $unset: { passwordResetToken: 1, passwordResetExpires: 1 } },
        );
        console.error("Password reset email delivery failed:", emailError.message);
      }
    }

    return res.status(200).json(PASSWORD_RESET_RESPONSE);
  } catch (error) {
    return next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token } = req.params;

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({ message: "Invalid or expired reset token" });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const passwordHash = await bcrypt.hash(req.body.newPassword, 12);
    const student = await Student.findOneAndUpdate(
      {
        passwordResetToken: tokenHash,
        passwordResetExpires: { $gt: new Date() },
      },
      {
        $set: { password: passwordHash },
        $unset: { passwordResetToken: 1, passwordResetExpires: 1 },
      },
      { returnDocument: "after", runValidators: true },
    ).select("_id");

    if (!student) {
      return res.status(400).json({ message: "Invalid or expired reset token" });
    }

    return res.status(200).json({ message: "Password reset successfully" });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const student = await Student.findOne({ email: normalizedEmail })
      .select("+password")
      .lean();

    if (!student) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const passwordMatches = await bcrypt.compare(password, student.password);
    if (!passwordMatches) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!student.isVerified) {
      return res.status(403).json({ message: "Please verify your email before logging in" });
    }

    if (!process.env.JWT_SECRET) {
      return next(new Error("JWT_SECRET is not configured"));
    }

    const token = jwt.sign(
      {
        id: student._id.toString(),
        role: student.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "15m" },
    );

    delete student.password;

    return res.status(200).json({
      message: "Login successful",
      token,
      student,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  verifyEmail,
  login,
  forgotPassword,
  resetPassword,
};
