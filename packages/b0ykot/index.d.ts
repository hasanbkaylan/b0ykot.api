export type BrandStatus = "boykot" | "boykot_degil";

export interface BrandEntry {
  name: string;
  status: BrandStatus;
  category?: string;
  parent?: string;
  sub_brands?: string[];
  reason?: string;
  source?: string;
  sources?: string[];
  logo?: string;
}

export type LookupMap = Record<string, BrandEntry>;

export interface MetaResponse {
  schema_version: number;
  data_version: string;
  hash: string;
  updated_at: string;
  counts: {
    boykot: number;
    boykot_degil: number;
    total: number;
  };
}

export interface CheckResult {
  matched: boolean;
  name: string | null;
  status: BrandStatus | null;
  isBoykot: boolean;
  isBoykotDegil: boolean;
  key: string | null;
  category: string;
  parent: string;
  sub_brands: string[];
  reason: string;
  source: string;
  sources: string[];
  logo: string;
}

export interface SyncResult {
  updated: boolean;
  offline: boolean;
  meta: MetaResponse | null;
  lookup: LookupMap;
}

export interface HistoryUpdate {
  hash: string;
  date: string;
  message: string;
  author?: {
    name: string;
    login: string;
    avatar_url: string;
  };
  boykot: { added: string[]; removed: string[] };
  boykot_degil: { added: string[]; removed: string[] };
}

export interface HistoryResponse {
  updated_at: string;
  updates: HistoryUpdate[];
}

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface ClientOptions {
  baseUrl?: string;
  ttlMs?: number;
  storageKeyPrefix?: string;
  storage?: StorageAdapter | null;
  fetch?: typeof globalThis.fetch;
}

export interface BoykotClient {
  normalize(text: string): string;
  findBrand(text: string): BrandEntry | null;
  sync(force?: boolean): Promise<SyncResult>;
  check(text: string): Promise<CheckResult>;
  isBoykot(text: string): Promise<boolean>;
  getMeta(force?: boolean): Promise<MetaResponse>;
  getLookup(force?: boolean): Promise<LookupMap>;
  getBrands(force?: boolean): Promise<BrandEntry[]>;
  getHistory(): Promise<HistoryResponse>;
}

export const DEFAULT_BASE_URL: string;
export function normalize(text: string): string;
export function findBrand(text: string, lookup: LookupMap): BrandEntry | null;
export function createClient(options?: ClientOptions): BoykotClient;
export function sync(force?: boolean): Promise<SyncResult>;
export function check(text: string): Promise<CheckResult>;
export function isBoykot(text: string): Promise<boolean>;
export function getMeta(force?: boolean): Promise<MetaResponse>;
export function getLookup(force?: boolean): Promise<LookupMap>;
export function getBrands(force?: boolean): Promise<BrandEntry[]>;
export function getHistory(): Promise<HistoryResponse>;
