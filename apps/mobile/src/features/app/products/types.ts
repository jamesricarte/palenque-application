export type PortionChoice = 250 | 500 | 1000 | "custom";

export type ProductDetailsRow = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  allows_portions: boolean;
  image_path: string | null;
  image_paths: string[] | null;
  units: { name: string } | null;
  vendors: {
    id: number;
    description: string | null;
    vendor_status: string;
    markets: { name: string } | null;
    users: {
      first_name: string;
      last_name: string;
      profile_image_path: string | null;
    } | null;
  } | null;
};
