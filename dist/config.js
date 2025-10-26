"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
// Configuration for the application
// TODO: Maybe move this to a config class later?
exports.config = {
    port: parseInt(process.env.PORT || '3000'),
    csvFilePath: process.env.CSV_FILE_PATH || './data/users.csv',
    // Database configuration
    database: {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432'),
        database: process.env.DB_NAME || 'csv_converter',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'password' // Change this in production!
    }
};
