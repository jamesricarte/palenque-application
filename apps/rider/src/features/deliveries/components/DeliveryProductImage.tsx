import { Image, View } from "react-native";

const DeliveryProductImage = ({ image, compact = false }: {
  image?: number | string;
  compact?: boolean;
}) => {
  const size = compact ? "h-10 w-10" : "h-[52px] w-[52px]";

  if (!image) {
    return <View className={`${size} rounded-lg bg-surface`} />;
  }

  return (
    <Image
      source={typeof image === "string" ? { uri: image } : image}
      className={`${size} rounded-lg`}
      resizeMode="cover"
    />
  );
};

export default DeliveryProductImage;
