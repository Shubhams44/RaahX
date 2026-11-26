import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import authService from '../services/authService';

const DEFAULT_INSTITUTION = {
  institutionName: 'Institution Placement Cell',
  shortName: 'RaahX T&P',
  affiliatedUniversity: '',
  logoUrl: '',
  departments: ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE'],
  courses: ['B.Tech', 'M.Tech', 'MCA', 'MBA', 'BCA', 'B.Sc'],
  activeAcademicYear: '2026-27'
};

const InstitutionContext = createContext(null);

export const InstitutionProvider = ({ children }) => {
  const [institution, setInstitution] = useState(DEFAULT_INSTITUTION);
  const [isLoaded, setIsLoaded] = useState(false);

  const reloadInstitution = useCallback(async () => {
    try {
      const data = await authService.getInstitution();
      if (data) {
        setInstitution(data);
      }
    } catch {
      // Fallback safely to generic non-college-specific defaults when backend is offline
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    reloadInstitution();
  }, [reloadInstitution]);

  return (
    <InstitutionContext.Provider value={{ institution, setInstitution, reloadInstitution, isLoaded }}>
      {children}
    </InstitutionContext.Provider>
  );
};

export const useInstitution = () => {
  const context = useContext(InstitutionContext);
  if (!context) {
    throw new Error('useInstitution must be used within an InstitutionProvider');
  }
  return context;
};

