import { SEED_CUSTOMERS, SEED_MERCHANTS, SEED_OFFERS } from './datasets.ts';
import type { CompetitionTestCase, Customer, TestCaseCategory, TestSuiteSummary, TestCaseResult } from '../shared/types.ts';
import { runDeterministicInvestigation } from '../shared/verificationEngine.ts';

const c = (id: string) => SEED_CUSTOMERS.find((x) => x.id === id)!;
const m = (id: string) => SEED_MERCHANTS.find((x) => x.id === id)!;
const o = (code: string) => SEED_OFFERS.find((x) => x.code === code) || null;

function makeCase(params: CompetitionTestCase): CompetitionTestCase {
  return params;
}

export const COMPETITION_TEST_CASES: CompetitionTestCase[] = [
  // --- 1. VALID CLAIMS (6) ---
  makeCase({
    id: 'TC-01',
    name: 'Valid TECH25 online electronics order',
    category: 'Valid Claim',
    description: 'Clean $196 pre-tax online order matching both ledger and merchant bill.',
    expectedOutcome: 'CLAIM SUPPORTED',
    expectedFraudFlag: false,
    customer: c('CUST-201'),
    merchant: m('MER-101'),
    offer: o('TECH25'),
    complaint: {
      id: 'TMSG-01', customerId: 'CUST-201', merchantId: 'MER-101', offerCodeClaimed: 'TECH25',
      claimedAmount: 214, claimedDate: '2026-12-18', expectedBenefit: 25, channelClaimed: 'online',
      subject: 'Missing TECH25 discount', message: 'Discount not posted.', submittedAt: '2026-12-19T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-01', customerId: 'CUST-201', merchantId: 'MER-101', orderReference: 'ORD-T01',
      date: '2026-12-18', amount: 214, eligibleAmount: 196, taxAndTip: 18, includesExcludedItems: false,
      category: 'Electronics', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '4821', sourceVerifiedAt: '2026-12-18T12:00:00Z',
    },
    bill: {
      id: 'TBILL-01', invoiceNumber: 'INV-T01', billFingerprint: 'FP-T01', merchantId: 'MER-101', customerId: 'CUST-201',
      orderReference: 'ORD-T01', date: '2026-12-18', billedAmount: 214, netEligibleAmount: 196, category: 'Electronics',
      channel: 'online', offerCodeApplied: 'TECH25', discountGranted: 0, status: 'PAID', lineItemSummary: 'Headset',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-02',
    name: 'Valid FRESH15 grocery cashback in-store',
    category: 'Valid Claim',
    description: 'Order meets $80 minimum on eligible groceries with matching receipt.',
    expectedOutcome: 'CLAIM SUPPORTED',
    expectedFraudFlag: false,
    customer: c('CUST-203'),
    merchant: m('MER-102'),
    offer: o('FRESH15'),
    complaint: {
      id: 'TMSG-02', customerId: 'CUST-203', merchantId: 'MER-102', offerCodeClaimed: 'FRESH15',
      claimedAmount: 105, claimedDate: '2026-12-14', expectedBenefit: 15, channelClaimed: 'in_store',
      subject: 'FRESH15 cashback missing', message: 'Missing cashback.', submittedAt: '2026-12-15T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-02', customerId: 'CUST-203', merchantId: 'MER-102', orderReference: 'ORD-T02',
      date: '2026-12-14', amount: 105, eligibleAmount: 100, taxAndTip: 5, includesExcludedItems: false,
      category: 'Groceries', channel: 'in_store', paymentStatus: 'SETTLED', cardLast4: '3377', sourceVerifiedAt: '2026-12-14T12:00:00Z',
    },
    bill: {
      id: 'TBILL-02', invoiceNumber: 'INV-T02', billFingerprint: 'FP-T02', merchantId: 'MER-102', customerId: 'CUST-203',
      orderReference: 'ORD-T02', date: '2026-12-14', billedAmount: 105, netEligibleAmount: 100, category: 'Groceries',
      channel: 'in_store', discountGranted: 0, status: 'PAID', lineItemSummary: 'Groceries',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-03',
    name: 'Valid HOME50 purchase on final day',
    category: 'Valid Claim',
    description: 'Boundary check: purchased exactly on validUntil date 2026-12-20.',
    expectedOutcome: 'CLAIM SUPPORTED',
    expectedFraudFlag: false,
    customer: c('CUST-204'),
    merchant: m('MER-103'),
    offer: o('HOME50'),
    complaint: {
      id: 'TMSG-03', customerId: 'CUST-204', merchantId: 'MER-103', offerCodeClaimed: 'HOME50',
      claimedAmount: 270, claimedDate: '2026-12-20', expectedBenefit: 50, channelClaimed: 'online',
      subject: 'Final day HOME50', message: 'Purchased before midnight.', submittedAt: '2026-12-21T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-03', customerId: 'CUST-204', merchantId: 'MER-103', orderReference: 'ORD-T03',
      date: '2026-12-20', amount: 270, eligibleAmount: 250, taxAndTip: 20, includesExcludedItems: false,
      category: 'Kitchen', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '6519', sourceVerifiedAt: '2026-12-20T22:00:00Z',
    },
    bill: {
      id: 'TBILL-03', invoiceNumber: 'INV-T03', billFingerprint: 'FP-T03', merchantId: 'MER-103', customerId: 'CUST-204',
      orderReference: 'ORD-T03', date: '2026-12-20', billedAmount: 270, netEligibleAmount: 250, category: 'Kitchen',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Espresso kettle',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-04',
    name: 'Valid STYLE20 app exclusive claim',
    category: 'Valid Claim',
    description: 'First-time customer claim via eligible mobile app channel.',
    expectedOutcome: 'CLAIM SUPPORTED',
    expectedFraudFlag: false,
    customer: c('CUST-209'),
    merchant: m('MER-104'),
    offer: o('STYLE20'),
    complaint: {
      id: 'TMSG-04', customerId: 'CUST-209', merchantId: 'MER-104', offerCodeClaimed: 'STYLE20',
      claimedAmount: 160, claimedDate: '2026-12-19', expectedBenefit: 30, channelClaimed: 'app',
      subject: 'Missing STYLE20', message: 'Used app.', submittedAt: '2026-12-20T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-04', customerId: 'CUST-209', merchantId: 'MER-104', orderReference: 'ORD-T04',
      date: '2026-12-19', amount: 160, eligibleAmount: 150, taxAndTip: 10, includesExcludedItems: false,
      category: 'Outerwear', channel: 'app', paymentStatus: 'SETTLED', cardLast4: '5502', sourceVerifiedAt: '2026-12-19T12:00:00Z',
    },
    bill: {
      id: 'TBILL-04', invoiceNumber: 'INV-T04', billFingerprint: 'FP-T04', merchantId: 'MER-104', customerId: 'CUST-209',
      orderReference: 'ORD-T04', date: '2026-12-19', billedAmount: 160, netEligibleAmount: 150, category: 'Outerwear',
      channel: 'app', discountGranted: 0, status: 'PAID', lineItemSummary: 'Rain jacket',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-05',
    name: 'Valid FRESH15 second redemption (within cap)',
    category: 'Valid Claim',
    description: 'Customer has 1 prior FRESH15 claim; offer permits up to 2.',
    expectedOutcome: 'CLAIM SUPPORTED',
    expectedFraudFlag: false,
    customer: c('CUST-201'),
    merchant: m('MER-102'),
    offer: o('FRESH15'),
    complaint: {
      id: 'TMSG-05', customerId: 'CUST-201', merchantId: 'MER-102', offerCodeClaimed: 'FRESH15',
      claimedAmount: 98, claimedDate: '2026-12-22', expectedBenefit: 14, channelClaimed: 'online',
      subject: 'Second FRESH15 claim', message: 'Offer allows 2.', submittedAt: '2026-12-23T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-05', customerId: 'CUST-201', merchantId: 'MER-102', orderReference: 'ORD-T05',
      date: '2026-12-22', amount: 98, eligibleAmount: 93.33, taxAndTip: 4.67, includesExcludedItems: false,
      category: 'Organic Produce', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '4821', sourceVerifiedAt: '2026-12-22T12:00:00Z',
    },
    bill: {
      id: 'TBILL-05', invoiceNumber: 'INV-T05', billFingerprint: 'FP-T05', merchantId: 'MER-102', customerId: 'CUST-201',
      orderReference: 'ORD-T05', date: '2026-12-22', billedAmount: 98, netEligibleAmount: 93.33, category: 'Organic Produce',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Organic box',
    },
    priorDisputes: [
      { id: 'TDISP-05', customerId: 'CUST-201', merchantId: 'MER-102', offerCode: 'FRESH15', invoiceNumber: 'INV-OLD-05', billFingerprint: 'FP-OLD-05', date: '2026-11-10', outcome: 'CLAIM SUPPORTED', reason: 'First redemption', claimAmount: 12 },
    ],
    fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-06',
    name: 'Valid WELL10 pharmacy wellness order',
    category: 'Valid Claim',
    description: 'Clean $55 eligible wellness purchase with no excluded gift cards.',
    expectedOutcome: 'CLAIM SUPPORTED',
    expectedFraudFlag: false,
    customer: c('CUST-208'),
    merchant: m('MER-106'),
    offer: o('WELL10'),
    complaint: {
      id: 'TMSG-06', customerId: 'CUST-208', merchantId: 'MER-106', offerCodeClaimed: 'WELL10',
      claimedAmount: 58, claimedDate: '2026-12-19', expectedBenefit: 10, channelClaimed: 'in_store',
      subject: 'WELL10 missing', message: 'Qualifying vitamins.', submittedAt: '2026-12-20T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-06', customerId: 'CUST-208', merchantId: 'MER-106', orderReference: 'ORD-T06',
      date: '2026-12-19', amount: 58, eligibleAmount: 55, taxAndTip: 3, includesExcludedItems: false,
      category: 'Wellness', channel: 'in_store', paymentStatus: 'SETTLED', cardLast4: '1194', sourceVerifiedAt: '2026-12-19T12:00:00Z',
    },
    bill: {
      id: 'TBILL-06', invoiceNumber: 'INV-T06', billFingerprint: 'FP-T06', merchantId: 'MER-106', customerId: 'CUST-208',
      orderReference: 'ORD-T06', date: '2026-12-19', billedAmount: 58, netEligibleAmount: 55, category: 'Wellness',
      channel: 'in_store', discountGranted: 0, status: 'PAID', lineItemSummary: 'Supplements',
    },
    priorDisputes: [], fraudIndicators: [],
  }),

  // --- 2. INVALID CLAIMS (5) ---
  makeCase({
    id: 'TC-07',
    name: 'Below minimum spend after tax removal',
    category: 'Invalid Claim',
    description: 'Total $156 includes $16 tax; eligible spend is $140 (< $150 TECH25 min).',
    expectedOutcome: 'CLAIM REJECTED',
    expectedFraudFlag: false,
    customer: c('CUST-203'),
    merchant: m('MER-101'),
    offer: o('TECH25'),
    complaint: {
      id: 'TMSG-07', customerId: 'CUST-203', merchantId: 'MER-101', offerCodeClaimed: 'TECH25',
      claimedAmount: 156, claimedDate: '2026-12-15', expectedBenefit: 25, channelClaimed: 'online',
      subject: 'Total exceeded $150', message: 'Paid $156 total.', submittedAt: '2026-12-16T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-07', customerId: 'CUST-203', merchantId: 'MER-101', orderReference: 'ORD-T07',
      date: '2026-12-15', amount: 156, eligibleAmount: 140, taxAndTip: 16, includesExcludedItems: false,
      category: 'Electronics', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '3377', sourceVerifiedAt: '2026-12-15T12:00:00Z',
    },
    bill: {
      id: 'TBILL-07', invoiceNumber: 'INV-T07', billFingerprint: 'FP-T07', merchantId: 'MER-101', customerId: 'CUST-203',
      orderReference: 'ORD-T07', date: '2026-12-15', billedAmount: 156, netEligibleAmount: 140, category: 'Electronics',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Router $140 + tax $16',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-08',
    name: 'Excluded gift card reduces eligible spend',
    category: 'Invalid Claim',
    description: 'WELL10 order total $68.50 includes $26 gift card; eligible spend $38.50 (< $50).',
    expectedOutcome: 'CLAIM REJECTED',
    expectedFraudFlag: false,
    customer: c('CUST-208'),
    merchant: m('MER-106'),
    offer: o('WELL10'),
    complaint: {
      id: 'TMSG-08', customerId: 'CUST-208', merchantId: 'MER-106', offerCodeClaimed: 'WELL10',
      claimedAmount: 68.5, claimedDate: '2026-12-21', expectedBenefit: 10, channelClaimed: 'in_store',
      subject: 'WELL10 bonus missing', message: 'Spent $68.50.', submittedAt: '2026-12-22T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-08', customerId: 'CUST-208', merchantId: 'MER-106', orderReference: 'ORD-T08',
      date: '2026-12-21', amount: 68.5, eligibleAmount: 38.5, taxAndTip: 4, includesExcludedItems: true,
      category: 'Pharmacy', channel: 'in_store', paymentStatus: 'SETTLED', cardLast4: '1194', sourceVerifiedAt: '2026-12-21T12:00:00Z',
    },
    bill: {
      id: 'TBILL-08', invoiceNumber: 'INV-T08', billFingerprint: 'FP-T08', merchantId: 'MER-106', customerId: 'CUST-208',
      orderReference: 'ORD-T08', date: '2026-12-21', billedAmount: 68.5, netEligibleAmount: 38.5, category: 'Pharmacy',
      channel: 'in_store', discountGranted: 0, status: 'PAID', lineItemSummary: 'Vitamins + excluded gift card',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-09',
    name: 'Ineligible channel for app-exclusive offer',
    category: 'Invalid Claim',
    description: 'STYLE20 requires mobile app, but order occurred in-store.',
    expectedOutcome: 'CLAIM REJECTED',
    expectedFraudFlag: false,
    customer: c('CUST-209'),
    merchant: m('MER-104'),
    offer: o('STYLE20'),
    complaint: {
      id: 'TMSG-09', customerId: 'CUST-209', merchantId: 'MER-104', offerCodeClaimed: 'STYLE20',
      claimedAmount: 145, claimedDate: '2026-12-18', expectedBenefit: 26, channelClaimed: 'in_store',
      subject: 'STYLE20 in-store', message: 'Asked cashier for promo.', submittedAt: '2026-12-19T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-09', customerId: 'CUST-209', merchantId: 'MER-104', orderReference: 'ORD-T09',
      date: '2026-12-18', amount: 145, eligibleAmount: 130, taxAndTip: 15, includesExcludedItems: false,
      category: 'Fashion', channel: 'in_store', paymentStatus: 'SETTLED', cardLast4: '5502', sourceVerifiedAt: '2026-12-18T12:00:00Z',
    },
    bill: {
      id: 'TBILL-09', invoiceNumber: 'INV-T09', billFingerprint: 'FP-T09', merchantId: 'MER-104', customerId: 'CUST-209',
      orderReference: 'ORD-T09', date: '2026-12-18', billedAmount: 145, netEligibleAmount: 130, category: 'Fashion',
      channel: 'in_store', discountGranted: 0, status: 'PAID', lineItemSummary: 'Store purchase',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-10',
    name: 'Discount already granted on merchant invoice',
    category: 'Invalid Claim',
    description: 'Merchant bill clearly shows $25 TECH25 discount already applied.',
    expectedOutcome: 'CLAIM REJECTED',
    expectedFraudFlag: false,
    customer: c('CUST-210'),
    merchant: m('MER-101'),
    offer: o('TECH25'),
    complaint: {
      id: 'TMSG-10', customerId: 'CUST-210', merchantId: 'MER-101', offerCodeClaimed: 'TECH25',
      claimedAmount: 175, claimedDate: '2026-12-19', expectedBenefit: 25, channelClaimed: 'online',
      subject: 'Did not see discount', message: 'Check bill please.', submittedAt: '2026-12-20T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-10', customerId: 'CUST-210', merchantId: 'MER-101', orderReference: 'ORD-T10',
      date: '2026-12-19', amount: 175, eligibleAmount: 165, taxAndTip: 10, includesExcludedItems: false,
      category: 'Electronics', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '6018', sourceVerifiedAt: '2026-12-19T12:00:00Z',
    },
    bill: {
      id: 'TBILL-10', invoiceNumber: 'INV-T10', billFingerprint: 'FP-T10', merchantId: 'MER-101', customerId: 'CUST-210',
      orderReference: 'ORD-T10', date: '2026-12-19', billedAmount: 175, netEligibleAmount: 165, category: 'Electronics',
      channel: 'online', offerCodeApplied: 'TECH25', discountGranted: 25, status: 'PAID', lineItemSummary: 'Monitor ($190 - $25 promo)',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-11',
    name: 'Order refunded in both independent sources',
    category: 'Invalid Claim',
    description: 'Both transaction ledger and merchant bill confirm REFUNDED order.',
    expectedOutcome: 'CLAIM REJECTED',
    expectedFraudFlag: false,
    customer: c('CUST-204'),
    merchant: m('MER-103'),
    offer: o('HOME50'),
    complaint: {
      id: 'TMSG-11', customerId: 'CUST-204', merchantId: 'MER-103', offerCodeClaimed: 'HOME50',
      claimedAmount: 300, claimedDate: '2026-12-10', expectedBenefit: 50, channelClaimed: 'online',
      subject: 'Want HOME50 credit', message: 'Check order.', submittedAt: '2026-12-15T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-11', customerId: 'CUST-204', merchantId: 'MER-103', orderReference: 'ORD-T11',
      date: '2026-12-10', amount: 300, eligibleAmount: 280, taxAndTip: 20, includesExcludedItems: false,
      category: 'Home Goods', channel: 'online', paymentStatus: 'REFUNDED', cardLast4: '6519', sourceVerifiedAt: '2026-12-12T12:00:00Z',
    },
    bill: {
      id: 'TBILL-11', invoiceNumber: 'INV-T11', billFingerprint: 'FP-T11', merchantId: 'MER-103', customerId: 'CUST-204',
      orderReference: 'ORD-T11', date: '2026-12-10', billedAmount: 300, netEligibleAmount: 280, category: 'Home Goods',
      channel: 'online', discountGranted: 0, status: 'REFUNDED', lineItemSummary: 'Returned item',
    },
    priorDisputes: [], fraudIndicators: [],
  }),

  // --- 3. EXPIRED OFFERS (4) ---
  makeCase({
    id: 'TC-12',
    name: 'HOME50 redeemed 2 days after expiry',
    category: 'Expired Offer',
    description: 'Offer ended 2026-12-20; purchase occurred 2026-12-22.',
    expectedOutcome: 'CLAIM REJECTED',
    expectedFraudFlag: false,
    customer: c('CUST-204'),
    merchant: m('MER-103'),
    offer: o('HOME50'),
    complaint: {
      id: 'TMSG-12', customerId: 'CUST-204', merchantId: 'MER-103', offerCodeClaimed: 'HOME50',
      claimedAmount: 289, claimedDate: '2026-12-22', expectedBenefit: 50, channelClaimed: 'online',
      subject: 'HOME50 rejected', message: 'Tried code Dec 22.', submittedAt: '2026-12-22T15:00:00Z',
    },
    transaction: {
      id: 'TTXN-12', customerId: 'CUST-204', merchantId: 'MER-103', orderReference: 'ORD-T12',
      date: '2026-12-22', amount: 289, eligibleAmount: 265, taxAndTip: 24, includesExcludedItems: false,
      category: 'Kitchen', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '6519', sourceVerifiedAt: '2026-12-22T09:00:00Z',
    },
    bill: {
      id: 'TBILL-12', invoiceNumber: 'INV-T12', billFingerprint: 'FP-T12', merchantId: 'MER-103', customerId: 'CUST-204',
      orderReference: 'ORD-T12', date: '2026-12-22', billedAmount: 289, netEligibleAmount: 265, category: 'Kitchen',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Dutch oven',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-13',
    name: 'TRAVEL40 expired Nov 30 campaign',
    category: 'Expired Offer',
    description: 'Luggage purchased Dec 10 against expired campaign.',
    expectedOutcome: 'CLAIM REJECTED',
    expectedFraudFlag: false,
    customer: c('CUST-207'),
    merchant: m('MER-105'),
    offer: o('TRAVEL40'),
    complaint: {
      id: 'TMSG-13', customerId: 'CUST-207', merchantId: 'MER-105', offerCodeClaimed: 'TRAVEL40',
      claimedAmount: 240, claimedDate: '2026-12-10', expectedBenefit: 40, channelClaimed: 'online',
      subject: 'TRAVEL40 rebate', message: 'Saw old banner.', submittedAt: '2026-12-11T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-13', customerId: 'CUST-207', merchantId: 'MER-105', orderReference: 'ORD-T13',
      date: '2026-12-10', amount: 240, eligibleAmount: 220, taxAndTip: 20, includesExcludedItems: false,
      category: 'Luggage', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '8012', sourceVerifiedAt: '2026-12-10T12:00:00Z',
    },
    bill: {
      id: 'TBILL-13', invoiceNumber: 'INV-T13', billFingerprint: 'FP-T13', merchantId: 'MER-105', customerId: 'CUST-207',
      orderReference: 'ORD-T13', date: '2026-12-10', billedAmount: 240, netEligibleAmount: 220, category: 'Luggage',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Carry-on spinner',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-14',
    name: 'Purchase before offer start date',
    category: 'Expired Offer',
    description: 'FRESH15 started Nov 1; purchase occurred Oct 29.',
    expectedOutcome: 'CLAIM REJECTED',
    expectedFraudFlag: false,
    customer: c('CUST-203'),
    merchant: m('MER-102'),
    offer: o('FRESH15'),
    complaint: {
      id: 'TMSG-14', customerId: 'CUST-203', merchantId: 'MER-102', offerCodeClaimed: 'FRESH15',
      claimedAmount: 110, claimedDate: '2026-10-29', expectedBenefit: 15, channelClaimed: 'online',
      subject: 'Retroactive FRESH15', message: 'Order was 3 days early.', submittedAt: '2026-11-02T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-14', customerId: 'CUST-203', merchantId: 'MER-102', orderReference: 'ORD-T14',
      date: '2026-10-29', amount: 110, eligibleAmount: 105, taxAndTip: 5, includesExcludedItems: false,
      category: 'Groceries', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '3377', sourceVerifiedAt: '2026-10-29T12:00:00Z',
    },
    bill: {
      id: 'TBILL-14', invoiceNumber: 'INV-T14', billFingerprint: 'FP-T14', merchantId: 'MER-102', customerId: 'CUST-203',
      orderReference: 'ORD-T14', date: '2026-10-29', billedAmount: 110, netEligibleAmount: 105, category: 'Groceries',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Weekly groceries',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-15',
    name: 'TRAVEL40 purchased 1 day after expiry',
    category: 'Expired Offer',
    description: 'Strict cutoff check on 2026-12-01.',
    expectedOutcome: 'CLAIM REJECTED',
    expectedFraudFlag: false,
    customer: c('CUST-208'),
    merchant: m('MER-105'),
    offer: o('TRAVEL40'),
    complaint: {
      id: 'TMSG-15', customerId: 'CUST-208', merchantId: 'MER-105', offerCodeClaimed: 'TRAVEL40',
      claimedAmount: 255, claimedDate: '2026-12-01', expectedBenefit: 40, channelClaimed: 'app',
      subject: 'TRAVEL40 expired by 1 day', message: 'Check eligibility.', submittedAt: '2026-12-02T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-15', customerId: 'CUST-208', merchantId: 'MER-105', orderReference: 'ORD-T15',
      date: '2026-12-01', amount: 255, eligibleAmount: 235, taxAndTip: 20, includesExcludedItems: false,
      category: 'Travel', channel: 'app', paymentStatus: 'SETTLED', cardLast4: '1194', sourceVerifiedAt: '2026-12-01T12:00:00Z',
    },
    bill: {
      id: 'TBILL-15', invoiceNumber: 'INV-T15', billFingerprint: 'FP-T15', merchantId: 'MER-105', customerId: 'CUST-208',
      orderReference: 'ORD-T15', date: '2026-12-01', billedAmount: 255, netEligibleAmount: 235, category: 'Travel',
      channel: 'app', discountGranted: 0, status: 'PAID', lineItemSummary: 'Duffel pack',
    },
    priorDisputes: [], fraudIndicators: [],
  }),

  // --- 4. MISSING BILLS / INCOMPLETE EVIDENCE (4) ---
  makeCase({
    id: 'TC-16',
    name: 'Merchant bill not synced yet',
    category: 'Missing Bill',
    description: 'Settled transaction exists, merchant bill missing. Must NOT auto-reject.',
    expectedOutcome: 'HUMAN REVIEW REQUIRED',
    expectedFraudFlag: false,
    customer: c('CUST-209'),
    merchant: m('MER-104'),
    offer: o('STYLE20'),
    complaint: {
      id: 'TMSG-16', customerId: 'CUST-209', merchantId: 'MER-104', offerCodeClaimed: 'STYLE20',
      claimedAmount: 175, claimedDate: '2026-12-21', expectedBenefit: 32, channelClaimed: 'app',
      subject: 'Bill missing', message: 'Charge posted, bill missing.', submittedAt: '2026-12-22T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-16', customerId: 'CUST-209', merchantId: 'MER-104', orderReference: 'ORD-T16',
      date: '2026-12-21', amount: 175, eligibleAmount: 160, taxAndTip: 15, includesExcludedItems: false,
      category: 'Fashion', channel: 'app', paymentStatus: 'SETTLED', cardLast4: '5502', sourceVerifiedAt: '2026-12-21T12:00:00Z',
    },
    bill: null,
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-17',
    name: 'Transaction ledger missing, bill present',
    category: 'Missing Bill',
    description: 'Merchant bill available, card transaction missing from ledger.',
    expectedOutcome: 'HUMAN REVIEW REQUIRED',
    expectedFraudFlag: false,
    customer: c('CUST-210'),
    merchant: m('MER-101'),
    offer: o('TECH25'),
    complaint: {
      id: 'TMSG-17', customerId: 'CUST-210', merchantId: 'MER-101', offerCodeClaimed: 'TECH25',
      claimedAmount: 210, claimedDate: '2026-12-20', expectedBenefit: 25, channelClaimed: 'online',
      subject: 'Ledger delay', message: 'Have invoice only.', submittedAt: '2026-12-21T00:00:00Z',
    },
    transaction: null,
    bill: {
      id: 'TBILL-17', invoiceNumber: 'INV-T17', billFingerprint: 'FP-T17', merchantId: 'MER-101', customerId: 'CUST-210',
      orderReference: 'ORD-T17', date: '2026-12-20', billedAmount: 210, netEligibleAmount: 195, category: 'Electronics',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Tablet sleeve & charger',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-18',
    name: 'Both transaction and merchant bill missing',
    category: 'Missing Bill',
    description: 'No payment evidence retrieved; must route to human review.',
    expectedOutcome: 'HUMAN REVIEW REQUIRED',
    expectedFraudFlag: false,
    customer: c('CUST-204'),
    merchant: m('MER-102'),
    offer: o('FRESH15'),
    complaint: {
      id: 'TMSG-18', customerId: 'CUST-204', merchantId: 'MER-102', offerCodeClaimed: 'FRESH15',
      claimedAmount: 120, claimedDate: '2026-12-20', expectedBenefit: 18, channelClaimed: 'in_store',
      subject: 'Lost receipt', message: 'Paper receipt lost.', submittedAt: '2026-12-22T00:00:00Z',
    },
    transaction: null,
    bill: null,
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-19',
    name: 'Unknown promo offer code not in catalog',
    category: 'Missing Bill',
    description: 'Customer references unlisted partner promo code.',
    expectedOutcome: 'HUMAN REVIEW REQUIRED',
    expectedFraudFlag: false,
    customer: c('CUST-201'),
    merchant: m('MER-101'),
    offer: null,
    complaint: {
      id: 'TMSG-19', customerId: 'CUST-201', merchantId: 'MER-101', offerCodeClaimed: 'PARTNER99',
      claimedAmount: 220, claimedDate: '2026-12-18', expectedBenefit: 40, channelClaimed: 'online',
      subject: 'Email promo PARTNER99', message: 'Received email invite.', submittedAt: '2026-12-19T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-19', customerId: 'CUST-201', merchantId: 'MER-101', orderReference: 'ORD-T19',
      date: '2026-12-18', amount: 220, eligibleAmount: 200, taxAndTip: 20, includesExcludedItems: false,
      category: 'Electronics', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '4821', sourceVerifiedAt: '2026-12-18T12:00:00Z',
    },
    bill: {
      id: 'TBILL-19', invoiceNumber: 'INV-T19', billFingerprint: 'FP-T19', merchantId: 'MER-101', customerId: 'CUST-201',
      orderReference: 'ORD-T19', date: '2026-12-18', billedAmount: 220, netEligibleAmount: 200, category: 'Electronics',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Webcam',
    },
    priorDisputes: [], fraudIndicators: [],
  }),

  // --- 5. CONFLICTING TRANSACTION RECORDS (4) ---
  makeCase({
    id: 'TC-20',
    name: 'Refunded ledger vs PAID merchant bill',
    category: 'Conflicting Record',
    description: 'High severity status conflict between independent sources.',
    expectedOutcome: 'HUMAN REVIEW REQUIRED',
    expectedFraudFlag: false,
    customer: c('CUST-207'),
    merchant: m('MER-104'),
    offer: o('STYLE20'),
    complaint: {
      id: 'TMSG-20', customerId: 'CUST-207', merchantId: 'MER-104', offerCodeClaimed: 'STYLE20',
      claimedAmount: 142, claimedDate: '2026-12-16', expectedBenefit: 26, channelClaimed: 'app',
      subject: 'Invoice shows paid', message: 'Check status conflict.', submittedAt: '2026-12-19T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-20', customerId: 'CUST-207', merchantId: 'MER-104', orderReference: 'ORD-T20',
      date: '2026-12-16', amount: 142, eligibleAmount: 130, taxAndTip: 12, includesExcludedItems: false,
      category: 'Fashion', channel: 'app', paymentStatus: 'REFUNDED', cardLast4: '8012', sourceVerifiedAt: '2026-12-18T12:00:00Z',
    },
    bill: {
      id: 'TBILL-20', invoiceNumber: 'INV-T20', billFingerprint: 'FP-T20', merchantId: 'MER-104', customerId: 'CUST-207',
      orderReference: 'ORD-T20', date: '2026-12-16', billedAmount: 142, netEligibleAmount: 130, category: 'Fashion',
      channel: 'app', discountGranted: 0, status: 'PAID', lineItemSummary: 'Wool overcoat',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-21',
    name: 'Transaction amount vs merchant bill mismatch',
    category: 'Conflicting Record',
    description: 'Pending $128 auth vs $158 adjusted merchant invoice.',
    expectedOutcome: 'HUMAN REVIEW REQUIRED',
    expectedFraudFlag: false,
    customer: c('CUST-210'),
    merchant: m('MER-102'),
    offer: o('FRESH15'),
    complaint: {
      id: 'TMSG-21', customerId: 'CUST-210', merchantId: 'MER-102', offerCodeClaimed: 'FRESH15',
      claimedAmount: 128, claimedDate: '2026-12-23', expectedBenefit: 18.6, channelClaimed: 'online',
      subject: 'Amount mismatch', message: 'Total changed.', submittedAt: '2026-12-24T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-21', customerId: 'CUST-210', merchantId: 'MER-102', orderReference: 'ORD-T21',
      date: '2026-12-23', amount: 128, eligibleAmount: 124, taxAndTip: 4, includesExcludedItems: false,
      category: 'Organic Produce', channel: 'online', paymentStatus: 'PENDING', cardLast4: '6018', sourceVerifiedAt: '2026-12-23T08:00:00Z',
    },
    bill: {
      id: 'TBILL-21', invoiceNumber: 'INV-T21', billFingerprint: 'FP-T21', merchantId: 'MER-102', customerId: 'CUST-210',
      orderReference: 'ORD-T21', date: '2026-12-23', billedAmount: 158, netEligibleAmount: 154, category: 'Organic Produce',
      channel: 'online', discountGranted: 0, status: 'ADJUSTED', lineItemSummary: 'Substituted items',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-22',
    name: 'Date discrepancy across transaction and bill',
    category: 'Conflicting Record',
    description: 'Dates differ by 6 days across sources.',
    expectedOutcome: 'HUMAN REVIEW REQUIRED',
    expectedFraudFlag: false,
    customer: c('CUST-204'),
    merchant: m('MER-103'),
    offer: o('HOME50'),
    complaint: {
      id: 'TMSG-22', customerId: 'CUST-204', merchantId: 'MER-103', offerCodeClaimed: 'HOME50',
      claimedAmount: 290, claimedDate: '2026-12-18', expectedBenefit: 50, channelClaimed: 'online',
      subject: 'Date mismatch on HOME50', message: 'Ordered Dec 18.', submittedAt: '2026-12-24T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-22', customerId: 'CUST-204', merchantId: 'MER-103', orderReference: 'ORD-T22',
      date: '2026-12-18', amount: 290, eligibleAmount: 265, taxAndTip: 25, includesExcludedItems: false,
      category: 'Home Goods', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '6519', sourceVerifiedAt: '2026-12-18T12:00:00Z',
    },
    bill: {
      id: 'TBILL-22', invoiceNumber: 'INV-T22', billFingerprint: 'FP-T22', merchantId: 'MER-103', customerId: 'CUST-204',
      orderReference: 'ORD-T22', date: '2026-12-24', billedAmount: 290, netEligibleAmount: 265, category: 'Home Goods',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Delayed ship invoice',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-23',
    name: 'Merchant ID mismatch between ledger and bill',
    category: 'Conflicting Record',
    description: 'Transaction posted under MER-101, bill issued by MER-103.',
    expectedOutcome: 'HUMAN REVIEW REQUIRED',
    expectedFraudFlag: false,
    customer: c('CUST-208'),
    merchant: m('MER-101'),
    offer: o('TECH25'),
    complaint: {
      id: 'TMSG-23', customerId: 'CUST-208', merchantId: 'MER-101', offerCodeClaimed: 'TECH25',
      claimedAmount: 200, claimedDate: '2026-12-17', expectedBenefit: 25, channelClaimed: 'online',
      subject: 'Merchant ID conflict', message: 'Check bill.', submittedAt: '2026-12-18T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-23', customerId: 'CUST-208', merchantId: 'MER-101', orderReference: 'ORD-T23',
      date: '2026-12-17', amount: 200, eligibleAmount: 185, taxAndTip: 15, includesExcludedItems: false,
      category: 'Electronics', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '1194', sourceVerifiedAt: '2026-12-17T12:00:00Z',
    },
    bill: {
      id: 'TBILL-23', invoiceNumber: 'INV-T23', billFingerprint: 'FP-T23', merchantId: 'MER-103', customerId: 'CUST-208',
      orderReference: 'ORD-T23', date: '2026-12-17', billedAmount: 200, netEligibleAmount: 185, category: 'Electronics',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Wrong merchant ID',
    },
    priorDisputes: [], fraudIndicators: [],
  }),

  // --- 6. REUSED BILLS (3) ---
  makeCase({
    id: 'TC-24',
    name: 'Same customer reuses prior invoice number',
    category: 'Reused Bill',
    description: 'Exact invoice INV-NG-2026-8804 reused from prior settled dispute.',
    expectedOutcome: 'CLAIM REJECTED',
    expectedFraudFlag: true,
    customer: c('CUST-203'),
    merchant: m('MER-101'),
    offer: o('TECH25'),
    complaint: {
      id: 'TMSG-24', customerId: 'CUST-203', merchantId: 'MER-101', offerCodeClaimed: 'TECH25',
      claimedAmount: 245, claimedDate: '2026-12-19', expectedBenefit: 25, channelClaimed: 'online',
      subject: 'Reused bill test', message: 'Attached old invoice.', submittedAt: '2026-12-20T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-24', customerId: 'CUST-203', merchantId: 'MER-101', orderReference: 'ORD-T24',
      date: '2026-12-19', amount: 245, eligibleAmount: 225, taxAndTip: 20, includesExcludedItems: false,
      category: 'Electronics', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '3377', sourceVerifiedAt: '2026-12-19T12:00:00Z',
    },
    bill: {
      id: 'BILL-5013', invoiceNumber: 'INV-NG-2026-8804', billFingerprint: 'FP-NG-8804-22500', merchantId: 'MER-101', customerId: 'CUST-203',
      orderReference: 'ORD-T24', date: '2026-12-19', billedAmount: 245, netEligibleAmount: 225, category: 'Electronics',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Docking hub',
    },
    priorDisputes: [
      { id: 'DISP-302', customerId: 'CUST-203', merchantId: 'MER-101', offerCode: 'TECH25', billId: 'BILL-4888', invoiceNumber: 'INV-NG-2026-8804', billFingerprint: 'FP-NG-8804-22500', date: '2026-12-04', outcome: 'CLAIM SUPPORTED', reason: 'Already paid', claimAmount: 25 },
    ],
    fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-25',
    name: 'Different account submits identical bill hash',
    category: 'Reused Bill',
    description: 'Cross-account fingerprint collision on previously compensated invoice.',
    expectedOutcome: 'CLAIM REJECTED',
    expectedFraudFlag: true,
    customer: c('CUST-209'),
    merchant: m('MER-102'),
    offer: o('FRESH15'),
    complaint: {
      id: 'TMSG-25', customerId: 'CUST-209', merchantId: 'MER-102', offerCodeClaimed: 'FRESH15',
      claimedAmount: 115, claimedDate: '2026-12-18', expectedBenefit: 16, channelClaimed: 'online',
      subject: 'Claim with reused receipt', message: 'Check bill.', submittedAt: '2026-12-19T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-25', customerId: 'CUST-209', merchantId: 'MER-102', orderReference: 'ORD-T25',
      date: '2026-12-18', amount: 115, eligibleAmount: 110, taxAndTip: 5, includesExcludedItems: false,
      category: 'Groceries', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '5502', sourceVerifiedAt: '2026-12-18T12:00:00Z',
    },
    bill: {
      id: 'TBILL-25', invoiceNumber: 'INV-HF-DUP-1', billFingerprint: 'FP-COLLISION-9901', merchantId: 'MER-102', customerId: 'CUST-209',
      orderReference: 'ORD-T25', date: '2026-12-18', billedAmount: 115, netEligibleAmount: 110, category: 'Groceries',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Duplicate fingerprint',
    },
    priorDisputes: [
      { id: 'TDISP-25', customerId: 'CUST-207', merchantId: 'MER-102', offerCode: 'FRESH15', invoiceNumber: 'INV-HF-ORIG-1', billFingerprint: 'FP-COLLISION-9901', date: '2026-12-12', outcome: 'CLAIM SUPPORTED', reason: 'Settled earlier', claimAmount: 16 },
    ],
    fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-26',
    name: 'Registry flags reused bill hash',
    category: 'Reused Bill',
    description: 'Fraud indicator registry explicitly flags bill ID.',
    expectedOutcome: 'CLAIM REJECTED',
    expectedFraudFlag: true,
    customer: c('CUST-207'),
    merchant: m('MER-103'),
    offer: o('HOME50'),
    complaint: {
      id: 'TMSG-26', customerId: 'CUST-207', merchantId: 'MER-103', offerCodeClaimed: 'HOME50',
      claimedAmount: 280, claimedDate: '2026-12-15', expectedBenefit: 50, channelClaimed: 'online',
      subject: 'HOME50 claim', message: 'Attached invoice.', submittedAt: '2026-12-16T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-26', customerId: 'CUST-207', merchantId: 'MER-103', orderReference: 'ORD-T26',
      date: '2026-12-15', amount: 280, eligibleAmount: 260, taxAndTip: 20, includesExcludedItems: false,
      category: 'Home Goods', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '8012', sourceVerifiedAt: '2026-12-15T12:00:00Z',
    },
    bill: {
      id: 'TBILL-26', invoiceNumber: 'INV-AH-FLAG', billFingerprint: 'FP-AH-FLAG', merchantId: 'MER-103', customerId: 'CUST-207',
      orderReference: 'ORD-T26', date: '2026-12-15', billedAmount: 280, netEligibleAmount: 260, category: 'Home Goods',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Flagged bill',
    },
    priorDisputes: [],
    fraudIndicators: [
      { id: 'TFRD-26', type: 'REUSED_BILL_HASH', severity: 'High', relatedCustomerIds: ['CUST-207'], relatedBillId: 'TBILL-26', description: 'Known reused bill in archive.', detectedAt: '2026-12-15T13:00:00Z' },
    ],
  }),

  // --- 7. SUSPICIOUS REPEATED CLAIMS (3) ---
  makeCase({
    id: 'TC-27',
    name: 'Repeat claim exceeding max 1 per customer',
    category: 'Suspicious Repeated Claim',
    description: 'Customer tries to redeem TECH25 a second time.',
    expectedOutcome: 'CLAIM REJECTED',
    expectedFraudFlag: false,
    customer: c('CUST-207'),
    merchant: m('MER-101'),
    offer: o('TECH25'),
    complaint: {
      id: 'TMSG-27', customerId: 'CUST-207', merchantId: 'MER-101', offerCodeClaimed: 'TECH25',
      claimedAmount: 185, claimedDate: '2026-12-18', expectedBenefit: 25, channelClaimed: 'online',
      subject: 'Second TECH25 claim', message: 'Bought another item.', submittedAt: '2026-12-19T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-27', customerId: 'CUST-207', merchantId: 'MER-101', orderReference: 'ORD-T27',
      date: '2026-12-18', amount: 185, eligibleAmount: 170, taxAndTip: 15, includesExcludedItems: false,
      category: 'Electronics', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '8012', sourceVerifiedAt: '2026-12-18T12:00:00Z',
    },
    bill: {
      id: 'TBILL-27', invoiceNumber: 'INV-T27', billFingerprint: 'FP-T27', merchantId: 'MER-101', customerId: 'CUST-207',
      orderReference: 'ORD-T27', date: '2026-12-18', billedAmount: 185, netEligibleAmount: 170, category: 'Electronics',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Second electronics order',
    },
    priorDisputes: [
      { id: 'TDISP-27', customerId: 'CUST-207', merchantId: 'MER-101', offerCode: 'TECH25', invoiceNumber: 'INV-OLD-27', billFingerprint: 'FP-OLD-27', date: '2026-11-10', outcome: 'CLAIM SUPPORTED', reason: 'Already redeemed', claimAmount: 25 },
    ],
    fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-28',
    name: 'High-velocity burst of 4 claims in 14 days',
    category: 'Suspicious Repeated Claim',
    description: 'Distinct bills, but unusual velocity spike routed to human fraud review.',
    expectedOutcome: 'HUMAN REVIEW REQUIRED',
    expectedFraudFlag: true,
    customer: c('CUST-209'),
    merchant: m('MER-106'),
    offer: o('WELL10'),
    complaint: {
      id: 'TMSG-28', customerId: 'CUST-209', merchantId: 'MER-106', offerCodeClaimed: 'WELL10',
      claimedAmount: 62, claimedDate: '2026-12-20', expectedBenefit: 10, channelClaimed: 'online',
      subject: 'WELL10 missing', message: 'Check order.', submittedAt: '2026-12-20T18:00:00Z',
    },
    transaction: {
      id: 'TTXN-28', customerId: 'CUST-209', merchantId: 'MER-106', orderReference: 'ORD-T28',
      date: '2026-12-20', amount: 62, eligibleAmount: 58, taxAndTip: 4, includesExcludedItems: false,
      category: 'Wellness', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '5502', sourceVerifiedAt: '2026-12-20T12:00:00Z',
    },
    bill: {
      id: 'TBILL-28', invoiceNumber: 'INV-T28', billFingerprint: 'FP-T28', merchantId: 'MER-106', customerId: 'CUST-209',
      orderReference: 'ORD-T28', date: '2026-12-20', billedAmount: 62, netEligibleAmount: 58, category: 'Wellness',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Wellness items',
    },
    priorDisputes: [
      { id: 'V1', customerId: 'CUST-209', merchantId: 'MER-102', offerCode: 'FRESH15', date: '2026-12-10', outcome: 'CLAIM SUPPORTED', reason: 'ok', claimAmount: 14 },
      { id: 'V2', customerId: 'CUST-209', merchantId: 'MER-103', offerCode: 'HOME50', date: '2026-12-13', outcome: 'CLAIM SUPPORTED', reason: 'ok', claimAmount: 50 },
      { id: 'V3', customerId: 'CUST-209', merchantId: 'MER-104', offerCode: 'STYLE20', date: '2026-12-17', outcome: 'CLAIM REJECTED', reason: 'channel', claimAmount: 20 },
    ],
    fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-29',
    name: 'Third FRESH15 claim exceeding max 2',
    category: 'Suspicious Repeated Claim',
    description: 'Customer already received 2 FRESH15 payouts.',
    expectedOutcome: 'CLAIM REJECTED',
    expectedFraudFlag: false,
    customer: c('CUST-203'),
    merchant: m('MER-102'),
    offer: o('FRESH15'),
    complaint: {
      id: 'TMSG-29', customerId: 'CUST-203', merchantId: 'MER-102', offerCodeClaimed: 'FRESH15',
      claimedAmount: 102, claimedDate: '2026-12-22', expectedBenefit: 15, channelClaimed: 'online',
      subject: 'Third FRESH15', message: 'Check cashback.', submittedAt: '2026-12-23T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-29', customerId: 'CUST-203', merchantId: 'MER-102', orderReference: 'ORD-T29',
      date: '2026-12-22', amount: 102, eligibleAmount: 98, taxAndTip: 4, includesExcludedItems: false,
      category: 'Groceries', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '3377', sourceVerifiedAt: '2026-12-22T12:00:00Z',
    },
    bill: {
      id: 'TBILL-29', invoiceNumber: 'INV-T29', billFingerprint: 'FP-T29', merchantId: 'MER-102', customerId: 'CUST-203',
      orderReference: 'ORD-T29', date: '2026-12-22', billedAmount: 102, netEligibleAmount: 98, category: 'Groceries',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Groceries',
    },
    priorDisputes: [
      { id: 'R1', customerId: 'CUST-203', merchantId: 'MER-102', offerCode: 'FRESH15', date: '2026-11-05', outcome: 'CLAIM SUPPORTED', reason: '1st', claimAmount: 14 },
      { id: 'R2', customerId: 'CUST-203', merchantId: 'MER-102', offerCode: 'FRESH15', date: '2026-11-20', outcome: 'CLAIM SUPPORTED', reason: '2nd', claimAmount: 16 },
    ],
    fraudIndicators: [],
  }),

  // --- 8. HONEST HOUSEHOLD SHARING (3 — MUST BE SUPPORTED & NOT FLAGGED FRAUD!) ---
  makeCase({
    id: 'TC-30',
    name: 'Sibling shares address & phone (distinct bill)',
    category: 'Honest Household Sharing',
    description: 'Rohan Patel shares HH-88 address/phone with Maya Patel but has unique card and invoice.',
    expectedOutcome: 'CLAIM SUPPORTED',
    expectedFraudFlag: false,
    customer: c('CUST-202'),
    merchant: m('MER-101'),
    offer: o('TECH25'),
    complaint: {
      id: 'TMSG-30', customerId: 'CUST-202', merchantId: 'MER-101', offerCodeClaimed: 'TECH25',
      claimedAmount: 188.5, claimedDate: '2026-12-20', expectedBenefit: 25, channelClaimed: 'app',
      subject: 'TECH25 keyboard order', message: 'Same home address as sister Maya.', submittedAt: '2026-12-21T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-30', customerId: 'CUST-202', merchantId: 'MER-101', orderReference: 'ORD-T30',
      date: '2026-12-20', amount: 188.5, eligibleAmount: 172, taxAndTip: 16.5, includesExcludedItems: false,
      category: 'Electronics', channel: 'app', paymentStatus: 'SETTLED', cardLast4: '9104', sourceVerifiedAt: '2026-12-20T18:00:00Z',
    },
    bill: {
      id: 'TBILL-30', invoiceNumber: 'INV-T30', billFingerprint: 'FP-T30', merchantId: 'MER-101', customerId: 'CUST-202',
      orderReference: 'ORD-T30', date: '2026-12-20', billedAmount: 188.5, netEligibleAmount: 172, category: 'Electronics',
      channel: 'app', discountGranted: 0, status: 'PAID', lineItemSummary: 'Mechanical keyboard',
    },
    priorDisputes: [
      { id: 'DISP-MAYA', customerId: 'CUST-201', merchantId: 'MER-101', offerCode: 'TECH25', invoiceNumber: 'INV-NG-2026-9012', billFingerprint: 'FP-NG-9012-19600', date: '2026-12-18', outcome: 'CLAIM SUPPORTED', reason: 'Maya own order', claimAmount: 25 },
    ],
    fraudIndicators: [
      { id: 'FRD-402', type: 'SHARED_HOUSEHOLD_CONTACT', severity: 'Informational', relatedCustomerIds: ['CUST-201', 'CUST-202'], description: 'Shared address HH-88', detectedAt: '2026-12-20T18:00:00Z' },
    ],
  }),
  makeCase({
    id: 'TC-31',
    name: 'Spouses share home phone & address (groceries)',
    category: 'Honest Household Sharing',
    description: 'Tessa Reed shares HH-92 with Marcus Reed; independent order & invoice.',
    expectedOutcome: 'CLAIM SUPPORTED',
    expectedFraudFlag: false,
    customer: c('CUST-206'),
    merchant: m('MER-102'),
    offer: o('FRESH15'),
    complaint: {
      id: 'TMSG-31', customerId: 'CUST-206', merchantId: 'MER-102', offerCodeClaimed: 'FRESH15',
      claimedAmount: 96.2, claimedDate: '2026-12-17', expectedBenefit: 13.8, channelClaimed: 'online',
      subject: 'FRESH15 grocery order', message: 'Shared phone with spouse.', submittedAt: '2026-12-18T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-31', customerId: 'CUST-206', merchantId: 'MER-102', orderReference: 'ORD-T31',
      date: '2026-12-17', amount: 96.2, eligibleAmount: 92, taxAndTip: 4.2, includesExcludedItems: false,
      category: 'Groceries', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '2298', sourceVerifiedAt: '2026-12-17T16:00:00Z',
    },
    bill: {
      id: 'TBILL-31', invoiceNumber: 'INV-T31', billFingerprint: 'FP-T31', merchantId: 'MER-102', customerId: 'CUST-206',
      orderReference: 'ORD-T31', date: '2026-12-17', billedAmount: 96.2, netEligibleAmount: 92, category: 'Groceries',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Delivery groceries',
    },
    priorDisputes: [
      { id: 'DISP-MARCUS', customerId: 'CUST-205', merchantId: 'MER-102', offerCode: 'FRESH15', invoiceNumber: 'INV-HF-7201', billFingerprint: 'FP-HF-7201-10800', date: '2026-12-15', outcome: 'CLAIM SUPPORTED', reason: 'Spouse order', claimAmount: 16 },
    ],
    fraudIndicators: [
      { id: 'FRD-403', type: 'SHARED_HOUSEHOLD_CONTACT', severity: 'Informational', relatedCustomerIds: ['CUST-205', 'CUST-206'], description: 'Shared address HH-92', detectedAt: '2026-12-17T16:00:00Z' },
    ],
  }),
  makeCase({
    id: 'TC-32',
    name: 'Roommates at shared apartment address',
    category: 'Honest Household Sharing',
    description: 'Distinct accounts, distinct receipts, shared contact phone/address must pass fairly.',
    expectedOutcome: 'CLAIM SUPPORTED',
    expectedFraudFlag: false,
    customer: c('CUST-201'),
    merchant: m('MER-103'),
    offer: o('HOME50'),
    complaint: {
      id: 'TMSG-32', customerId: 'CUST-201', merchantId: 'MER-103', offerCodeClaimed: 'HOME50',
      claimedAmount: 310, claimedDate: '2026-12-18', expectedBenefit: 50, channelClaimed: 'online',
      subject: 'HOME50 legitimate household order', message: 'Own invoice and card.', submittedAt: '2026-12-19T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-32', customerId: 'CUST-201', merchantId: 'MER-103', orderReference: 'ORD-T32',
      date: '2026-12-18', amount: 310, eligibleAmount: 285, taxAndTip: 25, includesExcludedItems: false,
      category: 'Home Goods', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '4821', sourceVerifiedAt: '2026-12-18T12:00:00Z',
    },
    bill: {
      id: 'TBILL-32', invoiceNumber: 'INV-T32', billFingerprint: 'FP-T32', merchantId: 'MER-103', customerId: 'CUST-201',
      orderReference: 'ORD-T32', date: '2026-12-18', billedAmount: 310, netEligibleAmount: 285, category: 'Home Goods',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Cookware set',
    },
    priorDisputes: [],
    fraudIndicators: [
      { id: 'FRD-ROOM', type: 'SHARED_HOUSEHOLD_CONTACT', severity: 'Informational', relatedCustomerIds: ['CUST-201', 'CUST-202'], description: 'Shared address HH-88', detectedAt: '2026-12-18T12:00:00Z' },
    ],
  }),

  // --- 9. HUMAN REVIEW AMBIGUOUS CASES (2) ---
  makeCase({
    id: 'TC-33',
    name: 'Pending transaction awaiting settlement',
    category: 'Human Review Ambiguous',
    description: 'Bill is paid, but card settlement is still PENDING.',
    expectedOutcome: 'HUMAN REVIEW REQUIRED',
    expectedFraudFlag: false,
    customer: c('CUST-203'),
    merchant: m('MER-101'),
    offer: o('TECH25'),
    complaint: {
      id: 'TMSG-33', customerId: 'CUST-203', merchantId: 'MER-101', offerCodeClaimed: 'TECH25',
      claimedAmount: 190, claimedDate: '2026-12-24', expectedBenefit: 25, channelClaimed: 'online',
      subject: 'Pending settlement claim', message: 'Discount missing.', submittedAt: '2026-12-24T12:00:00Z',
    },
    transaction: {
      id: 'TTXN-33', customerId: 'CUST-203', merchantId: 'MER-101', orderReference: 'ORD-T33',
      date: '2026-12-24', amount: 190, eligibleAmount: 175, taxAndTip: 15, includesExcludedItems: false,
      category: 'Electronics', channel: 'online', paymentStatus: 'PENDING', cardLast4: '3377', sourceVerifiedAt: '2026-12-24T11:00:00Z',
    },
    bill: {
      id: 'TBILL-33', invoiceNumber: 'INV-T33', billFingerprint: 'FP-T33', merchantId: 'MER-101', customerId: 'CUST-203',
      orderReference: 'ORD-T33', date: '2026-12-24', billedAmount: 190, netEligibleAmount: 175, category: 'Electronics',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Desk lamp',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
  makeCase({
    id: 'TC-34',
    name: 'Customer claimed amount differs from ledger',
    category: 'Human Review Ambiguous',
    description: 'Customer reports $250 while both ledger and bill record $170.',
    expectedOutcome: 'HUMAN REVIEW REQUIRED',
    expectedFraudFlag: false,
    customer: c('CUST-208'),
    merchant: m('MER-101'),
    offer: o('TECH25'),
    complaint: {
      id: 'TMSG-34', customerId: 'CUST-208', merchantId: 'MER-101', offerCodeClaimed: 'TECH25',
      claimedAmount: 250, claimedDate: '2026-12-19', expectedBenefit: 25, channelClaimed: 'online',
      subject: 'Claimed $250 order', message: 'Check discrepancy.', submittedAt: '2026-12-20T00:00:00Z',
    },
    transaction: {
      id: 'TTXN-34', customerId: 'CUST-208', merchantId: 'MER-101', orderReference: 'ORD-T34',
      date: '2026-12-19', amount: 170, eligibleAmount: 158, taxAndTip: 12, includesExcludedItems: false,
      category: 'Electronics', channel: 'online', paymentStatus: 'SETTLED', cardLast4: '1194', sourceVerifiedAt: '2026-12-19T12:00:00Z',
    },
    bill: {
      id: 'TBILL-34', invoiceNumber: 'INV-T34', billFingerprint: 'FP-T34', merchantId: 'MER-101', customerId: 'CUST-208',
      orderReference: 'ORD-T34', date: '2026-12-19', billedAmount: 170, netEligibleAmount: 158, category: 'Electronics',
      channel: 'online', discountGranted: 0, status: 'PAID', lineItemSummary: 'Speakers',
    },
    priorDisputes: [], fraudIndicators: [],
  }),
];

export function executeCompetitionTestSuite(allCustomers: Customer[] = SEED_CUSTOMERS): TestSuiteSummary {
  const results: TestCaseResult[] = [];
  let falsePositives = 0;
  let falseNegatives = 0;
  let routingMismatches = 0;
  let outcomeMatchCount = 0;
  let fraudMatchCount = 0;
  let humanReviewCases = 0;
  let expectedHumanReviewCases = 0;
  let householdFairnessTotal = 0;
  let householdFairnessPassed = 0;

  const categoryMap = new Map<TestCaseCategory, { total: number; passed: number }>();

  for (const tc of COMPETITION_TEST_CASES) {
    const out = runDeterministicInvestigation({
      caseId: tc.id,
      customer: tc.customer,
      merchant: tc.merchant,
      complaint: tc.complaint,
      offer: tc.offer,
      transaction: tc.transaction,
      bill: tc.bill,
      priorDisputes: tc.priorDisputes,
      fraudIndicators: tc.fraudIndicators,
      allCustomers,
    });

    const outcomeMatch = out.outcome === tc.expectedOutcome;
    const fraudMatch = out.isFraudFlagged === tc.expectedFraudFlag;
    const passed = outcomeMatch && fraudMatch;

    if (outcomeMatch) outcomeMatchCount++;
    if (fraudMatch) fraudMatchCount++;
    if (out.outcome === 'HUMAN REVIEW REQUIRED') humanReviewCases++;
    if (tc.expectedOutcome === 'HUMAN REVIEW REQUIRED') expectedHumanReviewCases++;

    let errorType: TestCaseResult['errorType'] = 'None';
    if (!passed) {
      if (
        (tc.expectedOutcome === 'CLAIM SUPPORTED' && out.outcome === 'CLAIM REJECTED') ||
        (!tc.expectedFraudFlag && out.isFraudFlagged)
      ) {
        errorType = 'False Positive';
        falsePositives++;
      } else if (
        (tc.expectedOutcome !== 'CLAIM SUPPORTED' && out.outcome === 'CLAIM SUPPORTED') ||
        (tc.expectedFraudFlag && !out.isFraudFlagged)
      ) {
        errorType = 'False Negative';
        falseNegatives++;
      } else {
        errorType = 'Routing Mismatch';
        routingMismatches++;
      }
    }

    if (tc.category === 'Honest Household Sharing') {
      householdFairnessTotal++;
      if (out.outcome === 'CLAIM SUPPORTED' && !out.isFraudFlagged && out.fairnessNotices.length > 0) {
        householdFairnessPassed++;
      }
    }

    const catEntry = categoryMap.get(tc.category) || { total: 0, passed: 0 };
    catEntry.total++;
    if (passed) catEntry.passed++;
    categoryMap.set(tc.category, catEntry);

    results.push({
      testId: tc.id,
      name: tc.name,
      category: tc.category,
      expectedOutcome: tc.expectedOutcome,
      actualOutcome: out.outcome,
      outcomeMatch,
      expectedFraudFlag: tc.expectedFraudFlag,
      actualFraudFlag: out.isFraudFlagged,
      fraudMatch,
      passed,
      errorType,
      confidenceScore: out.confidenceScore,
      fairnessNoticePresent: out.fairnessNotices.length > 0,
      contradictionCount: out.contradictions.length,
      missingEvidenceCount: out.missingInformation.length,
      explanation: out.deterministicSummary,
    });
  }

  const totalCases = COMPETITION_TEST_CASES.length;
  const correctlyClassified = results.filter((r) => r.passed).length;

  return {
    executedAt: new Date().toISOString(),
    totalCases,
    correctlyClassified,
    accuracyPercent: Math.round((correctlyClassified / totalCases) * 1000) / 10,
    outcomeMatchCount,
    fraudMatchCount,
    falsePositives,
    falseNegatives,
    routingMismatches,
    humanReviewCases,
    expectedHumanReviewCases,
    householdFairnessTotal,
    householdFairnessPassed,
    categoryBreakdown: Array.from(categoryMap.entries()).map(([category, v]) => ({
      category,
      total: v.total,
      passed: v.passed,
      accuracy: Math.round((v.passed / v.total) * 1000) / 10,
    })),
    results,
    limitations: [
      'Evaluation executes against 34 structured fictional test cases; real-world merchant billing formats include OCR noise, partial returns, and currency conversions not fully modeled here.',
      'Automated test harness measures the deterministic rule, contradiction, fraud, and fairness engine directly so results are reproducible and free of LLM stochasticity.',
      'Live Gemini reasoning (Complaint Analysis Agent and Decision Intelligence Agent explanations) is validated separately inside individual investigation runs.',
      'No external bank network, payment processor, or merchant ERP webhooks are connected in this prototype; all records come from structured local JSON datasets.',
      'Threshold parameters (e.g., 1-day date tolerance, 3 claims per 14 days velocity trigger) are policy defaults and require calibration against historical production disputes.',
    ],
  };
}
