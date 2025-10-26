export interface User {
  name: string;
  age: number;
  address: Record<string, any> | null;
  additional_info: Record<string, any> | null;
}
