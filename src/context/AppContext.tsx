import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserModel, FarmModel, UserRole, UserPermission } from '../types';

interface AppContextType {
  user: UserModel | null;
  farm: FarmModel | null;
  isLoading: boolean;
  error: string | null;
  isOffline: boolean;
  isDemoMode: boolean;
  currentLanguage: string;
  loginWithPhone: (phone: string) => Promise<boolean>;
  verifyOtpAndLogin: (phone: string, code: string) => Promise<boolean>;
  loginWithGoogle: () => Promise<boolean>;
  loginWithEmailAndPassword: (email: string, password: string, role: UserRole) => Promise<boolean>;
  loginGuest: () => Promise<boolean>;
  loginAsDemoRole: (role: UserRole) => Promise<boolean>;
  completeProfileFlow: (userDetails: Partial<UserModel>, farmDetails: Partial<FarmModel>) => Promise<void>;
  updateUser: (details: Partial<UserModel>) => Promise<void>;
  updateFarm: (details: Partial<FarmModel>) => Promise<void>;
  logout: () => void;
  setLanguage: (langCode: string) => void;
  setOfflineState: (offline: boolean) => void;
  clearError: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function getPermissionsForRole(role: UserRole): UserPermission {
  const defaults = {
    canReadOwnFarm: false,
    canReadOwnDisease: false,
    canReadOwnRecommendations: false,
    canViewOtherFarmers: false,
    canDeleteReports: false,
    canAccessOfficerDashboard: false,
    canViewAssignedFarmers: false,
    canViewAssignedVillages: false,
    canReviewCases: false,
    canUploadAdvice: false,
    canViewEntireDistrict: false,
    canAssignOfficers: false,
    canGenerateReports: false,
    canModifySuperAdmin: false,
    canManageSystem: false,
  };

  switch (role) {
    case 'farmer':
      return {
        ...defaults,
        canReadOwnFarm: true,
        canReadOwnDisease: true,
        canReadOwnRecommendations: true,
      };
    case 'officer':
      return {
        ...defaults,
        canViewOtherFarmers: true,
        canAccessOfficerDashboard: true,
        canViewAssignedFarmers: true,
        canViewAssignedVillages: true,
        canGenerateReports: true,
      };
    case 'expert':
      return {
        ...defaults,
        canViewOtherFarmers: true,
        canReviewCases: true,
        canUploadAdvice: true,
      };
    case 'district_admin':
      return {
        ...defaults,
        canViewOtherFarmers: true,
        canDeleteReports: true,
        canAccessOfficerDashboard: true,
        canViewAssignedFarmers: true,
        canViewAssignedVillages: true,
        canReviewCases: true,
        canUploadAdvice: true,
        canViewEntireDistrict: true,
        canAssignOfficers: true,
        canGenerateReports: true,
        canManageSystem: true,
      };
    case 'super_admin':
      return {
        canReadOwnFarm: true,
        canReadOwnDisease: true,
        canReadOwnRecommendations: true,
        canViewOtherFarmers: true,
        canDeleteReports: true,
        canAccessOfficerDashboard: true,
        canViewAssignedFarmers: true,
        canViewAssignedVillages: true,
        canReviewCases: true,
        canUploadAdvice: true,
        canViewEntireDistrict: true,
        canAssignOfficers: true,
        canGenerateReports: true,
        canModifySuperAdmin: true,
        canManageSystem: true,
      };
  }
}

export const DEMO_USERS: Record<UserRole, UserModel> = {
  farmer: {
    uid: 'demo_farmer_uid',
    fullName: 'Rajesh Kumar',
    phone: '+91 9876543210',
    email: 'rajesh.kumar@farmer.com',
    language: 'en',
    photo: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=120',
    gender: 'Male',
    dateOfBirth: '1984-08-15',
    state: 'Maharashtra',
    district: 'Nashik',
    village: 'Vadalibhoi',
    pincode: '422306',
    role: 'farmer',
    status: 'active',
    permissions: getPermissionsForRole('farmer'),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastLogin: new Date().toISOString(),
    deviceToken: 'fcm_token_farmer',
    profileCompleted: true,
  },
  officer: {
    uid: 'demo_officer_uid',
    fullName: 'Officer Vikram Singh',
    phone: '+91 8888888888',
    email: 'vikram.singh@government.in',
    language: 'en',
    photo: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=120',
    gender: 'Male',
    dateOfBirth: '1979-05-10',
    state: 'Maharashtra',
    district: 'Nashik',
    village: 'All',
    pincode: '422001',
    role: 'officer',
    status: 'active',
    permissions: getPermissionsForRole('officer'),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastLogin: new Date().toISOString(),
    deviceToken: 'fcm_token_officer',
    profileCompleted: true,
  },
  expert: {
    uid: 'demo_expert_uid',
    fullName: 'Dr. Ananya Iyer',
    phone: '+91 7777777777',
    email: 'ananya.iyer@agriuniversity.edu',
    language: 'en',
    photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=120',
    gender: 'Female',
    dateOfBirth: '1988-12-04',
    state: 'Maharashtra',
    district: 'Pune',
    village: 'N/A',
    pincode: '411007',
    role: 'expert',
    status: 'active',
    permissions: getPermissionsForRole('expert'),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastLogin: new Date().toISOString(),
    deviceToken: 'fcm_token_expert',
    profileCompleted: true,
  },
  district_admin: {
    uid: 'demo_district_admin_uid',
    fullName: 'District Magistrate S. Patil',
    phone: '+91 9999999999',
    email: 'patil.dm@nic.in',
    language: 'en',
    photo: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=120',
    gender: 'Male',
    dateOfBirth: '1974-03-22',
    state: 'Maharashtra',
    district: 'Nashik',
    village: 'All',
    pincode: '422002',
    role: 'district_admin',
    status: 'active',
    permissions: getPermissionsForRole('district_admin'),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastLogin: new Date().toISOString(),
    deviceToken: 'fcm_token_district_admin',
    profileCompleted: true,
  },
  super_admin: {
    uid: 'demo_super_admin_uid',
    fullName: 'KrishiSaarthi Super Admin',
    phone: '+91 9999900000',
    email: 'admin@krishisaarthi.org',
    language: 'en',
    photo: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=120',
    gender: 'Male',
    dateOfBirth: '1980-01-01',
    state: 'All States',
    district: 'All Districts',
    village: 'All',
    pincode: '400001',
    role: 'super_admin',
    status: 'active',
    permissions: getPermissionsForRole('super_admin'),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastLogin: new Date().toISOString(),
    deviceToken: 'fcm_token_super_admin',
    profileCompleted: true,
  },
};

const originalFetch = window.fetch;

// Intercept all fetch requests to automatically append the Bearer auth token for /api/* calls
try {
  Object.defineProperty(window, 'fetch', {
    configurable: true,
    enumerable: true,
    writable: true,
    value: async (input: RequestInfo | URL, init?: RequestInit) => {
      const token = localStorage.getItem('agromind_token');
      const urlStr = typeof input === 'string' ? input : (input instanceof URL ? input.toString() : '');
      if (token && urlStr.startsWith('/api/')) {
        init = init || {};
        init.headers = {
          ...init.headers,
          'Authorization': `Bearer ${token}`
        };
      }
      return originalFetch(input, init);
    }
  });
} catch (e) {
  console.warn('Could not redefine window.fetch with Object.defineProperty, trying direct assignment fallback:', e);
  try {
    // @ts-ignore
    window.fetch = async (input, init) => {
      const token = localStorage.getItem('agromind_token');
      const urlStr = typeof input === 'string' ? input : (input instanceof URL ? input.toString() : '');
      if (token && urlStr.startsWith('/api/')) {
        init = init || {};
        init.headers = {
          ...init.headers,
          'Authorization': `Bearer ${token}`
        };
      }
      return originalFetch(input, init);
    };
  } catch (err) {
    console.error('Fetch interception completely unavailable on this platform:', err);
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserModel | null>(null);
  const [farm, setFarm] = useState<FarmModel | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('agromind_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [currentLanguage, setCurrentLanguage] = useState<string>('en');

  // Load initial state from LocalStorage and verify session token against backend
  useEffect(() => {
    const initAuth = async () => {
      try {
        const savedToken = localStorage.getItem('agromind_token');
        const savedLang = localStorage.getItem('agromind_language') || 'en';
        setCurrentLanguage(savedLang);

        if (savedToken) {
          const response = await originalFetch('/api/auth/me', {
            headers: {
              'Authorization': `Bearer ${savedToken}`
            }
          });
          if (response.ok) {
            const data = await response.json();
            if (data.success && data.user) {
              setUser(data.user);
              setToken(savedToken);
              const savedFarm = localStorage.getItem('agromind_farm');
              if (savedFarm) {
                setFarm(JSON.parse(savedFarm));
              }
              const savedDemo = localStorage.getItem('agromind_demomode') === 'true';
              setIsDemoMode(savedDemo);
            } else {
              logout();
            }
          } else {
            logout();
          }
        } else {
          const savedUser = localStorage.getItem('agromind_user');
          const savedFarm = localStorage.getItem('agromind_farm');
          const savedDemo = localStorage.getItem('agromind_demomode') === 'true';
          if (savedUser) {
            setUser(JSON.parse(savedUser));
          }
          if (savedFarm) {
            setFarm(JSON.parse(savedFarm));
          }
          setIsDemoMode(savedDemo);
        }
      } catch (e) {
        console.error('Failed to verify session token:', e);
      } finally {
        setIsLoading(false);
      }
    };
    initAuth();
  }, []);

  const loginWithPhone = async (phone: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    if (isOffline) {
      setError('You are offline. Please check your internet connection.');
      setIsLoading(false);
      return false;
    }

    try {
      const response = await originalFetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone })
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        setError(data.error || 'Failed to send SMS verification code.');
        setIsLoading(false);
        return false;
      }

      setIsLoading(false);
      return true;
    } catch (err: any) {
      setError(err.message || 'Server connection failure.');
      setIsLoading(false);
      return false;
    }
  };

