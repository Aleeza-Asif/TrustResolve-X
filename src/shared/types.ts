export type EvidenceStatus = 'Verified' | 'Conflicting' | 'Missing' | 'Unverified';

export type DecisionOutcome =
  | 'CLAIM SUPPORTED'
  | 'CLAIM REJECTED'
  | 'HUMAN REVIEW REQUIRED';

export type DisputeStatus =
  | 'Open'
  | 'Under Investigation'
  | 'Awaiting Human Review'
  | 'Resolved'
  | 'Reopened';

export type EvidenceSourceType =
  | 'Promotional Offer Catalog'
  | 'Customer Transaction Ledger'
  | 'Merchant Billing System'
  | 'Customer Complaint Message'
  | 'Previous Dispute History'
  | 'Fraud Indicator Registry'
  | 'Customer Supplemental Evidence';

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  householdId?: string;
  accountCreatedAt: string;
  tier: 'Standard' | 'Plus' | 'Business';
}

export interface Merchant {
  id: string;
  name: string;
  category: string;
  city: string;
  trustScoreNote: string;
  billingSyncDelayHours: number;
}

export interface PromotionalOffer {
  id: string;
  code: string;
  title: string;
  merchantId: string;
  merchantName: string;
  discountType: 'percentage' | 'fixed' | 'cashback';
  discountValue: number;
  maxDiscountCap?: number;
  minSpend: number;
  validFrom: string;
  validUntil: string;
  eligibleCategories: string[];
  eligibleChannels: Array<'online' | 'in_store' | 'app'>;
  maxClaimsPerCustomer: number;
  excludesGiftCards: boolean;
  termsSummary: string;
}

export interface TransactionRecord {
  id: string;
  customerId: string;
  merchantId: string;
  orderReference: string;
  date: string;
  amount: number;
  eligibleAmount: number;
  taxAndTip: number;
  includesExcludedItems: boolean;
  category: string;
  channel: 'online' | 'in_store' | 'app';
  paymentStatus: 'SETTLED' | 'PENDING' | 'VOIDED' | 'REFUNDED';
  cardLast4: string;
  sourceVerifiedAt: string;
}

export interface MerchantBillRecord {
  id: string;
  invoiceNumber: string;
  billFingerprint: string;
  merchantId: string;
  customerId: string;
  orderReference: string;
  date: string;
  billedAmount: number;
  netEligibleAmount: number;
  category: string;
  channel: 'online' | 'in_store' | 'app';
  offerCodeApplied?: string;
  discountGranted: number;
  status: 'PAID' | 'CANCELLED' | 'REFUNDED' | 'ADJUSTED';
  lineItemSummary: string;
}

export interface ComplaintMessage {
  id: string;
  customerId: string;
  merchantId: string;
  offerCodeClaimed: string;
  claimedOrderRef?: string;
  claimedBillId?: string;
  claimedTransactionId?: string;
  claimedAmount: number;
  claimedDate: string;
  expectedBenefit: number;
  channelClaimed: 'online' | 'in_store' | 'app';
  subject: string;
  message: string;
  submittedAt: string;
}

export interface PreviousDisputeRecord {
  id: string;
  customerId: string;
  merchantId: string;
  offerCode: string;
  billId?: string;
  invoiceNumber?: string;
  billFingerprint?: string;
  transactionId?: string;
  date: string;
  outcome: DecisionOutcome;
  reason: string;
  claimAmount: number;
}

export interface FraudIndicatorRecord {
  id: string;
  type:
    | 'REUSED_BILL_HASH'
    | 'DUPLICATE_INVOICE'
    | 'VELOCITY_SPIKE'
    | 'SHARED_HOUSEHOLD_CONTACT'
    | 'AMOUNT_TAMPER_PATTERN';
  severity: 'High' | 'Medium' | 'Informational';
  relatedCustomerIds: string[];
  relatedBillId?: string;
  relatedOfferCode?: string;
  description: string;
  detectedAt: string;
  fairnessNote?: string;
}

export interface SupplementalEvidence {
  id: string;
  submittedAt: string;
  submittedBy: string;
  type: 'merchant_bill' | 'transaction_receipt' | 'bank_statement' | 'customer_note' | 'merchant_correction';
  summary: string;
  billId?: string;
  invoiceNumber?: string;
  transactionId?: string;
  verifiedAmount?: number;
  verifiedDate?: string;
  paymentStatus?: 'SETTLED' | 'PENDING' | 'VOIDED' | 'REFUNDED';
  billStatus?: 'PAID' | 'CANCELLED' | 'REFUNDED' | 'ADJUSTED';
  offerCode?: string;
  category?: string;
  channel?: 'online' | 'in_store' | 'app';
  includesExcludedItems?: boolean;
  eligibleAmount?: number;
  billFingerprint?: string;
}

