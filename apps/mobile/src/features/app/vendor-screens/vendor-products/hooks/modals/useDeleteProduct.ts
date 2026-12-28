import { useEffect, useRef, useState } from "react";

import { deleteVendorProduct } from "@/src/features/app/vendor-screens/vendor-products/api";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

type DeleteProductOptions = {
  productId: number;
  visible: boolean;
  onClose: () => void;
  onDeleted: () => void;
};

export const useDeleteProduct = (options: DeleteProductOptions) => {
  const processing = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (options.visible) setError("");
  }, [options.visible]);

  const handleClose = () => {
    if (!processing.current) options.onClose();
  };

  const handleConfirm = async () => {
    if (processing.current) return;

    processing.current = true;
    setDeleting(true);
    setError("");

    try {
      await deleteVendorProduct(options.productId);
      options.onClose();
      options.onDeleted();
    } catch (failure) {
      setError(
        getErrorMessage(
          failure,
          "Unable to delete this product. Please try again.",
        ),
      );
    } finally {
      processing.current = false;
      setDeleting(false);
    }
  };

  return { deleting, error, handleClose, handleConfirm };
};
