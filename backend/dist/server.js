"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_js_1 = __importDefault(require("./app.js"));
const database_js_1 = __importDefault(require("./database/database.js"));
const PORT = Number(process.env.PORT || 3000);
const startServer = async () => {
    try {
        const connection = await database_js_1.default.getConnection();
        console.log('Terhubung ke database MySQL');
        connection.release();
        app_js_1.default.listen(PORT, () => {
            console.log(`DioScale API listening on http://localhost:${PORT}`);
        });
    }
    catch (error) {
        console.error('Gagal terhubung ke database MySQL:', error);
        console.error('Pastikan MySQL aktif dan schema.sql sudah dijalankan.');
        process.exitCode = 1;
    }
};
startServer();
