export interface Address {
  houseNo: string;
  street: string;
  district: string;
  city: string;
  state: string;
  pincode: number;
}

export interface User {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  gender: string;
  dateOfBirth: string;
  address: Address[]; // add address as a required field
}