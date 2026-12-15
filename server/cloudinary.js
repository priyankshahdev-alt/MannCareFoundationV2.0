import { v2 as cloudinary } from "cloudinary";
import { env } from "./env.js";

cloudinary.config({
  cloud_name: env.cloudinaryCloudName,
  api_key: env.cloudinaryApiKey,
  api_secret: env.cloudinaryApiSecret,
  secure: true,
});

export { cloudinary };

export const UPLOAD_FOLDER = "mann-care-foundation/uploads";

/** Upload an in-memory image to Cloudinary and return the asset stored in Postgres. */
export function uploadImageBuffer(buffer, { folder = UPLOAD_FOLDER } = {}) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        use_filename: false,
        unique_filename: false,
        overwrite: false,
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result) return reject(new Error("Cloudinary returned no upload result."));
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: Number(result.width) || 0,
          height: Number(result.height) || 0,
          alt: "",
        });
      }
    );
    stream.end(buffer);
  });
}
