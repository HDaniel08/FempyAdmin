import { useContext } from 'react';
import { SuperAdminContext } from './SuperAdminContext';

export function useSuperAdmin() {
  const ctx = useContext(SuperAdminContext);
  if (!ctx) throw new Error('useSuperAdmin csak SuperAdminProvider alatt használható.');
  return ctx;
}
