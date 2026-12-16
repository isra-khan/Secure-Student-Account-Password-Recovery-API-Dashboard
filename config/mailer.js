const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

async function sendVerificationEmail({ name, email, token }) {
  const baseUrl = (process.env.APP_BASE_URL || "http://localhost:3000").replace(
    /\/$/,
    "",
  );
  const verificationUrl = `${baseUrl}/api/auth/verify/${encodeURIComponent(token)}`;

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Verify your Student Portal email",
    text: `Hello ${name},\n\nVerify your email address within 15 minutes by opening this link:\n${verificationUrl}\n\nIf you did not create this account, you can ignore this email.\n\nStudent Portal Team`,
    html: `
      <p>Hello ${escapeHtml(name)},</p>
      <p>Please verify your email address to activate your Student Portal account.</p>
      <p><a href="${verificationUrl}">Verify my email address</a></p>
      <p>This link expires in 15 minutes. If you did not create this account, you can ignore this email.</p>
      <p>Best regards,<br>Student Portal Team</p>
    `,
  });
}

async function sendPasswordResetEmail({ name, email, token }) {
  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Reset your Student Portal password",
    text: [
      `Hello ${name},`,
      "",
      "Use the following one-time token to reset your Student Portal password:",
      token,
      "",
      "This token expires in 15 minutes. If you did not request a reset, ignore this email.",
      "",
      "Student Portal Team",
    ].join("\n"),
    html: `
      <p>Hello ${escapeHtml(name)},</p>
      <p>Use this one-time token to reset your Student Portal password:</p>
      <p><code>${escapeHtml(token)}</code></p>
      <p>This token expires in 15 minutes. If you did not request a reset, you can ignore this email.</p>
      <p>Student Portal Team</p>
    `,
  });
}

module.exports = { sendVerificationEmail, sendPasswordResetEmail };
