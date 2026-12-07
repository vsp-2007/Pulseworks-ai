import { v2 as cloudinary } from "cloudinary";

const cloudinaryCredentials = {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
};

export const isCloudinaryConfigured = Object.values(cloudinaryCredentials).every(Boolean);

if (isCloudinaryConfigured) {
    cloudinary.config({ ...cloudinaryCredentials, secure: true });
}

export const uploadTaskImage = (buffer) => new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream({
        folder: "pulseworks/task-attachments",
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp", "gif"],
    }, (error, result) => {
        if (error) {
            reject(error);
        } else if (!result) {
            reject(new Error("Cloudinary returned no upload result"));
        } else {
            resolve(result);
        }
    }).end(buffer);
});

export default cloudinary;
