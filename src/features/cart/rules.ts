export function getAvailableStock(onHand: number, reserved: number) {
  return Math.max(0, onHand - reserved);
}

export function calculateCartTotals(items: Array<{ quantity: number; subtotalMmk: number; isAvailable: boolean }>) {
  return items.reduce((totals, item) => {
    if (!item.isAvailable) return totals;
    return { totalQuantity: totals.totalQuantity + item.quantity, totalMmk: totals.totalMmk + item.subtotalMmk };
  }, { totalQuantity: 0, totalMmk: 0 });
}
