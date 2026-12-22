export type UserRole = 'buyer' | 'seller' | 'admin';

export interface AuthUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  roles: UserRole[];
  phone?: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: 'Bearer';
  user: AuthUser;
}

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
const ACCESS_TOKEN_KEY = 'marketlink-demo-auth-token';

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  authenticated = false,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (authenticated) {
    const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });
  const payload = (await response.json()) as {
    message?: string | string[];
  };

  if (!response.ok) {
    const message = Array.isArray(payload.message)
      ? payload.message.join(' ')
      : payload.message;
    throw new Error(message ?? `API request failed (${response.status}).`);
  }

  return payload as T;
}

export function getAccessToken(): string | null {
  return sessionStorage.getItem(ACCESS_TOKEN_KEY);
}

export function storeAccessToken(token: string): void {
  sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
}

export function clearAccessToken(): void {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
}

export function login(email: string, password: string): Promise<AuthResponse> {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function register(input: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}): Promise<AuthResponse> {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getCurrentUser(): Promise<AuthUser> {
  return apiRequest('/auth/me', {}, true);
}

export function logout(): Promise<{ message: string }> {
  return apiRequest('/auth/logout', { method: 'POST' }, true);
}

export function getFavorites(): Promise<number[]> {
  return apiRequest('/favorites', {}, true);
}

export function addFavorite(productId: number): Promise<{ productId: number }> {
  return apiRequest(`/favorites/${productId}`, { method: 'POST' }, true);
}

export function removeFavorite(productId: number): Promise<{ productId: number }> {
  return apiRequest(`/favorites/${productId}`, { method: 'DELETE' }, true);
}
