"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadProductImage = exports.uploadBookImage = exports.parseFormDataFields = void 0;
const node_path_1 = __importDefault(require("node:path"));
const multer_1 = __importDefault(require("multer"));
const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
const uploadSingleImage = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        const extension = node_path_1.default.extname(file.originalname).toLowerCase();
        if (!allowedTypes.includes(file.mimetype.toLowerCase()) ||
            !allowedExtensions.includes(extension)) {
            callback(new Error('Format gambar harus JPG, PNG, atau WEBP'));
            return;
        }
        callback(null, true);
    },
}).single('image');
const formDataFields = (0, multer_1.default)().none();
const parseFormDataFields = (req, res, next) => {
    formDataFields(req, res, (error) => {
        if (error instanceof multer_1.default.MulterError) {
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
exports.parseFormDataFields = parseFormDataFields;
const handleSingleImageUpload = (req, res, next) => {
    uploadSingleImage(req, res, (error) => {
        if (error instanceof multer_1.default.MulterError) {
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
exports.uploadBookImage = handleSingleImageUpload;
exports.uploadProductImage = handleSingleImageUpload;
