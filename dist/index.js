"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const config_1 = require("./config");
const csv_parser_1 = require("./services/csv-parser");
const database_service_1 = require("./services/database.service");
const age_distribution_service_1 = require("./services/age-distribution.service");
const logger_1 = require("./utils/logger");
const app = (0, express_1.default)();
app.use(express_1.default.json());
//Main endpoint to process csv and store in database
app.post('/api/upload-csv', async (req, res) => {
    try {
        logger_1.logger.info('Starting CSV processing...');
        //Parse the csv file
        const csvParser = new csv_parser_1.CsvParser(config_1.config.csvFilePath);
        const users = await csvParser.parse();
        logger_1.logger.info(`Parsed ${users.length} records from CSV`);
        //Connect to db and insert users
        const dbService = new database_service_1.DatabaseService();
        await dbService.connect();
        await dbService.insertUsers(users);
        logger_1.logger.info('Data inserted successfully');
        //Calculate age distribution
        const ageService = new age_distribution_service_1.AgeDistributionService(dbService);
        const distribution = await ageService.calculateDistribution();
        // Print distribution report to console
        console.log('\n=== Age Distribution Report ===');
        distribution.forEach(group => {
            console.log(`${group.ageGroup.padEnd(15)} ${group.percentage.toFixed(2)}%`);
        });
        console.log('================================\n');
        await dbService.disconnect();
        //return success response
        res.status(200).json({
            success: true,
            recordsProcessed: users.length,
            ageDistribution: distribution
        });
    }
    catch (error) {
        logger_1.logger.error('Error processing CSV:', error);
        res.status(500).json({
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});
//health check endpoint
app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'healthy' });
});
const PORT = config_1.config.port;
app.listen(PORT, () => {
    logger_1.logger.info(`Server running on port ${PORT}`);
    console.log(`Server is up and running on http://localhost:${PORT}`);
});
exports.default = app;
