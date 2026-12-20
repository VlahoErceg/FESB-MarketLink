export interface Listing {
  id: number;
  sellerId: number;
  title: string;
  description: string;
  price: number;
  categoryId: number;
  location: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}
