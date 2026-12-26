import type {
  AgentStepLog,
  ComplaintMessage,
  ContradictionItem,
  Customer,
  DecisionOutcome,
  DecisionReport,
  EvidenceItem,
  FraudFinding,
  FraudIndicatorRecord,
  GraphEdge,
  GraphNode,
  Merchant,
  MerchantBillRecord,
  PreviousDisputeRecord,
  PromotionalOffer,
  SupplementalEvidence,
  TransactionRecord,
  VerificationCheck,
} from './types.ts';

export interface DeterministicEngineInput {
  caseId: string;
  customer: Customer;
  merchant: Merchant;
  complaint: ComplaintMessage;
  offer: PromotionalOffer | null;
  transaction: TransactionRecord | null;
  bill: MerchantBillRecord | null;
  priorDisputes: PreviousDisputeRecord[];
  fraudIndicators: FraudIndicatorRecord[];
  supplementalEvidence?: SupplementalEvidence[];
  allCustomers?: Customer[];
}

export interface DeterministicEngineOutput {
  effectiveTransaction: TransactionRecord | null;
  effectiveBill: MerchantBillRecord | null;
  evidenceItems: EvidenceItem[];
  verificationChecks: VerificationCheck[];
  contradictions: ContradictionItem[];
  fraudFindings: FraudFinding[];
  fairnessNotices: string[];
  outcome: DecisionOutcome;
  confidenceScore: number;
  confidenceLevel: 'High' | 'Medium' | 'Low';
  confidenceBasis: string;
  supportingEvidence: string[];
  contradictingEvidence: string[];
  missingInformation: string[];
  verificationHighlights: string[];
  humanReviewReasons: string[];
  isFraudFlagged: boolean;
  independentSourcesChecked: string[];
  sourcesUnavailable: string[];
  evidenceGraph: { nodes: GraphNode[]; edges: GraphEdge[] };
  deterministicSummary: string;
  deterministicExplanation: string;
  deterministicNextAction: string;
  deterministicAgentLogs: AgentStepLog[];
}

function dayDiff(dateA: string, dateB: string): number {
  const a = new Date(dateA + 'T00:00:00Z').getTime();
  const b = new Date(dateB + 'T00:00:00Z').getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 999;
  return Math.round(Math.abs(a - b) / 86400000);
}

function formatMoney(v: number): string {
  return `$${v.toFixed(2)}`;
}

export function applySupplementalEvidence(
  transaction: TransactionRecord | null,
  bill: MerchantBillRecord | null,
  complaint: ComplaintMessage,
  customer: Customer,
  merchant: Merchant,
  supplemental: SupplementalEvidence[] = []
): {
  effectiveTransaction: TransactionRecord | null;
  effectiveBill: MerchantBillRecord | null;
} {
  let effTxn = transaction ? { ...transaction } : null;
  let effBill = bill ? { ...bill } : null;

  for (const sup of supplemental) {
    if (sup.type === 'merchant_bill' || sup.type === 'merchant_correction') {
      const baseAmount = sup.verifiedAmount ?? effBill?.billedAmount ?? effTxn?.amount ?? complaint.claimedAmount;
      const baseEligible = sup.eligibleAmount ?? (sup.verifiedAmount !== undefined ? sup.verifiedAmount : effBill?.netEligibleAmount ?? baseAmount);
      effBill = {
        id: sup.billId || effBill?.id || `SUP-BILL-${sup.id}`,
        invoiceNumber: sup.invoiceNumber || effBill?.invoiceNumber || `INV-SUP-${sup.id}`,
        billFingerprint: sup.billFingerprint || effBill?.billFingerprint || `FP-SUP-${sup.id}-${Math.round(baseEligible * 100)}`,
        merchantId: merchant.id,
        customerId: customer.id,
        orderReference: effBill?.orderReference || effTxn?.orderReference || complaint.claimedOrderRef || `ORD-${sup.id}`,
        date: sup.verifiedDate || effBill?.date || complaint.claimedDate,
        billedAmount: baseAmount,
        netEligibleAmount: baseEligible,
        category: sup.category || effBill?.category || effTxn?.category || merchant.category,
        channel: sup.channel || effBill?.channel || effTxn?.channel || complaint.channelClaimed,
        offerCodeApplied: sup.offerCode || effBill?.offerCodeApplied || complaint.offerCodeClaimed,
        discountGranted: effBill?.discountGranted ?? 0,
        status: sup.billStatus || 'PAID',
        lineItemSummary: sup.summary,
      };
    }

    if (sup.type === 'transaction_receipt' || sup.type === 'bank_statement') {
      const baseAmount = sup.verifiedAmount ?? effTxn?.amount ?? effBill?.billedAmount ?? complaint.claimedAmount;
      const baseEligible = sup.eligibleAmount ?? (sup.verifiedAmount !== undefined ? sup.verifiedAmount : effTxn?.eligibleAmount ?? baseAmount);
      effTxn = {
        id: sup.transactionId || effTxn?.id || `SUP-TXN-${sup.id}`,
        customerId: customer.id,
        merchantId: merchant.id,
        orderReference: effTxn?.orderReference || effBill?.orderReference || complaint.claimedOrderRef || `ORD-${sup.id}`,
        date: sup.verifiedDate || effTxn?.date || complaint.claimedDate,
        amount: baseAmount,
        eligibleAmount: baseEligible,
        taxAndTip: Math.max(0, baseAmount - baseEligible),
        includesExcludedItems: sup.includesExcludedItems ?? effTxn?.includesExcludedItems ?? false,
        category: sup.category || effTxn?.category || effBill?.category || merchant.category,
        channel: sup.channel || effTxn?.channel || effBill?.channel || complaint.channelClaimed,
        paymentStatus: sup.paymentStatus || 'SETTLED',
        cardLast4: effTxn?.cardLast4 || '0000',
        sourceVerifiedAt: sup.submittedAt,
      };
    }
  }

  return { effectiveTransaction: effTxn, effectiveBill: effBill };
}

