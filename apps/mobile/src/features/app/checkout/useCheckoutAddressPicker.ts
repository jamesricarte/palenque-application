import { useState } from "react";

export const useCheckoutAddressPicker = (onSelectAddress: (id: number) => void) => {
  const [expanded, setExpanded] = useState(false);

  return {
    expanded,
    toggle: () => setExpanded((current) => !current),
    select: (id: number) => {
      onSelectAddress(id);
      setExpanded(false);
    },
  };
};
