import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Company } from '../types';

interface AuthContextType {
  company: Company | null;
  isAuthenticated: boolean;
  login: (code: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = 'truck_dispatch_auth';
const VALID_CODES: Record<string, Company> = {
  'APEX-2024': { id: 'comp-001', name: 'Apex Logistics', securityCode: 'APEX-2024', createdAt: '2024-01-15T08:00:00Z' },
  'TRUCK-7890': { id: 'comp-002', name: 'Metro Freight Co', securityCode: 'TRUCK-7890', createdAt: '2024-02-01T08:00:00Z' },
  'HAUL-4455': { id: 'comp-003', name: 'Haul Masters Inc', securityCode: 'HAUL-4455', createdAt: '2024-03-10T08:00:00Z' },
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [company, setCompany] = useState<Company | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (VALID_CODES[parsed.code]) {
          setCompany(VALID_CODES[parsed.code]);
        }
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (code: string): Promise<boolean> => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    const foundCompany = VALID_CODES[code.toUpperCase()];
    if (foundCompany) {
      setCompany(foundCompany);
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ code: code.toUpperCase(), timestamp: Date.now() }));
      return true;
    }
    return false;
  };

  const logout = () => {
    setCompany(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AuthContext.Provider value={{ company, isAuthenticated: !!company, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}