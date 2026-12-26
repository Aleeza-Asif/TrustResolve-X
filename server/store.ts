import fs from 'node:fs';
import path from 'node:path';
import {
  getSeedDatasetBundle,
  SEED_COMPLAINTS,
} from '../src/data/datasets.ts';
import type {
  DatasetBundle,
  InvestigationCase,
} from '../src/shared/types.ts';
import { runMultiAgentInvestigation } from './agents.ts';

interface PersistedStore {
  datasets: DatasetBundle;
  investigations: InvestigationCase[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

let memoryStore: PersistedStore | null = null;

async function buildSeedInvestigations(datasets: DatasetBundle): Promise<InvestigationCase[]> {
  const cases: InvestigationCase[] = [];
  const tagMap: Record<string, string> = {
    'MSG-601': 'Valid Claim',
    'MSG-602': 'Honest Household Sharing',
    'MSG-603': 'Reused Bill Fraud',
    'MSG-604': 'Expired Offer',
    'MSG-605': 'Conflicting Refund Status',
    'MSG-606': 'Missing Merchant Bill',
    'MSG-607': 'Excluded Item Min Spend',
    'MSG-608': 'Pending Auth vs Adjusted Bill',
  };

  for (let i = 0; i < SEED_COMPLAINTS.length; i++) {
    const complaint = SEED_COMPLAINTS[i];
    const customer = datasets.customers.find((c) => c.id === complaint.customerId)!;
    const merchant = datasets.merchants.find((m) => m.id === complaint.merchantId)!;
    const offer = datasets.offers.find((o) => o.code === complaint.offerCodeClaimed) || null;
    const transaction = complaint.claimedTransactionId
      ? datasets.transactions.find((t) => t.id === complaint.claimedTransactionId) || null
      : null;
    const bill = complaint.claimedBillId
      ? datasets.bills.find((b) => b.id === complaint.claimedBillId) || null
      : null;

    const inv = await runMultiAgentInvestigation({
      caseId: `INV-2026-0${i + 1}`,
      title: complaint.subject,
      categoryTag: tagMap[complaint.id] || 'General Dispute',
      customer,
      merchant,
      complaint,
      offer,
      transaction,
      bill,
      priorDisputes: datasets.priorDisputes,
      fraudIndicators: datasets.fraudIndicators,
      allCustomers: datasets.customers,
      useAI: false, // Seed deterministically for instant cold start; live Gemini runs on every new/reopened/re-analyzed case!
    });

    cases.push(inv);
  }

  return cases;
}

function saveStoreToDisk(store: PersistedStore): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
  } catch {
    // Graceful memory-only persistence if running on a read-only container volume
  }
}

export async function getStore(): Promise<PersistedStore> {
  if (memoryStore) return memoryStore;

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedStore;
      if (parsed && parsed.datasets && Array.isArray(parsed.investigations)) {
        memoryStore = parsed;
        return memoryStore;
      }
    }
  } catch {
    // Rebuild from seed if corrupted
  }

  const datasets = getSeedDatasetBundle();
  const investigations = await buildSeedInvestigations(datasets);
  memoryStore = { datasets, investigations };
  saveStoreToDisk(memoryStore);
  return memoryStore;
}

export async function saveStore(store: PersistedStore): Promise<void> {
  memoryStore = store;
  saveStoreToDisk(store);
}

export async function resetStore(): Promise<PersistedStore> {
  const datasets = getSeedDatasetBundle();
  const investigations = await buildSeedInvestigations(datasets);
  memoryStore = { datasets, investigations };
  saveStoreToDisk(memoryStore);
  return memoryStore;
}
