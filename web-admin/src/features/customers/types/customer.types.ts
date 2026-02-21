export interface Customer {
  id: string;
  // basic person data
  firstName?: string;
  lastName?: string;
  userName?: string; // linked user, if any
  mail?: string;
  documentNumber?: string;

  // commercial fields
  currentBalance?: number;
  creditLimit?: number;

  // any other fields returned by backend
  [key: string]: any;
}
