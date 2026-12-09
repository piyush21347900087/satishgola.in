const API_BASE = '/api';

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest<T = any>(
  path: string,
  options: RequestInit & { isFormData?: boolean } = {}
): Promise<T> {
  const token = localStorage.getItem('cea_token');
  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) || {}),
  };

  if (!options.isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const data = await res.json();
    if (!res.ok) {
      throw new ApiError(data.error || 'Request failed', res.status, data.details);
    }
    return data as T;
  }

  if (!res.ok) {
    const text = await res.text();
    throw new ApiError(text || 'Request failed', res.status);
  }
  return (await res.text()) as unknown as T;
}

export async function uploadFile(file: File, folder = 'general'): Promise<{ url: string; filename: string }> {
  const form = new FormData();
  form.append('file', file);
  return apiRequest(`/uploads?folder=${encodeURIComponent(folder)}`, {
    method: 'POST',
    body: form,
    isFormData: true,
  });
}

export function formatCurrency(amount: number, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount || 0);
}
