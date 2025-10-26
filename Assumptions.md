# 📋 Project Assumptions & Design Decisions

This document explains the assumptions, constraints, and design decisions made while building this CSV to PostgreSQL converter application.

## 🎯 General Assumptions

### 1. **CSV File Format**
We assume that:
- CSV files follow a standard format with headers in the first row
- Nested properties use dot notation (e.g., `name.firstName`, `address.city`)
- The CSV file is properly encoded (UTF-8 is expected)
- All CSV files have at least these required fields:
  - `name.firstName`
  - `name.lastName`
  - `age`
- Additional fields are optional and will be stored in the `additional_info` JSON column

### 2. **Data Structure**
**User Model:**
```typescript
{
  name: string,           // Combined "firstName lastName"
  age: number,            // Must be a valid integer
  address: JSON | null,   // Can contain city, country, street, etc.
  additional_info: JSON | null  // Any extra fields from CSV
}
```

**Why this structure?**
- Flexibility: The JSON columns allow storing varying amounts of address and additional data
- Simplicity: Flat structure for name and age keeps queries simple
- Scalability: Easy to add new fields without changing database schema

### 3. **Age Distribution Categories**
We categorize users into these age groups:
- **< 20**: Young users (minors and young adults)
- **20 to 40**: Young professionals
- **40 to 60**: Middle-aged users
- **> 60**: Senior users

**Why these ranges?**
- They represent common demographic segments
- Easy to understand and interpret
- Suitable for most business analytics needs
- Can be easily modified in `age-distribution.service.ts` if needed

## 🗄️ Database Assumptions

### 1. **PostgreSQL Setup**
We assume:
- PostgreSQL is installed and running on the host machine
- The database `csv_converter` exists (or will be created)
- The user has sufficient permissions to:
  - Create tables
  - Insert records
  - Run queries
- Connection pooling is handled automatically with max 20 connections

### 2. **Table Schema**
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  age INTEGER NOT NULL,
  address JSONB,
  additional_info JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Key decisions:**
- `SERIAL` for auto-incrementing IDs
- `JSONB` for flexible nested data (better performance than JSON)
- `created_at` timestamp for tracking when records were inserted
- No unique constraints (assumes data may have duplicates)

### 3. **Data Integrity**
- No duplicate checking: We assume the CSV might contain duplicate records intentionally
- No foreign keys: This is a standalone users table
- Nullable JSON fields: We gracefully handle missing address or additional info

## 🔧 Technical Assumptions

### 1. **CSV Parsing Strategy**
**Why manual parsing instead of libraries?**
- Full control over nested object creation
- Handle dot notation in headers (e.g., `name.firstName`)
- Support for quoted strings with commas
- Better error handling for malformed data
- No external dependencies for parsing

**Edge cases handled:**
- Empty lines (skipped)
- Quoted values containing commas
- Missing values (converted to empty strings)
- Extra whitespace (trimmed)

### 2. **Batch Processing**
We process CSV records in batches of **1000 records** at a time.

**Why batching?**
- Prevents memory overflow for large CSV files
- Reduces database load by grouping inserts
- Provides progress feedback during processing
- Allows transaction management per batch

**Transaction behavior:**
- Each batch uses a database transaction
- If any record in a batch fails, the entire batch is rolled back
- This ensures data consistency (all-or-nothing per batch)

### 3. **Error Handling**
We assume errors can occur at:
1. **File reading**: File doesn't exist, no permissions, corrupted file
2. **Parsing**: Malformed CSV, encoding issues
3. **Database**: Connection failures, constraint violations, timeouts
4. **Application**: Memory issues, unexpected data types

**Our approach:**
- Graceful failure with detailed error messages
- Database connections are always closed (even on errors)
- Errors are logged with timestamps
- HTTP 500 responses for server errors
- HTTP 200 for successful operations

## 📊 Performance Considerations

### 1. **Expected Load**
We assume:
- CSV files contain between 100 to 100,000 records (typical use case)
- Files larger than 1GB are not expected (would require streaming)
- Single-user scenario (no concurrent uploads)
- Database can handle batch inserts of 1000 records efficiently

### 2. **Scalability Limitations**
**Current limitations:**
- Not designed for real-time streaming of massive files
- No parallel processing of multiple CSV files
- In-memory CSV parsing (entire file loaded)
- Single database connection pool

**Future improvements could include:**
- Streaming CSV parser for huge files
- Queue-based processing for multiple uploads
- Horizontal scaling with load balancers
- Caching for age distribution queries

