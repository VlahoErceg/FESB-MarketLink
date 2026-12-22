export interface Listing {
  id: number;
  sellerId: number;
  title: string;
  description: string;
  price: number;
  categoryId: number;
  categoryName?: string;
  sellerName?: string;
  location: string;
  stockQuantity: number;
  condition: string;
  status: 'ACTIVE' | 'INACTIVE' | 'REMOVED';
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}
