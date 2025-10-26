import dotenv from 'dotenv';

dotenv.config();

// Configuration for the application
// TODO: Maybe move this to a config class later?
export const config = {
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