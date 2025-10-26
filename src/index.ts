import express, { Request, Response } from 'express';
import { config } from './config';
import { CsvParser } from './services/csv-parser';
import { DatabaseService } from './services/database.service';
import { AgeDistributionService } from './services/age-distribution.service';
import { logger } from './utils/logger';

const app = express();

app.use(express.json());

//Main endpoint to process csv and store in database
app.post('/api/upload-csv', async (req: Request, res: Response) => {
  try {
    logger.info('Starting CSV processing...');
    
    //Parse the csv file
    const csvParser = new CsvParser(config.csvFilePath);
    const users = await csvParser.parse();
    
    logger.info(`Parsed ${users.length} records from CSV`);
    
    //Connect to db and insert users
    const dbService = new DatabaseService();
    await dbService.connect();
    await dbService.insertUsers(users);
    
    logger.info('Data inserted successfully');

    //Calculate age distribution
    const ageService = new AgeDistributionService(dbService);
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
    
  } catch (error) {
    logger.error('Error processing CSV:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

//health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.status(200).json({ status: 'healthy' });
});

const PORT = config.port;

app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  console.log(`Server is up and running on http://localhost:${PORT}`);
});

export default app;