export interface EvidenceItem {
  id: string;
  sourceId: string;
  sourceType: EvidenceSourceType;
  label: string;
  value: string;
  status: EvidenceStatus;
  details: string;
  independentSource: boolean;
  checked: boolean;
  timestamp: string;
}

export interface VerificationCheck {
  id: string;
  name: string;
  category:
    | 'source_integrity'
    | 'offer_eligibility'
    | 'min_spend'
    | 'expiry'
    | 'duplicate_bill'
    | 'contradiction'
    | 'missing_evidence'
    | 'repeated_claim'
    | 'fairness_guardrail';
  passed: boolean;
  status: EvidenceStatus;
  summary: string;
  expectedValue?: string;
  actualValue?: string;
  sourceIds: string[];
  isCritical: boolean;
}

export interface FraudFinding {
  id: string;
  rule: string;
  severity: 'High' | 'Medium' | 'Informational' | 'None';
  isFraudSignal: boolean;
  fairnessProtected: boolean;
  description: string;
  sourceIds: string[];
}

export interface ContradictionItem {
  id: string;
  field: string;
  severity: 'High' | 'Medium' | 'Low';
  sourceAId: string;
  sourceALabel: string;
  sourceAValue: string;
  sourceBId: string;
  sourceBLabel: string;
  sourceBValue: string;
  explanation: string;
}

export interface AgentStepLog {
  agentId: string;
  agentName:
    | 'Complaint Analysis Agent'
    | 'Evidence Collection Agent'
    | 'Offer Verification Agent'
    | 'Contradiction Detection Agent'
    | 'Fraud Pattern Detection Agent'
    | 'Decision Intelligence Agent'
    | 'Human Review Agent';
  role: string;
  mode: 'Gemini AI' | 'Deterministic' | 'AI + Deterministic' | 'Human Routing';
  status: 'completed' | 'warning' | 'flagged' | 'skipped';
  startedAt: string;
  completedAt: string;
  durationMs: number;
  summary: string;
  inputsUsed: string[];
  outputs: string[];
  evidenceRefs: string[];
  aiError?: string;
}

export interface DecisionReport {
  outcome: DecisionOutcome;
  confidenceScore: number; // 0-100 strictly calculated from evidence
  confidenceLevel: 'High' | 'Medium' | 'Low';
  confidenceBasis: string;
  investigationSummary: string;
  supportingEvidence: string[];
  contradictingEvidence: string[];
  missingInformation: string[];
  verificationHighlights: string[];
  decisionExplanation: string;
  recommendedNextAction: string;
  humanReviewReasons: string[];
  generatedBy: 'gemini+deterministic' | 'deterministic_fallback';
  aiModelUsed?: string;
  aiNotice?: string;
  changeSummary?: string;
  decidedAt: string;
}

export interface GraphNode {
  id: string;
  stage:
    | 'Customer'
    | 'Complaint'
    | 'Merchant'
    | 'Offer'
    | 'Transaction'
    | 'Bill'
    | 'Verification'
    | 'Decision';
  label: string;
  sublabel: string;
  sourceId: string;
  status: EvidenceStatus | DecisionOutcome | 'Info';
  details: string;
  column: number;
  row: number;
}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  type: 'normal' | 'verified' | 'conflict' | 'missing' | 'fairness';
}

export interface AuditHistoryEntry {
  version: number;
  timestamp: string;
  event: string;
  actor: string;
  previousOutcome?: DecisionOutcome;
  newOutcome: DecisionOutcome;
  previousConfidence?: number;
  newConfidence: number;
  changeExplanation: string;
  supplementalEvidenceId?: string;
  snapshotDecision?: DecisionReport;
}

export interface HumanReviewDecision {
  reviewerName: string;
  reviewedAt: string;
  action: 'APPROVE_SUPPORTED' | 'CONFIRM_REJECTED' | 'REQUEST_MORE_EVIDENCE';
  finalOutcome: DecisionOutcome;
  notes: string;
}

