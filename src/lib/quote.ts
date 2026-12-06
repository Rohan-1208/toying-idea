export type QuoteInput = {
  quantity: number;
  materialCost: number;
  printHours: number;
  laborRate: number;
  failureRate: number;
  platformFee: number;
  shipping: number;
  discount: number;
};

export function suggestPrice(input: QuoteInput) {
  const quantity = Math.max(1, Math.round(input.quantity || 1));
  const labor = Math.max(0, input.printHours || 0) * Math.max(0, input.laborRate || 0);
  const base = Math.max(0, input.materialCost || 0) + labor;
  const failure = base * (Math.min(100, Math.max(0, input.failureRate || 0)) / 100);
  const unit = Math.max(0, base + failure + (input.platformFee || 0) + (input.shipping || 0) - (input.discount || 0));
  return {
    quantity,
    labor,
    base,
    failure,
    unit: Math.round(unit),
    total: Math.round(unit * quantity),
  };
}
