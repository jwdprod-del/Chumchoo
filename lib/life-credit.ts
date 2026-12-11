export type Installment = { remaining: number; payment: number; balance?: number; rate?: number };

export function annuityFactor(months: number, rate: number) {
  return rate ? (1 - (1 + rate) ** -months) / rate : months;
}

export function startCredit(principal: number, months: number, rate: number): Installment {
  return { remaining: months, payment: Math.ceil(principal / annuityFactor(months, rate)), balance: principal, rate };
}

export function settleInstallment<T extends Installment>(credit: T, fallbackRate = 0): { payment: number; next: T } {
  if (credit.remaining <= 0) return { payment: 0, next: credit };
  const remaining = credit.remaining - 1;
  if (credit.balance === undefined) return { payment: credit.payment, next: { ...credit, remaining } };
  const due = Math.round(credit.balance * (1 + (credit.rate ?? fallbackRate)));
  const payment = remaining ? Math.min(due, credit.payment) : due;
  const balance = due - payment;
  return { payment, next: { ...credit, remaining: balance ? remaining : 0, balance } };
}
