import multer from "multer";

const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 5,
    },
    fileFilter: (req, file, callback) => {
        if (!allowedMimeTypes.has(file.mimetype)) {
            const error = new Error("Only JPEG, PNG, WebP, and GIF images are allowed");
            error.code = "INVALID_FILE_TYPE";
            return callback(error);
        }
        return callback(null, true);
    },
});

export default upload.array("attachments", 5);
