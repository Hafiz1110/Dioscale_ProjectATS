import { Request, Response, NextFunction } from 'express';
import path from 'node:path';
import multer from 'multer';

const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];

const uploadSingleImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedTypes.includes(file.mimetype.toLowerCase()) ||
        !allowedExtensions.includes(extension)) {
      callback(new Error('Format gambar harus JPG, PNG, atau WEBP'));
      return;
    }
    callback(null, true);
  },
}).single('image');

const formDataFields = multer().none();

export const parseFormDataFields = (req: Request, res: Response, next: NextFunction) => {
  formDataFields(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      const message = error.code === 'LIMIT_UNEXPECTED_FILE'
        ? 'Endpoint ini hanya menerima field teks, bukan file'
        : 'Form-data tidak valid';
      return res.status(400).json({ success: false, message });
    }

    if (error instanceof Error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    return next();
  });
};

const handleSingleImageUpload = (req: Request, res: Response, next: NextFunction) => {
  uploadSingleImage(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      const message = error.code === 'LIMIT_FILE_SIZE'
        ? 'Ukuran gambar maksimal 5 MB'
        : error.code === 'LIMIT_UNEXPECTED_FILE'
          ? 'Field file harus bernama "image" dan hanya boleh mengirim satu file'
          : `Upload gambar gagal (${error.code})`;
      return res.status(400).json({ success: false, message });
    }

    if (error instanceof Error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    return next();
  });
};

export const uploadBookImage = handleSingleImageUpload;
export const uploadProductImage = handleSingleImageUpload;

