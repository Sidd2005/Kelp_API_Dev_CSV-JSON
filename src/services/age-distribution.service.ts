import { DatabaseService } from './database.service';

export interface AgeDistribution {
  ageGroup: string;
  count: number;
  percentage: number;
}


 // Service to calculate age distribution statistics
export class AgeDistributionService {
  private dbService: DatabaseService;

  constructor(dbService: DatabaseService) {
    this.dbService = dbService;
  }

  /**
   * Calculate age distribution across different age groups
   * Returns percentage of users in each age bracket
   */
  async calculateDistribution(): Promise<AgeDistribution[]> {
    //Using a CTE to group ages into brackets
    //this seems cleaner than doing multiple queries
    const query = `
      WITH age_groups AS (
        SELECT 
          CASE 
            WHEN age < 20 THEN '< 20'
            WHEN age >= 20 AND age < 40 THEN '20 to 40'
            WHEN age >= 40 AND age < 60 THEN '40 to 60'
            ELSE '> 60'
          END as age_group
        FROM users
      )
      SELECT 
        age_group,
        COUNT(*) as count
      FROM age_groups
      GROUP BY age_group
      ORDER BY 
        CASE age_group
          WHEN '< 20' THEN 1
          WHEN '20 to 40' THEN 2
          WHEN '40 to 60' THEN 3
          WHEN '> 60' THEN 4
        END
    `;

    const result = await this.dbService.query(query);

    //get total count for percentage calculation
    const totalCountResult = await this.dbService.query('SELECT COUNT(*) as total FROM users');
    const totalCount = parseInt(totalCountResult.rows[0].total);

    //calculate percentage
    const distribution: AgeDistribution[] = result.rows.map((row: any) => ({
      ageGroup: row.age_group,
      count: parseInt(row.count),
      percentage: (parseInt(row.count) / totalCount) * 100
    }));

    return distribution;
  }
}