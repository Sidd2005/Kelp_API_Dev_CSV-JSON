import { Pool, QueryResult } from 'pg';
import { config } from '../config';
import { logger } from '../utils/logger';
import { User } from './csv-parser';


//Database service to handle all PostgreSQL operations
export class DatabaseService {
  private pool: Pool;

  constructor() {
    this.pool = new Pool({
      host: config.database.host,
      port: config.database.port,
      database: config.database.database,
      user: config.database.user,
      password: config.database.password,
      max: 20, // Max number of clients in the pool
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });
  }

  
  // Test db connection
  // db = database
  
  async connect(): Promise<void> {
    try {
      await this.pool.query('SELECT NOW()');
      logger.info('Database connected successfully');
    } catch (error) {
      logger.error('Database connection failed:', error);
      throw error;
    }
  }

  /**
   * Close db connection pool
   */
  async disconnect(): Promise<void> {
    await this.pool.end();
    logger.info('Database connection closed');
  }

  
   // Insert users into database in batches
   //using batches to avoid overwhelming the database with too many inserts at once
  
  async insertUsers(users: User[]): Promise<void> {
    const batchSize = 1000; // Process 1000 records at a time
    const batches = Math.ceil(users.length / batchSize);

    for (let i = 0; i < batches; i++) {
      const start = i * batchSize;
      const end = Math.min(start + batchSize, users.length);
      const batch = users.slice(start, end);

      await this.insertBatch(batch);
      logger.info(`Inserted batch ${i + 1}/${batches} (${batch.length} records)`);
    }
  }

  
   //Insert a single batch of users
   //Uses transaction to ensure all-or-nothing behavior

  private async insertBatch(users: User[]): Promise<void> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');

      const query = `
        INSERT INTO users (name, age, address, additional_info)
        VALUES ($1, $2, $3, $4)
      `;

      // Insert each user in the batch
      for (const user of users) {
        await client.query(query, [
          user.name,
          user.age,
          user.address ? JSON.stringify(user.address) : null,
          user.additional_info ? JSON.stringify(user.additional_info) : null
        ]);
      }

      await client.query('COMMIT');
    } catch (error) {
      // Rollback on error
      await client.query('ROLLBACK');
      logger.error('Error inserting batch:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  
   // Executing a query
  async query(text: string, params?: any[]): Promise<QueryResult> {
    return this.pool.query(text, params);
  }

  
   //get the connection pool (for advanced usage)
   
  getPool(): Pool {
    return this.pool;
  }
}