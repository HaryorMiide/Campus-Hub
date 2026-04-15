const path = require("path");
const fs = require("fs");
const multer = require("multer");

const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

const uploadsRoot = path.join(process.cwd(), "uploads");
const incidentDir = path.join(uploadsRoot, "incidents");

ensureDir(incidentDir);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, incidentDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "");
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `incident-${unique}${ext.toLowerCase()}`);
  },
});

const fileFilter = (req, file, cb) => {
  const isImage = file.mimetype.startsWith("image/");
  const isVideo = file.mimetype.startsWith("video/");

  if (!isImage && !isVideo) {
    return cb(new Error("Only image and video uploads are allowed"));
  }

  cb(null, true);
};

const uploadIncidentMedia = multer({
  storage,
  fileFilter,
  limits: {
    files: 5, // cap number of media files
    fileSize: 25 * 1024 * 1024, // 25MB per file
  },
}).array("media", 5);

module.exports = { uploadIncidentMedia };
