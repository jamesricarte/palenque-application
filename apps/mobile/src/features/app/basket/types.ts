export type BasketItemRow = {
  id: number;
  added_at: string;
  product_id: number;
  quantity: number;
  portion_grams: number;
  unit_price: number;
  products: {
    name: string;
    vendor_id: number;
    status: string;
    price: number;
    stock: number;
    allows_portions: boolean;
    image_path: string | null;
    units: { name: string } | null;
    vendors: {
      vendor_status: string;
      markets: { name: string } | null;
      users: {
        first_name: string;
        last_name: string;
        profile_image_path: string | null;
      } | null;
    } | null;
  } | null;
};

export type BasketItem = {
  id: number;
  productId: number;
  name: string;
  quantity: number;
  portionGrams: number;
  unit: string;
  priceUnit: string;
  unitPrice: number;
  basePrice: number;
  image: string | null;
  unavailableReason: string;
  canIncrease: boolean;
  canView: boolean;
};

export type BasketGroup = {
  vendorId: number | null;
  vendorName: string;
  vendorMarket: string | null;
  vendorImage: string | null;
  vendorInitials: string;
  vendorAvailable: boolean;
  subtotal: number;
  items: BasketItem[];
};
