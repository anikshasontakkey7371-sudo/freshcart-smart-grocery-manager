export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export const UNITS = ['PIECE', 'G', 'GRAM', 'KG', 'ML', 'L', 'TBSP', 'TSP', 'PACK'] as const;
export type UnitType = (typeof UNITS)[number];

export function formatINR(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit & { householdId?: string } = {},
): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('sg_token') : null;
  const headers = new Headers(options.headers || {});

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (options.householdId) {
    headers.set('x-household-id', options.householdId);
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(Array.isArray(err.message) ? err.message.join(', ') : err.message || 'Request failed');
  }

  return res.json();
}
