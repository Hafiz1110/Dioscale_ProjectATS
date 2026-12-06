"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteProductImage = exports.deleteBookImage = exports.uploadProductImage = exports.uploadBookImage = void 0;
const cloudinary_1 = require("cloudinary");
const node_stream_1 = require("node:stream");
require("dotenv/config");
const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
cloudinary_1.v2.config({
    cloud_name: cloudName,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
});
const uploadImage = (buffer, folder) => {
    if (!cloudName ||
        !process.env.CLOUDINARY_API_KEY ||
        !process.env.CLOUDINARY_API_SECRET) {
        return Promise.reject(new Error('Konfigurasi Cloudinary belum lengkap'));
    }
    return new Promise((resolve, reject) => {
        const upload = cloudinary_1.v2.uploader.upload_stream({ folder, resource_type: 'image' }, (error, result) => {
            if (error) {
                reject(error);
                return;
            }
            if (!result?.secure_url) {
                reject(new Error('Cloudinary tidak mengembalikan URL gambar'));
                return;
            }
            resolve(result.secure_url);
        });
        node_stream_1.Readable.from(buffer).pipe(upload);
    });
};
const uploadBookImage = (buffer) => uploadImage(buffer, 'library/books');
exports.uploadBookImage = uploadBookImage;
const uploadProductImage = (buffer) => uploadImage(buffer, 'dioscale/products');
exports.uploadProductImage = uploadProductImage;
const deleteBookImage = async (imageUrl) => {
    await deleteImage(imageUrl, 'library/books');
};
exports.deleteBookImage = deleteBookImage;
const deleteProductImage = async (imageUrl) => {
    await deleteImage(imageUrl, 'dioscale/products');
};
exports.deleteProductImage = deleteProductImage;
const deleteImage = async (imageUrl, folder) => {
    const publicId = getCloudinaryPublicId(imageUrl, folder);
    if (!publicId)
        return;
    const result = await cloudinary_1.v2.uploader.destroy(publicId, { resource_type: 'image' });
    if (result.result !== 'ok' && result.result !== 'not found') {
        throw new Error(`Cloudinary gagal menghapus gambar: ${result.result}`);
    }
};
const getCloudinaryPublicId = (imageUrl, folder) => {
    if (!imageUrl || !cloudName)
        return null;
    try {
        const url = new URL(imageUrl);
        const match = url.pathname.match(/^\/([^/]+)\/image\/upload\/v\d+\/(.+)\.[a-zA-Z0-9]+$/);
        if (url.hostname !== 'res.cloudinary.com' ||
            match?.[1] !== cloudName ||
            !match[2].startsWith(`${folder}/`)) {
            return null;
        }
        return match[2];
    }
    catch {
        return null;
    }
};
