import fs from 'fs';
import readline from 'readline';

export interface User {
  name: string;
  age: number;
  address: any;
  additional_info: any;
}

/**
 * csv Parser class
 * Handles parsing of csv files with support for nested properties
 */
export class CsvParser {
  private filePath: string;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  /**
   * Parse the csv file and return array of users
   * Note: I implemented this manually instead of using a library because we need
   * custom handling for the nested object structure (name.firstName, name.lastName, etc.)
   */
  async parse(): Promise<User[]> {
    const users: User[] = [];
    let headers: string[] = [];
    let isFirstLine = true;

    const fileStream = fs.createReadStream(this.filePath);
    const rl = readline.createInterface({
      input: fileStream,
      crlfDelay: Infinity
    });

    for await (const line of rl) {
      // Skip empty lines
      if (!line.trim()) continue;

      if (isFirstLine) {
        headers = this.parseLine(line);
        isFirstLine = false;
        continue;
      }

      const values = this.parseLine(line);
      const user = this.convertToUser(headers, values);
      users.push(user);
    }

    return users;
  }

  
   //Parse a single csv line
  //Handles quoted values with commas inside them

  private parseLine(line: string): string[] {
    const values: string[] = [];
    let currentValue = '';
    let insideQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        insideQuotes = !insideQuotes;
      } else if (char === ',' && !insideQuotes) {
        values.push(currentValue.trim());
        currentValue = '';
      } else {
        currentValue += char;
      }
    }
    
    //Don't forget the last value
    values.push(currentValue.trim());

    return values;
  }

  
   //Convert csv row to User object
   //Handles nested properties like "name.firstName" and flattens them
  
  private convertToUser(headers: string[], values: string[]): User {
    const nestedObject: any = {};

    // Build nested object from dot notation headers
    for (let i = 0; i < headers.length; i++) {
      const header = headers[i].trim();
      const value = values[i]?.trim() || '';
      
      this.setNestedProperty(nestedObject, header, value);
    }

    // extract main fields
    const firstName = nestedObject.name?.firstName || '';
    const lastName = nestedObject.name?.lastName || '';
    const age = parseInt(nestedObject.age) || 0;
    const address = nestedObject.address || null;

    //  remove processed fields
    delete nestedObject.name;
    delete nestedObject.age;
    delete nestedObject.address;

    //return  user object
    return {
      name: `${firstName} ${lastName}`.trim(),
      age,
      address,
      additional_info: Object.keys(nestedObject).length > 0 ? nestedObject : null
    };
  }

  /**
   * Helper to set nested property using dot notation
   * e.g., "name.firstName" becomes obj.name.firstName
   */
  private setNestedProperty(obj: any, path: string, value: string): void {
    const keys = path.split('.');
    let current = obj;

    // Navigate to the  nested location
    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i];
      if (!(key in current)) {
        current[key] = {};
      }
      current = current[key];
    }

    //Set the final value
    const lastKey = keys[keys.length - 1];
    current[lastKey] = value;
  }
}