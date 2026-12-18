import { useContext } from "react";
import { SnackbarContext } from "@/src/providers/SnackbarProvider";

export function useSnackbar() {
  const snackbar = useContext(SnackbarContext);

  if (!snackbar) throw new Error("useSnackbar requires SnackbarProvider.");

  return snackbar;
}
