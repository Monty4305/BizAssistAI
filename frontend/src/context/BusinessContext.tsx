import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { publicApi } from "../services/api";
import { extractErrorMessage } from "../services/apiClient";
import type { PublicBusinessInfo } from "../types";

interface BusinessContextValue {
  businessInfo: PublicBusinessInfo | null;
  isLoading: boolean;
  error: string | null;
  refreshBusinessInfo: () => Promise<void>;
}

const BusinessContext = createContext<BusinessContextValue | undefined>(undefined);

export const BusinessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [businessInfo, setBusinessInfo] = useState<PublicBusinessInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshBusinessInfo = useCallback(async () => {
    try {
      setError(null);
      const info = await publicApi.getBusinessInfo();
      setBusinessInfo(info);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load business configuration."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBusinessInfo();
  }, [refreshBusinessInfo]);

  return (
    <BusinessContext.Provider value={{ businessInfo, isLoading, error, refreshBusinessInfo }}>
      {children}
    </BusinessContext.Provider>
  );
};

export function useBusinessInfo(): BusinessContextValue {
  const ctx = useContext(BusinessContext);
  if (!ctx) {
    throw new Error("useBusinessInfo must be used inside BusinessProvider");
  }
  return ctx;
}