## 🔒 Security Assumptions

### 1. **Environment Variables**
We assume:
- `.env` file is never committed to version control
- Database credentials are kept secret
- Environment variables are properly set in production

### 2. **Input Validation**
Currently **minimal validation** is performed:
- Age must be a number (converted with `parseInt`)
- Names are accepted as-is (no sanitization)
- JSON fields accept any valid JSON structure

**Production considerations:**
- Add input sanitization for SQL injection prevention
- Validate age ranges (e.g., 0-120)
- Sanitize names to prevent XSS attacks
- Rate limiting for API endpoints

### 3. **Data Privacy**
We assume:
- CSV files don't contain sensitive personal information
- No encryption is needed for stored data
- GDPR/privacy compliance is handled externally

**For production:**
- Encrypt sensitive fields (e.g., addresses)
- Implement access controls
- Add audit logging
- Anonymize data if needed

## 🌐 API Design Assumptions

### 1. **RESTful Endpoints**
- `POST /api/upload-csv`: Processes the entire CSV pipeline
- `GET /api/health`: Simple health check

**Why a single POST endpoint?**
- Simplicity: One endpoint does everything
- Atomic operation: Parse → Store → Analyze happens together
- Easy to understand and use

**Future endpoints could include:**
- `GET /api/users`: Retrieve user records
- `GET /api/age-distribution`: Get analytics only
- `DELETE /api/users`: Clear database
- `POST /api/upload-csv-async`: Background processing

### 2. **Request/Response Format**
- Content-Type: `application/json`
- No file upload endpoint (CSV path is configured)
- Response always includes `success` boolean
- Errors include descriptive messages

## 🎨 User Experience Assumptions

### 1. **Console Output**
We provide:
- Progress logs during processing
- Beautiful age distribution table in the console
- Timestamps on all log messages
- Clear error messages

**Why console output?**
- Immediate feedback for developers
- Easy debugging during development
- Progress tracking for large files

### 2. **No Frontend**
This is a **backend-only** application:
- No HTML/CSS interface
- API testing via Postman, cURL, or similar tools
- Console is the primary user interface

**To add a frontend:**
- Create a simple upload form
- Add a progress bar for large files
- Display age distribution as a chart
- Show data table of imported users

## 🧪 Testing Assumptions

**Current state:**
- No automated tests included
- Manual testing is expected
- Sample CSV file should be provided

**Recommended tests to add:**
1. **Unit tests**: CSV parser, age distribution logic
2. **Integration tests**: Database operations, API endpoints
3. **E2E tests**: Full CSV upload workflow
4. **Performance tests**: Large file handling

## 🚀 Deployment Assumptions

### 1. **Environment**
We assume deployment on:
- Linux/Unix-based server or container
- Node.js runtime available
- PostgreSQL on the same network
- Standard web server ports available

### 2. **Production Readiness**
**Current limitations:**
- No process manager (PM2, systemd)
- No reverse proxy (Nginx)
- No HTTPS/SSL configuration
- No containerization (Docker)
- No CI/CD pipeline

**To make production-ready:**
1. Add PM2 for process management
2. Set up Nginx as reverse proxy
3. Use Docker for containerization
4. Implement logging service (Winston, Pino)
5. Add monitoring (Prometheus, Grafana)
6. Set up automated backups for database

## 📚 Documentation Assumptions

We assume developers using this project:
- Have basic knowledge of Node.js and TypeScript
- Understand REST APIs and HTTP methods
- Are familiar with PostgreSQL basics
- Can read and modify environment variables
- Know how to use npm/yarn package managers

---

## 🔄 Assumptions Summary Table

| Category | Assumption | Reasoning |
|----------|-----------|-----------|
| CSV Format | Dot notation for nested fields | Flexibility and clarity |
| Data Size | 100-100K records typical | Memory-efficient batching |
| Age Groups | 4 predefined ranges | Common demographic segments |
| Parsing | Manual implementation | Full control over structure |
| Batching | 1000 records per batch | Balance between speed and safety |
| Transactions | Per-batch rollback | Data consistency |
| Security | Minimal validation | Development-focused, not prod-ready |
| API Design | Single POST endpoint | Simplicity and atomicity |
| Testing | Manual only | Rapid development focus |
| Deployment | Development environment | Not production-optimized |

---

**Last Updated:** October 2025  
**Version:** 1.0.0