export interface InvestigationCase {
  id: string;
  title: string;
  version: number;
  reopenedCount: number;
  status: DisputeStatus;
  createdAt: string;
  updatedAt: string;
  categoryTag: string;
  customer: Customer;
  merchant: Merchant;
  complaint: ComplaintMessage;
  offer: PromotionalOffer | null;
  transaction: TransactionRecord | null;
  bill: MerchantBillRecord | null;
  relatedPriorDisputes: PreviousDisputeRecord[];
  relatedFraudIndicators: FraudIndicatorRecord[];
  supplementalEvidence: SupplementalEvidence[];
  extractedPlan?: {
    statedIssue: string;
    extractedEntities: string[];
    investigationPlan: string[];
    uncertainties: string[];
    aiStatus: 'live' | 'unavailable';
    aiError?: string;
  };
  evidenceItems: EvidenceItem[];
  verificationChecks: VerificationCheck[];
  contradictions: ContradictionItem[];
  fraudFindings: FraudFinding[];
  fairnessNotices: string[];
  agentLogs: AgentStepLog[];
  decision: DecisionReport;
  evidenceGraph: {
    nodes: GraphNode[];
    edges: GraphEdge[];
  };
  auditHistory: AuditHistoryEntry[];
  humanReviewQueueItem?: {
    queuedAt: string;
    priority: 'High' | 'Medium' | 'Low';
    reasons: string[];
    assignedTo?: string;
    checklist: string[];
    resolution?: HumanReviewDecision;
  };
  independentSourcesChecked: string[];
  sourcesUnavailable: string[];
  isFraudFlagged: boolean;
}

export interface NewInvestigationInput {
  customerId: string;
  merchantId: string;
  offerCode: string;
  claimedOrderRef?: string;
  claimedTransactionId?: string;
  claimedBillId?: string;
  claimedAmount: number;
  claimedDate: string;
  expectedBenefit: number;
  channelClaimed: 'online' | 'in_store' | 'app';
  subject: string;
  message: string;
}

export type TestCaseCategory =
  | 'Valid Claim'
  | 'Invalid Claim'
  | 'Expired Offer'
  | 'Missing Bill'
  | 'Conflicting Record'
  | 'Reused Bill'
  | 'Suspicious Repeated Claim'
  | 'Honest Household Sharing'
  | 'Human Review Ambiguous';

export interface CompetitionTestCase {
  id: string;
  name: string;
  category: TestCaseCategory;
  description: string;
  expectedOutcome: DecisionOutcome;
  expectedFraudFlag: boolean;
  customer: Customer;
  merchant: Merchant;
  offer: PromotionalOffer | null;
  complaint: ComplaintMessage;
  transaction: TransactionRecord | null;
  bill: MerchantBillRecord | null;
  priorDisputes: PreviousDisputeRecord[];
  fraudIndicators: FraudIndicatorRecord[];
}

export interface TestCaseResult {
  testId: string;
  name: string;
  category: TestCaseCategory;
  expectedOutcome: DecisionOutcome;
  actualOutcome: DecisionOutcome;
  outcomeMatch: boolean;
  expectedFraudFlag: boolean;
  actualFraudFlag: boolean;
  fraudMatch: boolean;
  passed: boolean;
  errorType: 'None' | 'False Positive' | 'False Negative' | 'Routing Mismatch';
  confidenceScore: number;
  fairnessNoticePresent: boolean;
  contradictionCount: number;
  missingEvidenceCount: number;
  explanation: string;
}

export interface TestSuiteSummary {
  executedAt: string;
  totalCases: number;
  correctlyClassified: number;
  accuracyPercent: number;
  outcomeMatchCount: number;
  fraudMatchCount: number;
  falsePositives: number;
  falseNegatives: number;
  routingMismatches: number;
  humanReviewCases: number;
  expectedHumanReviewCases: number;
  householdFairnessTotal: number;
  householdFairnessPassed: number;
  categoryBreakdown: Array<{
    category: TestCaseCategory;
    total: number;
    passed: number;
    accuracy: number;
  }>;
  results: TestCaseResult[];
  limitations: string[];
}

export interface DatasetBundle {
  customers: Customer[];
  merchants: Merchant[];
  offers: PromotionalOffer[];
  transactions: TransactionRecord[];
  bills: MerchantBillRecord[];
  priorDisputes: PreviousDisputeRecord[];
  fraudIndicators: FraudIndicatorRecord[];
}
