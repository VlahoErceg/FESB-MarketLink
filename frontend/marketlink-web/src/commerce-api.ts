import { apiRequest } from './auth-api';
import type { CartLine } from './types';

export interface ApiOrderItem {
  productId: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
  sellerId: number;
  seller: string;
}

export interface ApiOrder {
  id: number;
  buyerId: number;
  buyerName: string;
  createdAt: string;
  total: number;
  shippingAddress: string;
  status: string;
  items: ApiOrderItem[];
}

export interface ApiNotification {
  id: number;
  text: string;
  createdAt: string;
  read: boolean;
}

export interface CartMergeResponse {
  items: CartLine[];
  omittedProductIds: number[];
}

export function getCart(): Promise<CartLine[]> {
  return apiRequest('/cart', {}, true);
}

export function saveCart(items: CartLine[]): Promise<CartLine[]> {
  return apiRequest(
    '/cart',
    { method: 'PUT', body: JSON.stringify({ items }) },
    true,
  );
}

export function mergeCart(items: CartLine[]): Promise<CartMergeResponse> {
  return apiRequest(
    '/cart/merge',
    { method: 'POST', body: JSON.stringify({ items }) },
    true,
  );
}

export function getOrders(): Promise<ApiOrder[]> {
  return apiRequest('/orders', {}, true);
}

export function checkout(input: {
  shippingAddress: string;
  idempotencyKey: string;
}): Promise<ApiOrder> {
  return apiRequest(
    '/orders/checkout',
    { method: 'POST', body: JSON.stringify(input) },
    true,
  );
}

export function cancelOrder(orderId: string): Promise<ApiOrder> {
  return apiRequest(`/orders/${orderId}/cancel`, { method: 'POST' }, true);
}

export function getNotifications(): Promise<ApiNotification[]> {
  return apiRequest('/notifications', {}, true);
}

export function createNotification(message: string): Promise<ApiNotification> {
  return apiRequest(
    '/notifications',
    { method: 'POST', body: JSON.stringify({ message }) },
    true,
  );
}

export function markNotificationRead(id: string): Promise<ApiNotification> {
  return apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }, true);
}

export function markAllNotificationsRead(): Promise<ApiNotification[]> {
  return apiRequest('/notifications/read-all', { method: 'PATCH' }, true);
}
