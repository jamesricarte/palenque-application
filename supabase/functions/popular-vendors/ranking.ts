export type WeeklySale = {
  vendorId: number;
  orderId: number;
  productId: number;
  quantity: number;
};

export const rankWeeklyVendors = (sales: WeeklySale[]) => {
  const vendors = new Map<
    number,
    { vendorId: number; orderIds: Set<number>; quantity: number }
  >();

  sales
    .filter((sale) => Number.isFinite(sale.quantity) && sale.quantity > 0)
    .forEach((sale) => {
      const vendor = vendors.get(sale.vendorId) ?? {
        vendorId: sale.vendorId,
        orderIds: new Set<number>(),
        quantity: 0,
      };

      vendor.orderIds.add(sale.orderId);
      vendor.quantity += sale.quantity;
      vendors.set(sale.vendorId, vendor);
    });

  return Array.from(vendors.values())
    .map((vendor) => ({
      vendorId: vendor.vendorId,
      orderCount: vendor.orderIds.size,
      quantity: vendor.quantity,
    }))
    .sort(
      (firstVendor, secondVendor) =>
        secondVendor.orderCount - firstVendor.orderCount ||
        secondVendor.quantity - firstVendor.quantity ||
        firstVendor.vendorId - secondVendor.vendorId,
    );
};
