import { useContext } from "react";

import AuthContext from "@/src/providers/AuthProvider";

const useAuth = () => useContext(AuthContext);

export default useAuth;