export function runDeterministicInvestigation(input: DeterministicEngineInput): DeterministicEngineOutput {
  const startMs = Date.now();
  const nowIso = new Date().toISOString();
  const supplemental = input.supplementalEvidence ?? [];

  const { effectiveTransaction: txn, effectiveBill: bill } = applySupplementalEvidence(
    input.transaction,
    input.bill,
    input.complaint,
    input.customer,
    input.merchant,
    supplemental
  );

  const evidenceItems: EvidenceItem[] = [];
  const verificationChecks: VerificationCheck[] = [];
  const contradictions: ContradictionItem[] = [];
  const fraudFindings: FraudFinding[] = [];
  const fairnessNotices: string[] = [];
  const independentSourcesChecked: string[] = [];
  const sourcesUnavailable: string[] = [];

  // --- 1. EVIDENCE COLLECTION ---
  evidenceItems.push({
    id: `EV-MSG-${input.complaint.id}`,
    sourceId: input.complaint.id,
    sourceType: 'Customer Complaint Message',
    label: 'Customer Claim Submission',
    value: `${input.complaint.offerCodeClaimed} · ${formatMoney(input.complaint.claimedAmount)} on ${input.complaint.claimedDate}`,
    status: 'Unverified',
    details: `Customer requested ${formatMoney(input.complaint.expectedBenefit)} via ${input.complaint.channelClaimed} channel. "${input.complaint.subject}"`,
    independentSource: false,
    checked: true,
    timestamp: input.complaint.submittedAt,
  });

  if (input.offer) {
    independentSourcesChecked.push(`Promotional Offer Catalog (${input.offer.id})`);
    evidenceItems.push({
      id: `EV-OFF-${input.offer.id}`,
      sourceId: input.offer.id,
      sourceType: 'Promotional Offer Catalog',
      label: `Offer ${input.offer.code} Terms`,
      value: `Min ${formatMoney(input.offer.minSpend)} · ${input.offer.validFrom} to ${input.offer.validUntil}`,
      status: 'Verified',
      details: input.offer.termsSummary,
      independentSource: true,
      checked: true,
      timestamp: nowIso,
    });
  } else {
    sourcesUnavailable.push(`Promotional Offer Catalog (${input.complaint.offerCodeClaimed} not found)`);
    evidenceItems.push({
      id: `EV-OFF-MISSING`,
      sourceId: `OFF-MISSING-${input.complaint.offerCodeClaimed}`,
      sourceType: 'Promotional Offer Catalog',
      label: `Offer ${input.complaint.offerCodeClaimed}`,
      value: 'Record not found in offer catalog',
      status: 'Missing',
      details: `No promotional offer matching code "${input.complaint.offerCodeClaimed}" exists in the structured offer dataset.`,
      independentSource: true,
      checked: true,
      timestamp: nowIso,
    });
  }

  if (txn) {
    const isSup = txn.id.startsWith('SUP-TXN-');
    independentSourcesChecked.push(`Customer Transaction Ledger (${txn.id})`);
    evidenceItems.push({
      id: `EV-TXN-${txn.id}`,
      sourceId: txn.id,
      sourceType: isSup ? 'Customer Supplemental Evidence' : 'Customer Transaction Ledger',
      label: 'Transaction Ledger Record',
      value: `${formatMoney(txn.amount)} (eligible ${formatMoney(txn.eligibleAmount)}) · ${txn.paymentStatus}`,
      status: txn.paymentStatus === 'SETTLED' ? 'Verified' : 'Unverified',
      details: `Order ${txn.orderReference} · Date ${txn.date} · Channel ${txn.channel} · Category ${txn.category}${txn.includesExcludedItems ? ' · Contains excluded items' : ''}`,
      independentSource: true,
      checked: true,
      timestamp: txn.sourceVerifiedAt,
    });
  } else {
    sourcesUnavailable.push('Customer Transaction Ledger (no matching transaction found)');
    evidenceItems.push({
      id: 'EV-TXN-MISSING',
      sourceId: input.complaint.claimedTransactionId || 'TXN-UNAVAILABLE',
      sourceType: 'Customer Transaction Ledger',
      label: 'Transaction Ledger Record',
      value: 'Missing',
      status: 'Missing',
      details: 'No matching transaction record was retrieved from the customer transaction ledger.',
      independentSource: true,
      checked: true,
      timestamp: nowIso,
    });
  }

  if (bill) {
    const isSup = bill.id.startsWith('SUP-BILL-');
    independentSourcesChecked.push(`Merchant Billing System (${bill.id})`);
    evidenceItems.push({
      id: `EV-BILL-${bill.id}`,
      sourceId: bill.id,
      sourceType: isSup ? 'Customer Supplemental Evidence' : 'Merchant Billing System',
      label: `Merchant Bill ${bill.invoiceNumber}`,
      value: `${formatMoney(bill.billedAmount)} (eligible ${formatMoney(bill.netEligibleAmount)}) · ${bill.status}`,
      status: bill.status === 'PAID' ? 'Verified' : 'Unverified',
      details: `Order ${bill.orderReference} · Date ${bill.date} · Discount granted ${formatMoney(bill.discountGranted)} · ${bill.lineItemSummary}`,
      independentSource: true,
      checked: true,
      timestamp: nowIso,
    });
  } else {
    sourcesUnavailable.push('Merchant Billing System (no matching invoice found)');
    evidenceItems.push({
      id: 'EV-BILL-MISSING',
      sourceId: input.complaint.claimedBillId || 'BILL-UNAVAILABLE',
      sourceType: 'Merchant Billing System',
      label: 'Merchant Billing Record',
      value: 'Missing',
      status: 'Missing',
      details: 'No matching merchant invoice was found in the billing system. Cannot confirm final billed items or discount status.',
      independentSource: true,
      checked: true,
      timestamp: nowIso,
    });
  }

  // Record supplemental evidence items explicitly
  for (const sup of supplemental) {
    independentSourcesChecked.push(`Supplemental Evidence (${sup.id})`);
    evidenceItems.push({
      id: `EV-SUP-${sup.id}`,
      sourceId: sup.id,
      sourceType: 'Customer Supplemental Evidence',
      label: `Supplemental: ${sup.type.replace('_', ' ')}`,
      value: sup.verifiedAmount !== undefined ? `${formatMoney(sup.verifiedAmount)} · ${sup.verifiedDate || 'Date N/A'}` : 'Documented note',
      status: 'Verified',
      details: `Submitted by ${sup.submittedBy}: ${sup.summary}`,
      independentSource: true,
      checked: true,
      timestamp: sup.submittedAt,
    });
  }

  // Prior dispute history check
  const customerPriorDisputes = input.priorDisputes.filter((d) => d.customerId === input.customer.id);
  independentSourcesChecked.push(`Previous Dispute History (${customerPriorDisputes.length} prior for customer)`);
  if (customerPriorDisputes.length > 0) {
    evidenceItems.push({
      id: `EV-HIST-${input.customer.id}`,
      sourceId: customerPriorDisputes.map((d) => d.id).join(', '),
      sourceType: 'Previous Dispute History',
      label: 'Prior Dispute Records',
      value: `${customerPriorDisputes.length} previous claim(s)`,
      status: 'Verified',
      details: customerPriorDisputes
        .map((d) => `${d.id}: ${d.offerCode} (${d.date}) — ${d.outcome}`)
        .join('; '),
      independentSource: true,
      checked: true,
      timestamp: nowIso,
    });
  }

  const evidenceCollectionEnd = Date.now();

  // --- 2. SOURCE INTEGRITY & MISSING EVIDENCE ---
  const coreIndependentCount = (txn ? 1 : 0) + (bill ? 1 : 0);
  const hasTwoIndependentPaymentSources = coreIndependentCount >= 2;

  verificationChecks.push({
    id: 'CHK-SRC-01',
    name: 'Independent Source Coverage',
    category: 'source_integrity',
    passed: hasTwoIndependentPaymentSources,
    status: hasTwoIndependentPaymentSources ? 'Verified' : 'Missing',
    summary: hasTwoIndependentPaymentSources
      ? `Both Customer Transaction Ledger (${txn!.id}) and Merchant Billing System (${bill!.id}) are available for cross-checking.`
      : `Only ${coreIndependentCount} of 2 independent payment/billing sources available (${!txn ? 'Transaction missing' : ''}${!txn && !bill ? ', ' : ''}${!bill ? 'Merchant bill missing' : ''}).`,
    expectedValue: '2 independent sources (Transaction + Bill)',
    actualValue: `${coreIndependentCount} source(s) retrieved`,
    sourceIds: [txn?.id, bill?.id].filter(Boolean) as string[],
    isCritical: true,
  });

  if (!bill || !txn || !input.offer) {
    const missingParts: string[] = [];
    if (!input.offer) missingParts.push('offer terms');
    if (!txn) missingParts.push('transaction ledger record');
    if (!bill) missingParts.push('merchant billing record');
    verificationChecks.push({
      id: 'CHK-MISS-01',
      name: 'Missing Evidence Check',
      category: 'missing_evidence',
      passed: false,
      status: 'Missing',
      summary: `Missing required evidence: ${missingParts.join(', ')}. Automated rejection is blocked for incomplete records.`,
      expectedValue: 'Complete offer, transaction, and bill records',
      actualValue: `Missing: ${missingParts.join(', ')}`,
      sourceIds: [
        !input.offer ? 'OFF-MISSING' : '',
        !txn ? 'TXN-MISSING' : '',
        !bill ? 'BILL-MISSING' : '',
      ].filter(Boolean),
      isCritical: true,
    });
  } else {
    verificationChecks.push({
      id: 'CHK-MISS-01',
      name: 'Missing Evidence Check',
      category: 'missing_evidence',
      passed: true,
      status: 'Verified',
      summary: 'Offer terms, transaction record, and merchant bill are all present.',
      sourceIds: [input.offer.id, txn.id, bill.id],
      isCritical: false,
    });
  }

  // --- 3. CONTRADICTION DETECTION ---
  // Check Transaction vs Bill
  if (txn && bill) {
    const amountDelta = Math.abs(txn.amount - bill.billedAmount);
    if (amountDelta > 0.01) {
      contradictions.push({
        id: 'CTR-AMT-TB',
        field: 'Transaction vs Bill Amount',
        severity: 'High',
        sourceAId: txn.id,
        sourceALabel: 'Transaction Ledger',
        sourceAValue: formatMoney(txn.amount),
        sourceBId: bill.id,
        sourceBLabel: 'Merchant Billing',
        sourceBValue: formatMoney(bill.billedAmount),
        explanation: `Discrepancy of ${formatMoney(amountDelta)} between payment ledger and merchant invoice.`,
      });
    }

    const dDiff = dayDiff(txn.date, bill.date);
    if (dDiff > 1) {
      contradictions.push({
        id: 'CTR-DATE-TB',
        field: 'Transaction vs Bill Date',
        severity: 'Medium',
        sourceAId: txn.id,
        sourceALabel: 'Transaction Ledger',
        sourceAValue: txn.date,
        sourceBId: bill.id,
        sourceBLabel: 'Merchant Billing',
        sourceBValue: bill.date,
        explanation: `Transaction date and merchant invoice date differ by ${dDiff} days.`,
      });
    }

    // Status mismatch (e.g., REFUNDED/VOIDED on ledger vs PAID on merchant bill)
    if (
      (txn.paymentStatus === 'REFUNDED' || txn.paymentStatus === 'VOIDED') &&
      bill.status === 'PAID'
    ) {
      contradictions.push({
        id: 'CTR-STAT-TB',
        field: 'Payment Status Conflict',
        severity: 'High',
        sourceAId: txn.id,
        sourceALabel: 'Transaction Ledger',
        sourceAValue: txn.paymentStatus,
        sourceBId: bill.id,
        sourceBLabel: 'Merchant Billing',
        sourceBValue: bill.status,
        explanation: `Payment ledger marks order as ${txn.paymentStatus} while merchant billing still shows ${bill.status}.`,
      });
    }

    if (txn.merchantId !== bill.merchantId) {
      contradictions.push({
        id: 'CTR-MER-TB',
        field: 'Merchant Identifier Mismatch',
        severity: 'High',
        sourceAId: txn.id,
        sourceALabel: 'Transaction Ledger',
        sourceAValue: txn.merchantId,
        sourceBId: bill.id,
        sourceBLabel: 'Merchant Billing',
        sourceBValue: bill.merchantId,
        explanation: 'Transaction and merchant bill belong to different merchants.',
      });
    }

    if (bill.discountGranted > 0) {
      contradictions.push({
        id: 'CTR-DISC-CB',
        field: 'Discount Already Granted',
        severity: 'High',
        sourceAId: input.complaint.id,
        sourceALabel: 'Customer Complaint',
        sourceAValue: 'Claims promo discount not received',
        sourceBId: bill.id,
        sourceBLabel: 'Merchant Billing',
        sourceBValue: `Discount granted: ${formatMoney(bill.discountGranted)}`,
        explanation: `Merchant billing record indicates ${formatMoney(bill.discountGranted)} was already discounted on this invoice.`,
      });
    }

    if (txn.paymentStatus === 'PENDING' && bill.status === 'ADJUSTED') {
      contradictions.push({
        id: 'CTR-PEND-ADJ',
        field: 'Pending Authorization vs Adjusted Invoice',
        severity: 'Medium',
        sourceAId: txn.id,
        sourceALabel: 'Transaction Ledger',
        sourceAValue: `PENDING ${formatMoney(txn.amount)}`,
        sourceBId: bill.id,
        sourceBLabel: 'Merchant Billing',
        sourceBValue: `ADJUSTED ${formatMoney(bill.billedAmount)}`,
        explanation: 'Card authorization is still pending while the merchant issued an adjusted invoice total.',
      });
    }
  }

  // Check Complaint vs Transaction / Bill amount mismatch (large unexplained delta)
  if (txn && Math.abs(input.complaint.claimedAmount - txn.amount) > 1.0 && (!bill || Math.abs(input.complaint.claimedAmount - bill.billedAmount) > 1.0)) {
    contradictions.push({
      id: 'CTR-AMT-CT',
      field: 'Claimed Amount vs Ledger Record',
      severity: 'Medium',
      sourceAId: input.complaint.id,
      sourceALabel: 'Customer Complaint',
      sourceAValue: formatMoney(input.complaint.claimedAmount),
      sourceBId: txn.id,
      sourceBLabel: 'Transaction Ledger',
      sourceBValue: formatMoney(txn.amount),
      explanation: `Customer stated ${formatMoney(input.complaint.claimedAmount)}, differing from verified ledger amount ${formatMoney(txn.amount)}.`,
    });
  }

  // Update evidence item status if involved in contradiction
  const conflictedIds = new Set(contradictions.flatMap((c) => [c.sourceAId, c.sourceBId]));
  for (const item of evidenceItems) {
    if (conflictedIds.has(item.sourceId) && item.status !== 'Missing') {
      item.status = 'Conflicting';
    }
  }

  verificationChecks.push({
    id: 'CHK-CTR-01',
    name: 'Cross-Source Contradiction Check',
    category: 'contradiction',
    passed: contradictions.length === 0,
    status: contradictions.length === 0 ? 'Verified' : 'Conflicting',
    summary:
      contradictions.length === 0
        ? 'No contradictions found across complaint, transaction ledger, and merchant billing records.'
        : `Identified ${contradictions.length} conflict(s): ${contradictions.map((c) => c.field).join('; ')}.`,
    expectedValue: '0 cross-source conflicts',
    actualValue: `${contradictions.length} conflict(s)`,
    sourceIds: Array.from(conflictedIds),
    isCritical: contradictions.some((c) => c.severity === 'High'),
  });

  // --- 4. OFFER ELIGIBILITY, EXPIRY & MIN SPEND ---
  const purchaseDate = bill?.date || txn?.date || input.complaint.claimedDate;
  const purchaseChannel = bill?.channel || txn?.channel || input.complaint.channelClaimed;
  const purchaseCategory = bill?.category || txn?.category || input.merchant.category;
  const eligibleSpend =
    bill && txn
      ? Math.min(bill.netEligibleAmount, txn.eligibleAmount)
      : bill?.netEligibleAmount ?? txn?.eligibleAmount ?? 0;

  let offerExpiredOrNotStarted = false;
  let minSpendFailed = false;
  let eligibilityFailed = false;
  let paymentInvalid = false;

  if (input.offer) {
    // Expiry & validity window
    const validWindow = purchaseDate >= input.offer.validFrom && purchaseDate <= input.offer.validUntil;
    offerExpiredOrNotStarted = !validWindow;
    verificationChecks.push({
      id: 'CHK-EXP-01',
      name: 'Offer Validity & Expiry Window',
      category: 'expiry',
      passed: validWindow,
      status: validWindow ? 'Verified' : 'Conflicting',
      summary: validWindow
        ? `Purchase date ${purchaseDate} falls inside offer validity window (${input.offer.validFrom} to ${input.offer.validUntil}).`
        : purchaseDate > input.offer.validUntil
          ? `Offer ${input.offer.code} expired on ${input.offer.validUntil}; purchase occurred on ${purchaseDate}.`
          : `Purchase date ${purchaseDate} precedes offer start date ${input.offer.validFrom}.`,
      expectedValue: `${input.offer.validFrom} – ${input.offer.validUntil}`,
      actualValue: purchaseDate,
      sourceIds: [input.offer.id, txn?.id, bill?.id].filter(Boolean) as string[],
      isCritical: true,
    });

    // Minimum spend check (deterministic net eligible amount)
    const hasSpendData = Boolean(txn || bill);
    const meetsMinSpend = hasSpendData && eligibleSpend >= input.offer.minSpend;
    minSpendFailed = hasSpendData && !meetsMinSpend;
    verificationChecks.push({
      id: 'CHK-MIN-01',
      name: 'Minimum Eligible Spend',
      category: 'min_spend',
      passed: meetsMinSpend,
      status: !hasSpendData ? 'Missing' : meetsMinSpend ? 'Verified' : 'Conflicting',
      summary: !hasSpendData
        ? `Cannot verify minimum spend of ${formatMoney(input.offer.minSpend)} without verified transaction or billing amounts.`
        : meetsMinSpend
          ? `Net eligible spend ${formatMoney(eligibleSpend)} meets required minimum ${formatMoney(input.offer.minSpend)}.`
          : `Net eligible spend ${formatMoney(eligibleSpend)} is below required minimum ${formatMoney(input.offer.minSpend)}${txn?.includesExcludedItems ? ' (excluded items such as gift cards deducted)' : ''}.`,
      expectedValue: `>= ${formatMoney(input.offer.minSpend)}`,
      actualValue: hasSpendData ? formatMoney(eligibleSpend) : 'Unavailable',
      sourceIds: [input.offer.id, txn?.id, bill?.id].filter(Boolean) as string[],
      isCritical: true,
    });

    // Merchant, Category & Channel Eligibility
    const merchantOk = input.offer.merchantId === input.merchant.id;
    const categoryOk = input.offer.eligibleCategories.includes(purchaseCategory);
    const channelOk = input.offer.eligibleChannels.includes(purchaseChannel);
    const allEligible = merchantOk && categoryOk && channelOk;
    eligibilityFailed = !allEligible;

    const failReasons: string[] = [];
    if (!merchantOk) failReasons.push(`merchant ${input.merchant.id} does not match offer merchant ${input.offer.merchantId}`);
    if (!categoryOk) failReasons.push(`category "${purchaseCategory}" not in [${input.offer.eligibleCategories.join(', ')}]`);
    if (!channelOk) failReasons.push(`channel "${purchaseChannel}" not in [${input.offer.eligibleChannels.join(', ')}]`);

    verificationChecks.push({
      id: 'CHK-ELIG-01',
      name: 'Merchant, Category & Channel Eligibility',
      category: 'offer_eligibility',
      passed: allEligible,
      status: allEligible ? 'Verified' : 'Conflicting',
      summary: allEligible
        ? `Merchant, category (${purchaseCategory}), and channel (${purchaseChannel}) satisfy offer ${input.offer.code}.`
        : `Eligibility condition failed: ${failReasons.join('; ')}.`,
      expectedValue: `${input.offer.merchantName} · ${input.offer.eligibleCategories.join('/')} · ${input.offer.eligibleChannels.join('/')}`,
      actualValue: `${input.merchant.name} · ${purchaseCategory} · ${purchaseChannel}`,
      sourceIds: [input.offer.id, txn?.id, bill?.id].filter(Boolean) as string[],
      isCritical: true,
    });

    // Payment settlement check (both sources invalid => clear rejection; conflict => review)
    if (txn && bill && (txn.paymentStatus === 'REFUNDED' || txn.paymentStatus === 'VOIDED') && (bill.status === 'REFUNDED' || bill.status === 'CANCELLED')) {
      paymentInvalid = true;
    }
  }

  // --- 5. FRAUD PATTERN DETECTION & FAIRNESS GUARDRAIL ---
  let reusedBillDetected = false;
  let repeatedClaimViolation = false;
  let suspiciousVelocity = false;

  // 5a. Duplicate / Reused bill detection (across ALL customers & prior disputes)
  if (bill) {
    const matchedPriorBill = input.priorDisputes.filter(
      (d) =>
        (d.billFingerprint && d.billFingerprint === bill.billFingerprint) ||
        (d.invoiceNumber && d.invoiceNumber === bill.invoiceNumber) ||
        (d.billId && d.billId === bill.id)
    );

    const matchedFraudBill = input.fraudIndicators.filter(
      (f) =>
        (f.type === 'REUSED_BILL_HASH' || f.type === 'DUPLICATE_INVOICE') &&
        f.relatedBillId === bill.id
    );

    if (matchedPriorBill.length > 0 || matchedFraudBill.length > 0) {
      reusedBillDetected = true;
      const refs = [
        bill.id,
        ...matchedPriorBill.map((d) => d.id),
        ...matchedFraudBill.map((f) => f.id),
      ];
      fraudFindings.push({
        id: 'FRD-CHK-REUSED',
        rule: 'Duplicate / Reused Bill Detection',
        severity: 'High',
        isFraudSignal: true,
        fairnessProtected: false,
        description: `Invoice ${bill.invoiceNumber} (hash ${bill.billFingerprint}) matches previously settled claim(s): ${matchedPriorBill.map((d) => `${d.id} on ${d.date}`).join(', ') || matchedFraudBill.map((f) => f.description).join('; ')}.`,
        sourceIds: refs,
      });
    }
  }

  verificationChecks.push({
    id: 'CHK-DUP-01',
    name: 'Duplicate Bill Detection',
    category: 'duplicate_bill',
    passed: !reusedBillDetected,
    status: !bill ? 'Missing' : reusedBillDetected ? 'Conflicting' : 'Verified',
    summary: !bill
      ? 'Cannot complete invoice hash deduplication until merchant bill is supplied.'
      : reusedBillDetected
        ? `Reused bill detected: invoice ${bill.invoiceNumber} matches a prior dispute record.`
        : `Invoice ${bill.invoiceNumber} has no collisions in prior dispute history.`,
    sourceIds: bill ? [bill.id, ...input.priorDisputes.filter((d) => d.invoiceNumber === bill.invoiceNumber).map((d) => d.id)] : [],
    isCritical: true,
  });

  // 5b. Repeated claim & velocity analysis
  if (input.offer) {
    const sameOfferSupportedPrior = input.priorDisputes.filter(
      (d) =>
        d.customerId === input.customer.id &&
        d.offerCode === input.offer!.code &&
        d.outcome === 'CLAIM SUPPORTED'
    );

    if (sameOfferSupportedPrior.length >= input.offer.maxClaimsPerCustomer) {
      repeatedClaimViolation = true;
      fraudFindings.push({
        id: 'FRD-CHK-REPEAT',
        rule: 'Offer Redemption Limit / Repeated Claim',
        severity: 'Medium',
        isFraudSignal: false,
        fairnessProtected: false,
        description: `Customer already redeemed offer ${input.offer.code} ${sameOfferSupportedPrior.length} time(s); maximum allowed is ${input.offer.maxClaimsPerCustomer}.`,
        sourceIds: [input.offer.id, ...sameOfferSupportedPrior.map((d) => d.id)],
      });
    }

    // Suspicious high-velocity repeated disputes (>= 3 claims in 14 days across offers)
    const recentDisputes = input.priorDisputes.filter(
      (d) => d.customerId === input.customer.id && dayDiff(d.date, input.complaint.claimedDate) <= 14
    );
    if (recentDisputes.length >= 3) {
      suspiciousVelocity = true;
      fraudFindings.push({
        id: 'FRD-CHK-VEL',
        rule: 'Suspicious Claim Velocity Pattern',
        severity: 'High',
        isFraudSignal: true,
        fairnessProtected: false,
        description: `${recentDisputes.length} disputes submitted by this customer within 14 days (${recentDisputes.map((d) => d.id).join(', ')}). Requires manual fraud specialist review.`,
        sourceIds: recentDisputes.map((d) => d.id),
      });
    }

    verificationChecks.push({
      id: 'CHK-REP-01',
      name: 'Repeated Claim & Velocity Analysis',
      category: 'repeated_claim',
      passed: !repeatedClaimViolation && !suspiciousVelocity,
      status: repeatedClaimViolation || suspiciousVelocity ? 'Conflicting' : 'Verified',
      summary: suspiciousVelocity
        ? `High velocity pattern: ${recentDisputes.length} claims in 14 days.`
        : repeatedClaimViolation
          ? `Max claims reached (${sameOfferSupportedPrior.length}/${input.offer.maxClaimsPerCustomer}) for offer ${input.offer.code}.`
          : `Prior claims (${sameOfferSupportedPrior.length}/${input.offer.maxClaimsPerCustomer}) within normal policy bounds.`,
      expectedValue: `<= ${input.offer.maxClaimsPerCustomer} claim(s) for ${input.offer.code}`,
      actualValue: `${sameOfferSupportedPrior.length} prior redemption(s)`,
      sourceIds: [input.offer.id, ...sameOfferSupportedPrior.map((d) => d.id)],
      isCritical: true,
    });
  }

  // 5c. FAIRNESS GUARDRAIL: Shared household address/phone must NOT trigger fraud!
  const sharedHouseholdIndicators = input.fraudIndicators.filter(
    (f) => f.type === 'SHARED_HOUSEHOLD_CONTACT' && f.relatedCustomerIds.includes(input.customer.id)
  );
  const sharedPeers = (input.allCustomers || []).filter(
    (c) =>
      c.id !== input.customer.id &&
      (c.address === input.customer.address || c.phone === input.customer.phone || (input.customer.householdId && c.householdId === input.customer.householdId))
  );

  const hasSharedHousehold = sharedHouseholdIndicators.length > 0 || sharedPeers.length > 0;
  if (hasSharedHousehold) {
    const peerNote = sharedPeers.length > 0 ? sharedPeers.map((p) => p.name).join(', ') : 'household member';
    const distinctBillNote = bill && !reusedBillDetected
      ? `Receipt ${bill.invoiceNumber} is unique and independent.`
      : 'Invoice uniqueness checked separately.';
    const notice = `Fairness Guardrail Applied: Account shares address or phone contact with ${peerNote}. Per anti-bias policy, shared household contact details are NOT treated as fraud. ${distinctBillNote}`;
    fairnessNotices.push(notice);

    fraudFindings.push({
      id: 'FRD-CHK-FAIRNESS',
      rule: 'Household Contact Sharing Fairness Guardrail',
      severity: 'Informational',
      isFraudSignal: false,
      fairnessProtected: true,
      description: notice,
      sourceIds: [input.customer.id, ...sharedHouseholdIndicators.map((f) => f.id), ...sharedPeers.map((p) => p.id)],
    });

    verificationChecks.push({
      id: 'CHK-FAIR-01',
      name: 'Fairness Check: Shared Household Protection',
      category: 'fairness_guardrail',
      passed: true,
      status: 'Verified',
      summary: `Shared household details detected (${peerNote}), explicitly excluded as a fraud trigger because bill uniqueness is evaluated independently.`,
      sourceIds: [input.customer.id, ...sharedHouseholdIndicators.map((f) => f.id)],
      isCritical: false,
    });
  }

  // Flagged fraud only when genuine non-household fraud signal exists (reused bill or velocity spike)
  const isFraudFlagged = fraudFindings.some((f) => f.isFraudSignal);

  // --- 6. AUTHORITATIVE DETERMINISTIC DECISION LOGIC ---
  // Key Rule: NEVER automatically reject uncertain or incomplete cases!
  const missingCriticalEvidence = !input.offer || !txn || !bill;
  const hasHighSourceConflict = contradictions.some(
    (c) =>
      c.severity === 'High' &&
      c.id !== 'CTR-DISC-CB' // discount already granted on bill is a clear policy rejection when bill matches txn
  );
  const hasMediumConflict = contradictions.some((c) => c.severity === 'Medium');
  const discountAlreadyGrantedOnly =
    contradictions.some((c) => c.id === 'CTR-DISC-CB') && !hasHighSourceConflict && !missingCriticalEvidence;

  let outcome: DecisionOutcome;
  const humanReviewReasons: string[] = [];

  if (reusedBillDetected) {
    outcome = 'CLAIM REJECTED';
  } else if (suspiciousVelocity && !offerExpiredOrNotStarted && !minSpendFailed && !eligibilityFailed) {
    // High-velocity anomaly without definite rule breach must be routed to human review, never blind auto-reject
    outcome = 'HUMAN REVIEW REQUIRED';
    humanReviewReasons.push('Unusual repeated claim velocity across multiple orders requires manual fraud specialist verification.');
  } else if (hasHighSourceConflict || hasMediumConflict) {
    outcome = 'HUMAN REVIEW REQUIRED';
    for (const c of contradictions) {
      if (c.id !== 'CTR-DISC-CB') {
        humanReviewReasons.push(`Unresolved conflict on ${c.field}: ${c.sourceALabel} (${c.sourceAValue}) vs ${c.sourceBLabel} (${c.sourceBValue}).`);
      }
    }
  } else if (missingCriticalEvidence) {
    outcome = 'HUMAN REVIEW REQUIRED';
    if (!input.offer) humanReviewReasons.push(`Promotional offer "${input.complaint.offerCodeClaimed}" could not be verified in the catalog.`);
    if (!txn) humanReviewReasons.push('Customer transaction ledger record is missing.');
    if (!bill) humanReviewReasons.push('Merchant billing invoice is missing; cannot independently confirm purchase terms or prior discount.');
  } else if (offerExpiredOrNotStarted || minSpendFailed || eligibilityFailed || repeatedClaimViolation || paymentInvalid || discountAlreadyGrantedOnly) {
    outcome = 'CLAIM REJECTED';
  } else {
    outcome = 'CLAIM SUPPORTED';
  }

  // If ambiguous merchant sync delay or pending payment with no conflict
  if (outcome === 'CLAIM SUPPORTED' && txn && txn.paymentStatus === 'PENDING') {
    outcome = 'HUMAN REVIEW REQUIRED';
    humanReviewReasons.push('Transaction payment status is still PENDING settlement.');
  }

  // --- 7. EVIDENCE-BASED CONFIDENCE CALCULATION (NO ARBITRARY NUMBERS) ---
  // Formula:
  //   Base coverage: 0-50 pts (Offer=10, Txn=20, Bill=20)
  //   Source agreement: 0-30 pts (30 if 0 conflicts, -12 per high conflict, -6 per medium conflict)
  //   Policy & deduplication certainty: 0-20 pts (20 if all critical checks definitively evaluated)
  let coveragePts = (input.offer ? 10 : 0) + (txn ? 20 : 0) + (bill ? 20 : 0);
  let agreementPts = 30;
  for (const c of contradictions) {
    if (c.id === 'CTR-DISC-CB') continue; // verified policy fact, not ambiguous data mismatch
    agreementPts -= c.severity === 'High' ? 14 : 7;
  }
  agreementPts = Math.max(0, agreementPts);
  let certaintyPts = 0;
  if (input.offer && txn && bill) certaintyPts = 20;
  else if (txn || bill) certaintyPts = 8;

  if (suspiciousVelocity && outcome === 'HUMAN REVIEW REQUIRED') {
    certaintyPts = Math.max(0, certaintyPts - 12);
  }
  if (txn?.paymentStatus === 'PENDING') {
    certaintyPts = Math.max(0, certaintyPts - 10);
  }

  const confidenceScore = Math.max(15, Math.min(99, coveragePts + agreementPts + certaintyPts));
  const confidenceLevel: 'High' | 'Medium' | 'Low' =
    confidenceScore >= 80 ? 'High' : confidenceScore >= 55 ? 'Medium' : 'Low';
  const confidenceBasis = `Derived from source coverage (${coveragePts}/50), cross-source agreement (${agreementPts}/30), and policy certainty (${certaintyPts}/20).`;

  // --- 8. EVIDENCE LISTS ---
  const supportingEvidence: string[] = [];
  const contradictingEvidence: string[] = [];
  const missingInformation: string[] = [];

  for (const c of verificationChecks) {
    if (c.passed && c.category !== 'fairness_guardrail') {
      supportingEvidence.push(`[${c.sourceIds.join(', ') || 'CHECK'}] ${c.summary}`);
    } else if (c.status === 'Missing') {
      missingInformation.push(`[${c.sourceIds.join(', ') || 'MISSING'}] ${c.summary}`);
    } else if (!c.passed) {
      contradictingEvidence.push(`[${c.sourceIds.join(', ') || 'RULE'}] ${c.summary}`);
    }
  }
  for (const ctr of contradictions) {
    contradictingEvidence.push(`[${ctr.sourceAId} vs ${ctr.sourceBId}] ${ctr.explanation}`);
  }
  for (const ff of fraudFindings) {
    if (ff.isFraudSignal) {
      contradictingEvidence.push(`[${ff.sourceIds.join(', ')}] ${ff.description}`);
    }
  }
  for (const fn of fairnessNotices) {
    supportingEvidence.push(`[Fairness Policy] ${fn}`);
  }

  // --- 9. DETERMINISTIC FALLBACK EXPLANATIONS ---
  const verificationHighlights = verificationChecks.map(
    (c) => `${c.name}: ${c.passed ? 'Passed' : c.status}`
  );

  let deterministicSummary = '';
  let deterministicExplanation = '';
  let deterministicNextAction = '';

  if (outcome === 'CLAIM SUPPORTED') {
    deterministicSummary = `Claim for ${input.complaint.offerCodeClaimed} (${formatMoney(input.complaint.expectedBenefit)}) is supported by verified evidence across ${independentSourcesChecked.length} independent data sources.`;
    deterministicExplanation = `All offer eligibility conditions—validity window, minimum eligible spend (${formatMoney(eligibleSpend)}), merchant/category/channel rules, and invoice uniqueness—passed verification with zero unresolved contradictions.${hasSharedHousehold ? ' Shared household contact details were reviewed under the fairness guardrail and excluded as a fraud indicator.' : ''}`;
    deterministicNextAction = `Approve promotional credit of ${formatMoney(input.complaint.expectedBenefit)} for ${input.customer.name} and close case with full audit trail.`;
  } else if (outcome === 'CLAIM REJECTED') {
    const primaryReason = reusedBillDetected
      ? `reused invoice ${bill?.invoiceNumber}`
      : offerExpiredOrNotStarted
        ? `offer expiration (${input.offer?.validUntil})`
        : minSpendFailed
          ? `eligible spend ${formatMoney(eligibleSpend)} below minimum ${formatMoney(input.offer?.minSpend ?? 0)}`
          : eligibilityFailed
            ? 'ineligible merchant, category, or channel'
            : repeatedClaimViolation
              ? 'maximum redemption limit already reached'
              : discountAlreadyGrantedOnly
                ? 'discount already applied on merchant bill'
                : 'verified refund/cancellation across both sources';
    deterministicSummary = `Claim for ${input.complaint.offerCodeClaimed} cannot be approved due to verified policy violation: ${primaryReason}.`;
    deterministicExplanation = `Cross-checking available records (${independentSourcesChecked.join(', ')}) confirmed that the claim fails deterministic requirements (${contradictingEvidence.slice(0, 2).join(' ')}).`;
    deterministicNextAction = reusedBillDetected
      ? 'Deny claim, record duplicate invoice reference in fraud log, and notify customer with invoice citation.'
      : 'Send transparent rejection notice citing the exact failed offer term and allow customer to submit supplemental evidence if an invoice error occurred.';
  } else {
    deterministicSummary = `Case routed to Human Review (${humanReviewReasons.length} unresolved issue(s)) rather than auto-rejecting under uncertainty.`;
    deterministicExplanation = `Available evidence does not meet the certainty threshold for an automated decision: ${humanReviewReasons.join(' ')}`;
    deterministicNextAction = missingCriticalEvidence
      ? 'Request the missing merchant bill or transaction receipt from the customer/merchant and reopen investigation once uploaded.'
      : 'Assign to a dispute specialist to reconcile the conflicting source records before issuing a final decision.';
  }

  // --- 10. EVIDENCE RELATIONSHIP GRAPH ---
  const nodes: GraphNode[] = [
    {
      id: 'node-customer',
      stage: 'Customer',
      label: input.customer.name,
      sublabel: input.customer.householdId ? `${input.customer.id} · ${input.customer.householdId}` : input.customer.id,
      sourceId: input.customer.id,
      status: hasSharedHousehold ? 'Verified' : 'Info',
      details: `${input.customer.email} · ${input.customer.address}`,
      column: 0,
      row: 1,
    },
    {
      id: 'node-complaint',
      stage: 'Complaint',
      label: input.complaint.offerCodeClaimed,
      sublabel: `${formatMoney(input.complaint.expectedBenefit)} claimed`,
      sourceId: input.complaint.id,
      status: 'Unverified',
      details: input.complaint.subject,
      column: 1,
      row: 1,
    },
    {
      id: 'node-merchant',
      stage: 'Merchant',
      label: input.merchant.name,
      sublabel: input.merchant.category,
      sourceId: input.merchant.id,
      status: 'Info',
      details: `${input.merchant.city} · ${input.merchant.trustScoreNote}`,
      column: 2,
      row: 0,
    },
    {
      id: 'node-offer',
      stage: 'Offer',
      label: input.offer ? input.offer.code : input.complaint.offerCodeClaimed,
      sublabel: input.offer ? `Min ${formatMoney(input.offer.minSpend)}` : 'Not found',
      sourceId: input.offer ? input.offer.id : 'OFF-MISSING',
      status: !input.offer ? 'Missing' : offerExpiredOrNotStarted || minSpendFailed || eligibilityFailed ? 'Conflicting' : 'Verified',
      details: input.offer ? input.offer.termsSummary : 'Offer code not present in catalog.',
      column: 3,
      row: 0,
    },
    {
      id: 'node-txn',
      stage: 'Transaction',
      label: txn ? txn.id : 'Missing Ledger',
      sublabel: txn ? `${formatMoney(txn.amount)} · ${txn.paymentStatus}` : 'Unavailable',
      sourceId: txn ? txn.id : 'TXN-MISSING',
      status: !txn ? 'Missing' : conflictedIds.has(txn.id) ? 'Conflicting' : txn.paymentStatus === 'SETTLED' ? 'Verified' : 'Unverified',
      details: txn ? `${txn.orderReference} · ${txn.date} · ${txn.channel}` : 'No matching customer transaction record.',
      column: 4,
      row: 2,
    },
    {
      id: 'node-bill',
      stage: 'Bill',
      label: bill ? bill.invoiceNumber : 'Missing Bill',
      sublabel: bill ? `${formatMoney(bill.billedAmount)} · ${bill.status}` : 'Unavailable',
      sourceId: bill ? bill.id : 'BILL-MISSING',
      status: !bill ? 'Missing' : reusedBillDetected || conflictedIds.has(bill.id) ? 'Conflicting' : 'Verified',
      details: bill ? bill.lineItemSummary : 'No merchant billing record available.',
      column: 5,
      row: 2,
    },
    {
      id: 'node-verify',
      stage: 'Verification',
      label: `${verificationChecks.filter((v) => v.passed).length}/${verificationChecks.length} Checks`,
      sublabel: contradictions.length > 0 ? `${contradictions.length} conflict(s)` : 'Rule Engine',
      sourceId: 'ENG-VERIFY',
      status: contradictions.length > 0 || reusedBillDetected ? 'Conflicting' : missingCriticalEvidence ? 'Missing' : 'Verified',
      details: confidenceBasis,
      column: 6,
      row: 1,
    },
    {
      id: 'node-decision',
      stage: 'Decision',
      label: outcome,
      sublabel: `${confidenceScore}% confidence`,
      sourceId: input.caseId,
      status: outcome,
      details: deterministicSummary,
      column: 7,
      row: 1,
    },
  ];

  const edges: GraphEdge[] = [
    {
      id: 'edge-c-msg',
      from: 'node-customer',
      to: 'node-complaint',
      label: 'submitted',
      type: hasSharedHousehold ? 'fairness' : 'normal',
    },
    {
      id: 'edge-msg-mer',
      from: 'node-complaint',
      to: 'node-merchant',
      label: 'references',
      type: 'normal',
    },
    {
      id: 'edge-mer-off',
      from: 'node-merchant',
      to: 'node-offer',
      label: 'issues',
      type: !input.offer ? 'missing' : offerExpiredOrNotStarted ? 'conflict' : 'verified',
    },
    {
      id: 'edge-msg-txn',
      from: 'node-complaint',
      to: 'node-txn',
      label: 'ledger check',
      type: !txn ? 'missing' : conflictedIds.has(txn.id) ? 'conflict' : 'verified',
    },
    {
      id: 'edge-txn-bill',
      from: 'node-txn',
      to: 'node-bill',
      label: !bill || !txn ? 'incomplete' : contradictions.some((c) => c.id.endsWith('-TB')) ? 'conflict' : 'matched',
      type: !bill || !txn ? 'missing' : contradictions.some((c) => c.id.endsWith('-TB')) ? 'conflict' : 'verified',
    },
    {
      id: 'edge-off-ver',
      from: 'node-offer',
      to: 'node-verify',
      label: 'rules',
      type: !input.offer ? 'missing' : offerExpiredOrNotStarted || minSpendFailed || eligibilityFailed ? 'conflict' : 'verified',
    },
    {
      id: 'edge-bill-ver',
      from: 'node-bill',
      to: 'node-verify',
      label: reusedBillDetected ? 'reused!' : 'invoice',
      type: !bill ? 'missing' : reusedBillDetected ? 'conflict' : 'verified',
    },
    {
      id: 'edge-ver-dec',
      from: 'node-verify',
      to: 'node-decision',
      label: outcome === 'CLAIM SUPPORTED' ? 'pass' : outcome === 'CLAIM REJECTED' ? 'fail' : 'escalate',
      type: outcome === 'CLAIM SUPPORTED' ? 'verified' : outcome === 'CLAIM REJECTED' ? 'conflict' : 'normal',
    },
  ];

  // --- 11. AGENT LOGS (Deterministic stages; AI stages enriched by server/agents.ts) ---
  const t = (offset: number) => new Date(startMs + offset).toISOString();
  const deterministicAgentLogs: AgentStepLog[] = [
    {
      agentId: 'AGT-02',
      agentName: 'Evidence Collection Agent',
      role: 'Retrieves traceable records from independent mock data repositories without fabricating missing data.',
      mode: 'Deterministic',
      status: missingCriticalEvidence ? 'warning' : 'completed',
      startedAt: t(10),
      completedAt: t(Math.max(25, evidenceCollectionEnd - startMs)),
      durationMs: Math.max(15, evidenceCollectionEnd - startMs),
      summary: `Collected ${evidenceItems.length} evidence item(s) across ${independentSourcesChecked.length} source(s)${sourcesUnavailable.length > 0 ? `; ${sourcesUnavailable.length} unavailable/missing` : ''}.`,
      inputsUsed: [input.customer.id, input.merchant.id, input.complaint.offerCodeClaimed],
      outputs: evidenceItems.map((e) => `${e.sourceId}: ${e.status}`),
      evidenceRefs: evidenceItems.map((e) => e.sourceId),
    },
    {
      agentId: 'AGT-03',
      agentName: 'Offer Verification Agent',
      role: 'Executes exact date validity, minimum eligible spend, category, and channel checks.',
      mode: 'Deterministic',
      status: offerExpiredOrNotStarted || minSpendFailed || eligibilityFailed ? 'flagged' : !input.offer ? 'warning' : 'completed',
      startedAt: t(30),
      completedAt: t(48),
      durationMs: 18,
      summary: !input.offer
        ? `Offer ${input.complaint.offerCodeClaimed} not found in catalog.`
        : `Expiry: ${offerExpiredOrNotStarted ? 'Failed' : 'Pass'} · Min Spend: ${minSpendFailed ? 'Failed' : !txn && !bill ? 'Missing' : 'Pass'} · Eligibility: ${eligibilityFailed ? 'Failed' : 'Pass'}.`,
      inputsUsed: [input.offer?.id || 'OFF-MISSING', txn?.id || 'TXN-MISSING', bill?.id || 'BILL-MISSING'],
      outputs: verificationChecks.filter((c) => ['expiry', 'min_spend', 'offer_eligibility'].includes(c.category)).map((c) => `${c.name}: ${c.status}`),
      evidenceRefs: [input.offer?.id, txn?.id, bill?.id].filter(Boolean) as string[],
    },
    {
      agentId: 'AGT-04',
      agentName: 'Contradiction Detection Agent',
      role: 'Cross-compares independent sources to isolate amount, date, merchant, and status conflicts.',
      mode: 'Deterministic',
      status: contradictions.length > 0 ? 'flagged' : 'completed',
      startedAt: t(50),
      completedAt: t(68),
      durationMs: 18,
      summary: contradictions.length === 0
        ? 'No conflicting values detected across checked sources.'
        : `Detected ${contradictions.length} conflict(s): ${contradictions.map((c) => c.field).join(', ')}.`,
      inputsUsed: [input.complaint.id, txn?.id || 'TXN-MISSING', bill?.id || 'BILL-MISSING'],
      outputs: contradictions.length > 0 ? contradictions.map((c) => c.explanation) : ['All comparable fields aligned.'],
      evidenceRefs: Array.from(conflictedIds),
    },
    {
      agentId: 'AGT-05',
      agentName: 'Fraud Pattern Detection Agent',
      role: 'Identifies reused bills and claim velocity spikes while enforcing shared-household fairness.',
      mode: 'Deterministic',
      status: isFraudFlagged ? 'flagged' : hasSharedHousehold ? 'completed' : 'completed',
      startedAt: t(70),
      completedAt: t(92),
      durationMs: 22,
      summary: isFraudFlagged
        ? `Fraud alert raised (${fraudFindings.filter((f) => f.isFraudSignal).map((f) => f.rule).join(', ')}).`
        : hasSharedHousehold
          ? 'No fraud detected. Shared household contact details explicitly cleared by fairness guardrail.'
          : 'No reused bills or suspicious velocity patterns found.',
      inputsUsed: [bill?.billFingerprint || 'NO-HASH', input.customer.id, `${input.priorDisputes.length} prior dispute records`],
      outputs: fraudFindings.length > 0 ? fraudFindings.map((f) => `${f.rule} [${f.severity}]`) : ['Zero fraud patterns triggered.'],
      evidenceRefs: fraudFindings.flatMap((f) => f.sourceIds),
    },
    {
      agentId: 'AGT-07',
      agentName: 'Human Review Agent',
      role: 'Routes uncertain, conflicting, incomplete, or high-risk anomaly cases for human approval.',
      mode: 'Human Routing',
      status: outcome === 'HUMAN REVIEW REQUIRED' ? 'warning' : 'completed',
      startedAt: t(110),
      completedAt: t(122),
      durationMs: 12,
      summary:
        outcome === 'HUMAN REVIEW REQUIRED'
          ? `Routed to Human Review Queue (${humanReviewReasons.length} escalation reason(s)).`
          : 'Case cleared automated threshold; no mandatory human review escalation triggered.',
      inputsUsed: [outcome, `${confidenceScore}% confidence`],
      outputs: outcome === 'HUMAN REVIEW REQUIRED' ? humanReviewReasons : ['Direct decision permitted by policy.'],
      evidenceRefs: [input.caseId],
    },
  ];

  return {
    effectiveTransaction: txn,
    effectiveBill: bill,
    evidenceItems,
    verificationChecks,
    contradictions,
    fraudFindings,
    fairnessNotices,
    outcome,
    confidenceScore,
    confidenceLevel,
    confidenceBasis,
    supportingEvidence,
    contradictingEvidence,
    missingInformation,
    verificationHighlights,
    humanReviewReasons,
    isFraudFlagged,
    independentSourcesChecked,
    sourcesUnavailable,
    evidenceGraph: { nodes, edges },
    deterministicSummary,
    deterministicExplanation,
    deterministicNextAction,
    deterministicAgentLogs,
  };
}

export function buildFallbackDecisionReport(
  det: DeterministicEngineOutput,
  aiNotice?: string
): DecisionReport {
  return {
    outcome: det.outcome,
    confidenceScore: det.confidenceScore,
    confidenceLevel: det.confidenceLevel,
    confidenceBasis: det.confidenceBasis,
    investigationSummary: det.deterministicSummary,
    supportingEvidence: det.supportingEvidence,
    contradictingEvidence: det.contradictingEvidence,
    missingInformation: det.missingInformation,
    verificationHighlights: det.verificationHighlights,
    decisionExplanation: det.deterministicExplanation,
    recommendedNextAction: det.deterministicNextAction,
    humanReviewReasons: det.humanReviewReasons,
    generatedBy: 'deterministic_fallback',
    aiNotice,
    decidedAt: new Date().toISOString(),
  };
}
