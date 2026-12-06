import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'node:stream';
import 'dotenv/config';

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;

cloudinary.config({
  cloud_name: cloudName,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const uploadImage = (buffer: Buffer, folder: string): Promise<string> => {
  if (
    !cloudName ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    return Promise.reject(new Error('Konfigurasi Cloudinary belum lengkap'));
  }

  return new Promise((resolve, reject) => {
    const upload = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image' },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        if (!result?.secure_url) {
          reject(new Error('Cloudinary tidak mengembalikan URL gambar'));
          return;
        }
        resolve(result.secure_url);
      }
    );

    Readable.from(buffer).pipe(upload);
  });
};

export const uploadBookImage = (buffer: Buffer): Promise<string> =>
  uploadImage(buffer, 'library/books');

export const uploadProductImage = (buffer: Buffer): Promise<string> =>
  uploadImage(buffer, 'dioscale/products');

export const deleteBookImage = async (imageUrl: string | null): Promise<void> => {
  await deleteImage(imageUrl, 'library/books');
};

export const deleteProductImage = async (imageUrl: string | null): Promise<void> => {
  await deleteImage(imageUrl, 'dioscale/products');
};

const deleteImage = async (imageUrl: string | null, folder: string): Promise<void> => {
  const publicId = getCloudinaryPublicId(imageUrl, folder);
  if (!publicId) return;

  const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  if (result.result !== 'ok' && result.result !== 'not found') {
    throw new Error(`Cloudinary gagal menghapus gambar: ${result.result}`);
  }
};

const getCloudinaryPublicId = (imageUrl: string | null, folder: string): string | null => {
  if (!imageUrl || !cloudName) return null;

  try {
    const url = new URL(imageUrl);
    const match = url.pathname.match(/^\/([^/]+)\/image\/upload\/v\d+\/(.+)\.[a-zA-Z0-9]+$/);

    if (
      url.hostname !== 'res.cloudinary.com' ||
      match?.[1] !== cloudName ||
      !match[2].startsWith(`${folder}/`)
    ) {
      return null;
    }

    return match[2];
  } catch {
    return null;
  }
};