const rawBase = (import.meta.env.VITE_ADMIN_PATH as string | undefined) || '/studio-hq';

export const ADMIN_BASE = rawBase.startsWith('/') ? rawBase.replace(/\/+$/, '') : `/${rawBase.replace(/\/+$/, '')}`;

export function adminPath(subPath: string): string {
  const clean = subPath.startsWith('/') ? subPath : `/${subPath}`;
  return `${ADMIN_BASE}${clean}`;
}
