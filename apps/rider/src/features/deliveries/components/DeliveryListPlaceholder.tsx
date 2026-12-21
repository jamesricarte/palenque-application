import { ClipboardList } from "lucide-react-native";
import { Text, View } from "react-native";

import { themeColors } from "@palenque/design-tokens";
import type { deliveryFilters } from "@/src/features/deliveries/deliveryData";

const emptyCopy = {
  All: ["No deliveries yet", "Your delivery requests and assignments will appear here."],
  New: ["No new delivery requests", "Available delivery requests will appear here when you're online."],
  "To pick up": ["No deliveries to pick up", "Deliveries you accept will appear here until you collect the order."],
  "In transit": ["No deliveries in transit", "Orders you have picked up will appear here until you deliver them."],
  Delivered: ["No delivered orders yet", "Orders will appear here after you mark them delivered."],
} as const;

const DeliveryListPlaceholder = ({
  filter,
}: {
  filter: (typeof deliveryFilters)[number];
}) => {
  const [title, description] = emptyCopy[filter];

  return (
    <View className="items-center justify-center px-4 py-16">
      <View className="h-20 w-20 items-center justify-center rounded-full bg-primary-50">
        <ClipboardList size={34} color={themeColors.primary} />
      </View>
      <Text className="mt-5 text-center text-xl font-semibold text-brandBlack-500">
        {title}
      </Text>
      <Text className="mt-3 text-center font-sans text-base leading-6 text-white-700">
        {description}
      </Text>
    </View>
  );
};

export default DeliveryListPlaceholder;
