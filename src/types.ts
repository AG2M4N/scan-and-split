export interface BillItem {
  id: string;
  name: string;
  price: number;        // unit price per item
  quantity: number;     // default 1
  assignedTo: string[]; // contact ids
  shared: boolean;
}

export interface Contact {
  id: string;
  name: string;
  hint: string;  // phone or email preview
}

export interface BillData {
  restaurantName: string;
  date: string;
  items: BillItem[];
  subtotal: number;
  tax: number;
  total: number;
  discountPercent: number;  // discount on items only, not tax
}

export interface SplitPersonDetail {
  name: string;
  items: string[];
  itemsTotal: number;
  taxShare: number;
  total: number;
}

export interface SplitRecord {
  id: string;
  restaurantName: string;
  date: string;
  total: number;
  discountPercent: number;
  people: number;
  currency: string;
  savedAt: string;
  details: SplitPersonDetail[];
  billData?: BillData;   // stored so the split can be re-edited
  contacts?: Contact[];  // stored so the split can be re-edited
}

export interface PersonSplit {
  contact: Contact;
  items: BillItem[];
  itemsTotal: number;
  taxShare: number;
  total: number;
}

export type RootStackParamList = {
  Home: undefined;
  Upload: undefined;
  Processing: { imageUri: string; userBillName?: string; userBillDate?: string };
  Review: { billData: BillData; imageUri: string };
  Contacts: { billData: BillData; imageUri: string };
  Assign: { billData: BillData; selectedContacts: Contact[]; editingRecordId?: string };
  Summary: { billData: BillData; selectedContacts: Contact[]; editingRecordId?: string };
  Settings: undefined;
  SplitDetail: { record: SplitRecord };
};
