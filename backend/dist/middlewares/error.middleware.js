"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = exports.notFoundHandler = void 0;
const notFoundHandler = (req, res) => {
    res.status(404).json({
        success: false,
        message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`,
    });
};
exports.notFoundHandler = notFoundHandler;
const errorHandler = (error, req, res, next) => {
    console.error('Error:', error);
    const status = typeof error.status === 'number' ? error.status : 500;
    res.status(status).json({
        success: false,
        message: typeof error.message === 'string'
            ? error.message
            : 'Terjadi kesalahan pada server internal',
    });
};
exports.errorHandler = errorHandler;
