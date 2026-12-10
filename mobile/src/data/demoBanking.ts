export type Account = {
  id: string;
  name: string;
  maskedNumber: string;
  currency: string;
  balanceMinor: number;
  availableBalanceMinor: number;
  status: 'active' | 'blocked';
};

export type Transaction = {
  id: string;
  accountId: string;
  merchant: string;
  description: string;
  category: string;
  amountMinor: number;
  currency: string;
  bookedAt: string;
  status: 'completed' | 'pending';

  riskLevel: 'normal' | 'elevated';

  classificationConfidence: number;
  classificationModelVersion: string;

  anomalyScore: number;
  anomalyModelVersion: string;

  explanation: string[];
};

export const demoAccounts: Account[] = [
  {
    id: 'main-account',
    name: 'Main Account',
    maskedNumber: 'PL••••••7890',
    currency: 'PLN',
    balanceMinor: 1245080,
    availableBalanceMinor: 1245080,
    status: 'active',
  },
  {
    id: 'savings-account',
    name: 'Savings Account',
    maskedNumber: 'PL••••••4412',
    currency: 'PLN',
    balanceMinor: 825000,
    availableBalanceMinor: 825000,
    status: 'active',
  },
];

export const demoTransactions: Transaction[] = [
  {
    id: 'transaction-001',
    accountId: 'main-account',
    merchant: 'Example Market',
    description: 'Card payment',
    category: 'Food',
    amountMinor: -8450,
    currency: 'PLN',
    bookedAt: '2026-09-05T08:45:00Z',
    status: 'completed',

    riskLevel: 'normal',

    classificationConfidence: 0.96,
    classificationModelVersion: 'category-1.2.0',

    anomalyScore: 0.08,
    anomalyModelVersion: 'anomaly-1.0.0',

    explanation: [
      'The merchant is consistent with previous grocery transactions.',
      'The amount is within the typical range for food purchases.',
      'The transaction time is consistent with previous user activity.',
    ],
  },

  {
    id: 'transaction-002',
    accountId: 'main-account',
    merchant: 'City Transport',
    description: 'Public transport ticket',
    category: 'Transport',
    amountMinor: -480,
    currency: 'PLN',
    bookedAt: '2026-09-05T07:20:00Z',
    status: 'completed',

    riskLevel: 'normal',

    classificationConfidence: 0.99,
    classificationModelVersion: 'category-1.2.0',

    anomalyScore: 0.04,
    anomalyModelVersion: 'anomaly-1.0.0',

    explanation: [
      'The amount matches previous public transport payments.',
      'The merchant has appeared frequently in the transaction history.',
      'No unusual behavior was detected.',
    ],
  },

  {
    id: 'transaction-003',
    accountId: 'main-account',
    merchant: 'Monthly Salary',
    description: 'Salary payment',
    category: 'Income',
    amountMinor: 560000,
    currency: 'PLN',
    bookedAt: '2026-09-01T06:00:00Z',
    status: 'completed',

    riskLevel: 'normal',

    classificationConfidence: 0.99,
    classificationModelVersion: 'category-1.2.0',

    anomalyScore: 0.03,
    anomalyModelVersion: 'anomaly-1.0.0',

    explanation: [
      'The payment matches the regular monthly income pattern.',
      'The amount is consistent with previous salary payments.',
      'The transaction occurred near the expected salary date.',
    ],
  },

  {
    id: 'transaction-004',
    accountId: 'main-account',
    merchant: 'Online Electronics',
    description: 'Online purchase',
    category: 'Shopping',
    amountMinor: -129900,
    currency: 'PLN',
    bookedAt: '2026-08-29T21:32:00Z',
    status: 'completed',

    riskLevel: 'elevated',

    classificationConfidence: 0.91,
    classificationModelVersion: 'category-1.2.0',

    anomalyScore: 0.82,
    anomalyModelVersion: 'anomaly-1.0.0',

    explanation: [
      'The transaction amount is significantly higher than the user average.',
      'The merchant has not appeared in recent transaction history.',
      'The transaction occurred at an unusual time compared with previous purchases.',
    ],
  },

  {
    id: 'transaction-005',
    accountId: 'main-account',
    merchant: 'Streaming Service',
    description: 'Monthly subscription',
    category: 'Subscriptions',
    amountMinor: -4999,
    currency: 'PLN',
    bookedAt: '2026-08-28T05:10:00Z',
    status: 'completed',

    riskLevel: 'normal',

    classificationConfidence: 0.98,
    classificationModelVersion: 'category-1.2.0',

    anomalyScore: 0.07,
    anomalyModelVersion: 'anomaly-1.0.0',

    explanation: [
      'The merchant appears regularly in the transaction history.',
      'The payment amount matches the previous subscription amount.',
      'The transaction follows a recurring monthly pattern.',
    ],
  },

  {
    id: 'transaction-006',
    accountId: 'savings-account',
    merchant: 'Savings Transfer',
    description: 'Transfer from Main Account',
    category: 'Transfer',
    amountMinor: 100000,
    currency: 'PLN',
    bookedAt: '2026-09-01T12:00:00Z',
    status: 'completed',

    riskLevel: 'normal',

    classificationConfidence: 0.97,
    classificationModelVersion: 'category-1.2.0',

    anomalyScore: 0.05,
    anomalyModelVersion: 'anomaly-1.0.0',

    explanation: [
      'The transfer originates from another account owned by the same user.',
      'Similar savings transfers have occurred previously.',
      'The amount is consistent with the user savings pattern.',
    ],
  },
];

export function getAccountById(accountId: string) {
  return demoAccounts.find((account) => account.id === accountId);
}

export function getTransactionsByAccountId(accountId: string) {
  return demoTransactions.filter(
    (transaction) => transaction.accountId === accountId
  );
}

export function getTransactionById(transactionId: string) {
  return demoTransactions.find(
    (transaction) => transaction.id === transactionId
  );
}

export function formatMoney(
  amountMinor: number,
  currency: string
): string {
  const amount = Math.abs(amountMinor) / 100;

  return `${currency} ${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}