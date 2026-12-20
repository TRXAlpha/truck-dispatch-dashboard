import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Company } from '../types';
import { isSupabaseConfigured, setCompanyCode } from '../lib/supabase';
import { findCompanyByCode, findCompanyById, insertCompany } from '../lib/supabaseApi';

interface AuthContextType {
  company: Company | null;
  isAuthenticated: boolean;
  /** True when the web app talks to Supabase instead of hardcoded demo codes. */
  usingSupabase: boolean;
  login: (code: string) => Promise<boolean>;
  createCompany: (name: string, code: string) => Promise<string | null>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = 'truck_dispatch_auth';
const MOCK_COMPANIES_KEY = 'truck_dispatch_companies';

/** Offline / no-backend prototype codes (used only when Supabase env is unset). */
const MOCK_CODES: Record<string, Company> = {
  'APEX-2024': {
    id: 'comp-001',
    name: 'Apex Logistics',
    securityCode: 'APEX-2024',
    createdAt: '2024-01-15T08:00:00Z',
  },
  'TRUCK-7890': {
    id: 'comp-002',
    name: 'Metro Freight Co',
    securityCode: 'TRUCK-7890',
    createdAt: '2024-02-01T08:00:00Z',
  },
  'HAUL-4455': {
    id: 'comp-003',
    name: 'Haul Masters Inc',
    securityCode: 'HAUL-4455',
    createdAt: '2024-03-10T08:00:00Z',
  },
};

function readMockCompanies(): Record<string, Company> {
  try {
    const raw = localStorage.getItem(MOCK_COMPANIES_KEY);
    if (!raw) return { ...MOCK_CODES };
    const parsed = JSON.parse(raw) as Record<string, Company>;
    return { ...MOCK_CODES, ...parsed };
  } catch {
    return { ...MOCK_CODES };
  }
}

type StoredAuth = {
  code: string;
  companyId?: string;
  timestamp: number;
  source?: 'supabase' | 'mock';
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [company, setCompany] = useState<Company | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const usingSupabase = isSupabaseConfigured();

  useEffect(() => {
    let cancelled = false;

    const restore = async () => {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        if (!cancelled) setIsLoading(false);
        return;
      }

      try {
        const parsed = JSON.parse(stored) as StoredAuth;
        if (usingSupabase) {
          setCompanyCode(parsed.code);
          const found = parsed.companyId
            ? await findCompanyById(parsed.companyId)
            : await findCompanyByCode(parsed.code);
          if (!cancelled && found) setCompany(found);
          else if (!cancelled) {
            localStorage.removeItem(STORAGE_KEY);
            setCompanyCode('');
          }
        } else if (readMockCompanies()[parsed.code]) {
          if (!cancelled) setCompany(readMockCompanies()[parsed.code]);
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void restore();
    return () => {
      cancelled = true;
    };
  }, [usingSupabase]);

  const login = async (code: string): Promise<boolean> => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return false;

    if (usingSupabase) {
      try {
        setCompanyCode(normalized);
        const found = await findCompanyByCode(normalized);
        if (!found) {
          setCompanyCode('');
          return false;
        }
        setCompany(found);
        const payload: StoredAuth = {
          code: found.securityCode,
          companyId: found.id,
          timestamp: Date.now(),
          source: 'supabase',
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        return true;
      } catch (err) {
        console.error('Supabase login failed', err);
        throw err;
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 400));
    const foundCompany = readMockCompanies()[normalized];
    if (!foundCompany) return false;
    setCompany(foundCompany);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        code: normalized,
        companyId: foundCompany.id,
        timestamp: Date.now(),
        source: 'mock',
      } satisfies StoredAuth),
    );
    return true;
  };

  const createCompany = async (name: string, code: string): Promise<string | null> => {
    const companyName = name.trim();
    const normalized = code.trim().toUpperCase();
    if (companyName.length < 2) return 'Enter a company name.';
    if (!/^[A-Z0-9-]{6,24}$/.test(normalized)) {
      return 'Use 6 to 24 letters, numbers, or hyphens for the security code.';
    }

    if (usingSupabase) {
      try {
        const created = await insertCompany(companyName, normalized);
        setCompanyCode(created.securityCode);
        setCompany(created);
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            code: created.securityCode,
            companyId: created.id,
            timestamp: Date.now(),
            source: 'supabase',
          } satisfies StoredAuth),
        );
        return null;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Could not create the company.';
        if (/duplicate|unique|23505/i.test(message)) return 'That security code is already used.';
        return message;
      }
    }

    const companies = readMockCompanies();
    if (companies[normalized]) return 'That security code is already used.';
    const created: Company = {
      id: `comp-${Date.now()}`,
      name: companyName,
      securityCode: normalized,
      createdAt: new Date().toISOString(),
    };
    companies[normalized] = created;
    localStorage.setItem(MOCK_COMPANIES_KEY, JSON.stringify(companies));
    setCompany(created);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        code: normalized,
        companyId: created.id,
        timestamp: Date.now(),
        source: 'mock',
      } satisfies StoredAuth),
    );
    return null;
  };

  const logout = () => {
    setCompanyCode('');
    setCompany(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        company,
        isAuthenticated: !!company,
        usingSupabase,
        login,
        createCompany,
        logout,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
