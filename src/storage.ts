import AsyncStorage from '@react-native-async-storage/async-storage';
import { SplitRecord, Contact } from './types';

// ── Session contacts (in-memory, survives screen navigation within a session) ──
let _sessionContacts: Contact[] | null = null;
export function setSessionContacts(c: Contact[]) { _sessionContacts = c; }
export function getSessionContacts(): Contact[] | null { return _sessionContacts; }
export function clearSessionContacts() { _sessionContacts = null; }

const KEY = {
  NAME:    'user_name',
  CURRENCY:'currency',
  SPLITS:  'splits',
  API_KEY: 'gemini_api_key',
};

export async function getStoredName(): Promise<string | null> {
  return AsyncStorage.getItem(KEY.NAME);
}
export async function setStoredName(name: string) {
  return AsyncStorage.setItem(KEY.NAME, name);
}

export async function getStoredCurrency(): Promise<string> {
  return (await AsyncStorage.getItem(KEY.CURRENCY)) ?? '₹';
}
export async function setStoredCurrency(c: string) {
  return AsyncStorage.setItem(KEY.CURRENCY, c);
}

export async function getStoredApiKey(): Promise<string | null> {
  return AsyncStorage.getItem(KEY.API_KEY);
}
export async function setStoredApiKey(key: string) {
  return AsyncStorage.setItem(KEY.API_KEY, key);
}

export async function getSplits(): Promise<SplitRecord[]> {
  const raw = await AsyncStorage.getItem(KEY.SPLITS);
  return raw ? (JSON.parse(raw) as SplitRecord[]) : [];
}
export async function saveSplit(record: SplitRecord) {
  const existing = await getSplits();
  const updated = [record, ...existing].slice(0, 30);
  return AsyncStorage.setItem(KEY.SPLITS, JSON.stringify(updated));
}
export async function updateSplit(record: SplitRecord) {
  const existing = await getSplits();
  const idx = existing.findIndex(r => r.id === record.id);
  const updated = idx >= 0
    ? existing.map(r => r.id === record.id ? record : r)
    : [record, ...existing].slice(0, 30);
  return AsyncStorage.setItem(KEY.SPLITS, JSON.stringify(updated));
}
