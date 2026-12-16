const multer = require("multer");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024,
  },
  fileFilter(req, file, callback) {
    const allowedTypes = ["image/jpeg", "image/png"];

    if (!allowedTypes.includes(file.mimetype)) {
      const error = new Error("Only JPG, JPEG and PNG images are supported");
      error.code = "INVALID_FILE_TYPE";
      callback(error);
      return;
    }

    callback(null, true);
  },
});

function handleUploadError(error, req, res, next) {
  if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      message: "Profile image must be 2 MB or smaller",
    });
  }

  if (error.code === "INVALID_FILE_TYPE") {
    return res.status(400).json({ message: error.message });
  }

  return next(error);
}

module.exports = {
  uploadProfileImage: upload.single("profileImage"),
  handleUploadError,
};
