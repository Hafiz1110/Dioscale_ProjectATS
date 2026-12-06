"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAdmin = void 0;
const requireAdmin = (req, res, next) => {
    if (!req.authUser) {
        return res.status(401).json({
            success: false,
            message: 'Silakan login terlebih dahulu',
        });
    }
    if (req.authUser.role !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Akses hanya untuk admin',
        });
    }
    return next();
};
exports.requireAdmin = requireAdmin;
