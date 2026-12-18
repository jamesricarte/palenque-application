import {
  deliveryEarnings,
  earningsSummary,
} from "@/src/features/earnings/earningsData";

const useEarnings = () => ({
  deliveryEarnings,
  ...earningsSummary,
});

export default useEarnings;
