import React, { createContext, PropsWithChildren } from "react";

import { sampleRider } from "@/src/constants/riderProfile";

type RiderProfile = typeof sampleRider;

const AuthContext = createContext<{ rider: RiderProfile }>({
  rider: sampleRider,
});

export const AuthProvider = ({ children }: PropsWithChildren) => (
  <AuthContext.Provider value={{ rider: sampleRider }}>
    {children}
  </AuthContext.Provider>
);

export default AuthContext;
