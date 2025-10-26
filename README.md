# 📊 CSV to PostgreSQL Converter

A simple and efficient Node.js application that reads CSV files, parses user data, stores it in a PostgreSQL database, and generates age distribution reports.

## 🌟 What Does This Do?

This application helps you:
- **Upload CSV files** containing user information
- **Parse nested data** like addresses and additional info from CSV columns
- **Store everything** safely in a PostgreSQL database
- **Analyze age groups** and see how your users are distributed across different age ranges

Perfect for anyone who needs to quickly import user data from spreadsheets into a database and get some quick analytics!

## 🚀 Quick Start

### Prerequisites

Before you begin, make sure you have these installed:
- **Node.js** (v16 or higher) - [Download here](https://nodejs.org/)
- **PostgreSQL** (v12 or higher) - [Download here](https://www.postgresql.org/download/)

### Installation

1. **Clone or download this project**
   ```bash
   git clone <your-repo-url>
   cd csv-to-json-converter
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up your environment**
   
   Create a `.env` file in the root directory (copy from `.env.example`):
   ```env
   PORT=3000
   CSV_FILE_PATH=./data/users.csv
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=csv_converter
   DB_USER=postgres
   DB_PASSWORD=your_password_here
   ```

4. **Create the database and table schema**
   
   Open your terminal and run:
   ```bash
   # Connect to PostgreSQL
   psql postgres
   ```
   
   Then execute these commands in the PostgreSQL prompt:
   ```sql
   -- Create database
   CREATE DATABASE csv_converter;
   
   -- Connect to it
   \c csv_converter
   
   -- Create the users table
   CREATE TABLE public.users (
       id SERIAL4 NOT NULL PRIMARY KEY,
       name VARCHAR NOT NULL,
       age INT4 NOT NULL,
       address JSONB NULL,
       additional_info JSONB NULL,
       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );
   
   -- Create indexes for better performance
   CREATE INDEX idx_users_age ON public.users(age);
   CREATE INDEX idx_users_address ON public.users USING GIN (address);
   CREATE INDEX idx_users_additional_info ON public.users USING GIN (additional_info);
   
   -- Verify table was created
   \dt
   
   -- You should see 'users' in the list
   -- Exit
   \q
   ```

   **Alternative: One-liner command**
   ```bash
   psql -U postgres -c "CREATE DATABASE csv_converter;" && \
   psql -U postgres -d csv_converter -f database/schema.sql
   ```

5. **Add your CSV file**
   
   Place your CSV file in the `data` folder as `users.csv` (or update the path in `.env`)

### Running the Application

**Development mode** (with hot reload):
```bash
npm run dev
```
The server will start on `http://localhost:3000` 🎉

**Trigger CSV processing**
```bash
curl -X POST http://localhost:3000/api/upload-csv
```

## 📁 Project Structure

```
csv-to-json-converter/
├── data/                          # Your CSV files go here
│   └── users.csv                  # Sample user data
├── database/                      # Database setup files
│   └── schema.sql                 # PostgreSQL table definitions
├── dist/                          # Compiled JavaScript (auto-generated)
├── src/                           # Source code (TypeScript)
│   ├── models/                    # Data models
│   │   └── user.model.ts          # User data structure
│   ├── services/                  # Business logic
│   │   ├── age-distribution.service.ts  # Age analytics
│   │   ├── csv-parser.ts          # CSV reading and parsing
│   │   └── database.service.ts    # Database operations
│   ├── utils/                     # Helper functions
│   │   └── logger.ts              # Logging utility
│   ├── config.ts                  # App configuration
│   └── index.ts                   # Main application entry point
├── .env                           # Your environment variables
├── package.json                   # Project dependencies
└── tsconfig.json                  # TypeScript configuration
```

## 🗄️ Database Schema

The application uses a single `users` table with the following structure:

| Column | Type | Description |
|--------|------|-------------|
| id | SERIAL (Primary Key) | Auto-incrementing unique identifier |
| name | VARCHAR | User's full name (firstName + lastName) |
| age | INTEGER | User's age in years |
| address | JSONB | Address information (city, country, etc.) |
| additional_info | JSONB | Any extra fields from CSV |
| created_at | TIMESTAMP | Record creation timestamp |

**Indexes:**
- `idx_users_age` - B-tree index on age column for fast age-based queries
- `idx_users_address` - GIN index on address JSONB for efficient JSON queries
- `idx_users_additional_info` - GIN index on additional_info JSONB

## 🎯 API Endpoints

### Upload and Process CSV
```http
POST /api/upload-csv
```

**What it does:**
1. Reads and parses your CSV file
2. Saves all user records to PostgreSQL
3. Calculates age distribution statistics
4. Returns a success response with analytics

**Response Example:**
```json
{
  "success": true,
  "message": "Successfully processed 1000 records",
  "recordsProcessed": 1000,
  "ageDistribution": [
    { "ageGroup": "< 20", "count": 150, "percentage": 15.0 },
    { "ageGroup": "20 to 40", "count": 450, "percentage": 45.0 },
    { "ageGroup": "40 to 60", "count": 300, "percentage": 30.0 },
    { "ageGroup": "> 60", "count": 100, "percentage": 10.0 }
  ]
}
```

**🔍 Verify the Data in Database:**
```bash
# Check what's in the database
psql -d csv_converter -c "SELECT * FROM users LIMIT 3;"

# Check total record count
psql -d csv_converter -c "SELECT COUNT(*) FROM users;"

# View age distribution
psql -d csv_converter -c "SELECT 
  CASE 
    WHEN age < 20 THEN '< 20'
    WHEN age BETWEEN 20 AND 40 THEN '20 to 40'
    WHEN age BETWEEN 41 AND 60 THEN '40 to 60'
    ELSE '> 60'
  END as age_group,
  COUNT(*) as count
FROM users
GROUP BY age_group
ORDER BY age_group;"
```

### Health Check
```http
GET /api/health
```

**What it does:** Checks if the server is running

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2025-10-26T10:30:00.000Z"
}
```

## 📄 CSV Format

Your CSV file should have these columns:

| Column | Example | Description |
|--------|---------|-------------|
| name.firstName | John | User's first name |
| name.lastName | Doe | User's last name |
| age | 25 | User's age in years |
| address.city | Mumbai | City name |
| address.country | India | Country name |
| ... | ... | Any additional fields |

**Example CSV:**
```csv
name.firstName,name.lastName,age,address.city,address.country
John,Doe,25,Mumbai,India
Jane,Smith,32,Delhi,India
Mike,Johnson,45,Bangalore,India
```

The parser is smart! It automatically handles:
- ✅ Nested properties (dot notation like `address.city`)
- ✅ Quoted values with commas inside
- ✅ Empty or missing fields
- ✅ Extra whitespace

## 🔍 Age Distribution Report

When you upload a CSV, you'll see a beautiful report in your console:

```
╔════════════════════════════════════╗
║   Age Distribution Report         ║
╠════════════════════════════════════╣
║  < 20            15.00%           ║
║  20 to 40        45.00%           ║
║  40 to 60        30.00%           ║
║  > 60            10.00%           ║
╚════════════════════════════════════╝
```

## 🛠️ Technology Stack

- **Node.js** - JavaScript runtime
- **Express** - Web framework for building the API
- **TypeScript** - For type safety and better code
- **PostgreSQL** - Reliable database for storing user data
- **pg** - PostgreSQL client for Node.js
- **dotenv** - Environment variable management

## 🔧 Configuration Options

You can customize these settings in your `.env` file:

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 3000 | Server port |
| CSV_FILE_PATH | ./data/users.csv | Path to your CSV file |
| DB_HOST | localhost | Database host |
| DB_PORT | 5432 | Database port |
| DB_NAME | csv_converter | Database name |
| DB_USER | postgres | Database username |
| DB_PASSWORD | password | Database password |

## 📝 Development Scripts

```bash
# Run in development mode with auto-reload
npm run dev


## 🐛 Troubleshooting

**Problem:** `database "csv_converter" does not exist`
- ✅ Follow the database setup steps in section 4 above
- ✅ Run: `psql postgres -c "CREATE DATABASE csv_converter;"`
- ✅ Then create the table schema as shown

**Problem:** "Database connection failed"
- ✅ Check if PostgreSQL is running: `pg_isready`
- ✅ Verify your database credentials in `.env`
- ✅ Make sure the database exists: `psql -l | grep csv_converter`

**Problem:** `Error: listen EADDRINUSE: address already in use :::3000`
- ✅ Port 3000 is already in use
- ✅ Kill the process: `kill -9 $(lsof -ti:3000)`
- ✅ Or change PORT in `.env` to a different number

**Problem:** "CSV file not found"
- ✅ Check the CSV_FILE_PATH in your `.env`
- ✅ Make sure the file exists in the specified location
- ✅ Verify file permissions: `ls -la data/users.csv`

**Problem:** "Error parsing CSV"
- ✅ Verify your CSV has the correct format
- ✅ Check for special characters in your data
- ✅ Make sure headers match the expected format
- ✅ Ensure proper encoding (UTF-8)

**Problem:** "relation 'users' does not exist"
- ✅ The table hasn't been created
- ✅ Run the schema creation commands from section 4
- ✅ Verify with: `psql -d csv_converter -c "\dt"`

## 🤝 Contributing

Feel free to submit issues, fork the repository, and send pull requests! All contributions are welcome.

## 📜 License

This project is open source and available under the [MIT License](LICENSE).

## 💬 Questions?

If you have any questions or run into issues, feel free to open an issue on GitHub. Happy coding! 🚀

---
