import { apiRequest } from './auth-api';

export interface ApiCategory {
  id: number;
  name: string;
}

export interface ApiListing {
  id: number;
  sellerId: number;
  sellerName: string;
  title: string;
  description: string;
  price: number;
  categoryId: number;
  categoryName: string;
  location: string;
  stockQuantity: number;
  condition: string;
  status: 'ACTIVE' | 'INACTIVE' | 'REMOVED';
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NewApiListing {
  title: string;
  description?: string;
  price: number;
  categoryId: number;
  location: string;
  stockQuantity: number;
  condition: string;
}

export type ApiListingUpdate = Partial<
  Pick<
    ApiListing,
    | 'title'
    | 'description'
    | 'price'
    | 'categoryId'
    | 'location'
    | 'stockQuantity'
    | 'condition'
    | 'status'
  >
> & { imageUrl?: string };

export function getCategories(): Promise<ApiCategory[]> {
  return apiRequest('/categories');
}

export function getListings(): Promise<ApiListing[]> {
  return apiRequest('/listings');
}

export function getManagedListings(): Promise<ApiListing[]> {
  return apiRequest('/listings/manage', {}, true);
}

export function createListing(listing: NewApiListing): Promise<ApiListing> {
  return apiRequest(
    '/listings',
    { method: 'POST', body: JSON.stringify(listing) },
    true,
  );
}

export function updateListing(
  id: number,
  listing: ApiListingUpdate,
): Promise<ApiListing> {
  return apiRequest(
    `/listings/${id}`,
    { method: 'PATCH', body: JSON.stringify(listing) },
    true,
  );
}