  const verifyOtpAndLogin = async (phone: string, code: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await originalFetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code })
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        setError(data.error || 'Invalid OTP code.');
        setIsLoading(false);
        return false;
      }

      setToken(data.token);
      setUser(data.user);
      setIsDemoMode(false);
      localStorage.setItem('agromind_token', data.token);
      localStorage.setItem('agromind_demomode', 'false');
      localStorage.setItem('agromind_user', JSON.stringify(data.user));
      setIsLoading(false);
      return true;
    } catch (err: any) {
      setError(err.message || 'Server connection failure.');
      setIsLoading(false);
      return false;
    }
  };

  const loginWithGoogle = async (): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    if (isOffline) {
      setError('You are offline. Please check your internet connection.');
      setIsLoading(false);
      return false;
    }

    try {
      const googleEmail = `google_user_${Math.random().toString(36).substring(2, 8)}@gmail.com`;
      const response = await originalFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: googleEmail,
          password: 'google_oauth_fallback_password_999',
          fullName: 'Rajesh Kumar',
          phone: '9876543210',
          role: 'farmer'
        })
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        setError(data.error || 'Google login failed on backend.');
        setIsLoading(false);
        return false;
      }

      setToken(data.token);
      setUser(data.user);
      setIsDemoMode(false);
      localStorage.setItem('agromind_token', data.token);
      localStorage.setItem('agromind_demomode', 'false');
      localStorage.setItem('agromind_user', JSON.stringify(data.user));
      setIsLoading(false);
      return true;
    } catch (err: any) {
      setError(err.message || 'Server connection failure.');
      setIsLoading(false);
      return false;
    }
  };

  const loginWithEmailAndPassword = async (email: string, password: string, role: UserRole): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await originalFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role })
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        setError(data.error || 'Invalid credentials or role combination.');
        setIsLoading(false);
        return false;
      }

      setToken(data.token);
      setUser(data.user);
      setIsDemoMode(false);
      localStorage.setItem('agromind_token', data.token);
      localStorage.setItem('agromind_demomode', 'false');
      localStorage.setItem('agromind_user', JSON.stringify(data.user));
      setIsLoading(false);
      return true;
    } catch (err: any) {
      setError(err.message || 'Server connection failure.');
      setIsLoading(false);
      return false;
    }
  };

  const loginGuest = async (): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    const guestEmail = `guest_${Math.random().toString(36).substring(2, 10)}@krishisaarthi.org`;
    const guestPhone = `9${Math.floor(100000000 + Math.random() * 900000000)}`;

    try {
      const response = await originalFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: guestEmail,
          password: 'guest_secure_password_123',
          fullName: 'Guest Farmer',
          phone: guestPhone,
          role: 'farmer'
        })
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        setError(data.error || 'Guest initialization failed on server.');
        setIsLoading(false);
        return false;
      }

      setToken(data.token);
      setUser(data.user);
      setIsDemoMode(false);
      localStorage.setItem('agromind_token', data.token);
      localStorage.setItem('agromind_demomode', 'false');
      localStorage.setItem('agromind_user', JSON.stringify(data.user));

      const guestFarm: FarmModel = {
        farmId: 'farm_' + Math.random().toString(36).substr(2, 9),
        ownerId: data.user.uid,
        farmName: 'Tomato Plot A',
        farmArea: '4.5',
        soilType: 'Black Clayey Soil',
        waterSource: 'Drip Irrigation from Borewell',
        latitude: 20.2526,
        longitude: 74.2215,
        crop: 'Tomato',
        cropSeason: 'Kharif',
        irrigationMethod: 'Drip',
        groundwaterDepth: '120m',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setFarm(guestFarm);
      localStorage.setItem('agromind_farm', JSON.stringify(guestFarm));

      setIsLoading(false);
      return true;
    } catch (err: any) {
      setError(err.message || 'Server connection failure.');
      setIsLoading(false);
      return false;
    }
  };

  const loginAsDemoRole = async (role: UserRole): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    const demoEmails: Record<UserRole, string> = {
      farmer: 'rajesh.kumar@farmer.com',
      officer: 'vikram.singh@government.in',
      expert: 'ananya.iyer@agriuniversity.edu',
      district_admin: 'patil.dm@nic.in',
      super_admin: 'admin@krishisaarthi.org',
    };

    try {
      const response = await originalFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: demoEmails[role], password: '123456' })
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        setError(data.error || 'Demo session initialization failed.');
        setIsLoading(false);
        return false;
      }

      setToken(data.token);
      setUser(data.user);
      setIsDemoMode(true);
      localStorage.setItem('agromind_token', data.token);
      localStorage.setItem('agromind_demomode', 'true');
      localStorage.setItem('agromind_user', JSON.stringify(data.user));

      if (role === 'farmer') {
        const demoFarm: FarmModel = {
          farmId: 'demo_farm_id',
          ownerId: data.user.uid,
          farmName: 'Tomato Plot A',
          farmArea: '4.5',
          soilType: 'Black Clayey Soil',
          waterSource: 'Drip Irrigation from Borewell',
          latitude: 20.2526,
          longitude: 74.2215,
          crop: 'Tomato',
          cropSeason: 'Kharif',
          irrigationMethod: 'Drip',
          groundwaterDepth: '120m',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        setFarm(demoFarm);
        localStorage.setItem('agromind_farm', JSON.stringify(demoFarm));
      } else {
        setFarm(null);
        localStorage.removeItem('agromind_farm');
      }

      setIsLoading(false);
      return true;
    } catch (err: any) {
      setError(err.message || 'Server connection failure.');
      setIsLoading(false);
      return false;
    }
  };

  const completeProfileFlow = async (
    userDetails: Partial<UserModel>,
    farmDetails: Partial<FarmModel>
  ): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await originalFetch('/api/auth/complete-profile', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ userDetails })
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        setError(data.error || 'Failed to register your profile metadata.');
        setIsLoading(false);
        return;
      }

      setUser(data.user);
      localStorage.setItem('agromind_user', JSON.stringify(data.user));

      if (data.user.role === 'farmer') {
        const newFarm: FarmModel = {
          farmId: 'farm_' + Math.random().toString(36).substr(2, 9),
          ownerId: data.user.uid,
          farmName: farmDetails.farmName || 'My Primary Farm',
          farmArea: farmDetails.farmArea || '2',
          soilType: farmDetails.soilType || 'Sandy Loam',
          waterSource: farmDetails.waterSource || 'Canal',
          latitude: farmDetails.latitude || 20.005,
          longitude: farmDetails.longitude || 73.789,
          crop: farmDetails.crop || 'Rice',
          cropSeason: farmDetails.cropSeason || 'Kharif',
          irrigationMethod: farmDetails.irrigationMethod || 'Flood',
          groundwaterDepth: farmDetails.groundwaterDepth || '50m',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        setFarm(newFarm);
        localStorage.setItem('agromind_farm', JSON.stringify(newFarm));
      }

      setIsLoading(false);
    } catch (err: any) {
      setError(err.message || 'Server connection failure.');
      setIsLoading(false);
    }
  };

  const updateUser = async (details: Partial<UserModel>) => {
    if (!user) return;
    try {
      const response = await originalFetch('/api/auth/update', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ details })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setUser(data.user);
        localStorage.setItem('agromind_user', JSON.stringify(data.user));
      }
    } catch (e) {
      console.error('Failed to update user profile on server', e);
    }
  };

  const updateFarm = async (details: Partial<FarmModel>) => {
    if (!farm) return;
    const updated = { ...farm, ...details, updatedAt: new Date().toISOString() };
    setFarm(updated);
    localStorage.setItem('agromind_farm', JSON.stringify(updated));
  };

  const logout = () => {
    setUser(null);
    setFarm(null);
    setToken(null);
    setIsDemoMode(false);
    localStorage.removeItem('agromind_user');
    localStorage.removeItem('agromind_farm');
    localStorage.removeItem('agromind_demomode');
    localStorage.removeItem('agromind_token');
  };

  const setLanguage = (langCode: string) => {
    setCurrentLanguage(langCode);
    localStorage.setItem('agromind_language', langCode);
    if (user) {
      updateUser({ language: langCode });
    }
  };

  const setOfflineState = (offline: boolean) => {
    setIsOffline(offline);
  };

  const clearError = () => setError(null);

  return (
    <AppContext.Provider
      value={{
        user,
        farm,
        isLoading,
        error,
        isOffline,
        isDemoMode,
        currentLanguage,
        loginWithPhone,
        verifyOtpAndLogin,
        loginWithGoogle,
        loginWithEmailAndPassword,
        loginGuest,
        loginAsDemoRole,
        completeProfileFlow,
        updateUser,
        updateFarm,
        logout,
        setLanguage,
        setOfflineState,
        clearError,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
