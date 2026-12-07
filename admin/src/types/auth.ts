export type Administrator = {
  id: string;
  phone: string | null;
};

export type CountryCallingCode = {
  id: number;
  country_code: string;
  calling_code: string;
  flag_path: string;
};
