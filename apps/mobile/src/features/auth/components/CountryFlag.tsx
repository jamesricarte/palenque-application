import { Image } from "react-native";
import type { PhoneCountry } from "@/src/features/auth/usePhoneCountries";

export function CountryFlag({ country }: { country: PhoneCountry }) {
  return (
    <Image
      accessible={false}
      source={{ uri: country.flagUrl }}
      className="size-5"
      resizeMode="contain"
    />
  );
}
