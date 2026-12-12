export type UserRole = 'USER' | 'ADMIN';

export interface MoneyDTO {
  amount: number;
  currency: string;
}

export interface AuthTokenResponse {
  accessToken: string;
  tokenType: string;
}

export interface RegisterUserRequestDTO {
  email: string;
  password: string;
}

export interface RegisterUserResponseDTO {
  userId: string;
  email: string;
  active: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface CurrentUserResponse {
  userId: string;
  email: string;
  role?: UserRole | null;
  roles?: string[];
  authorities?: Array<string | { authority?: string }>;
  userRole?: string;
  active?: boolean;
}

export interface ProductSummaryDTO {
  productId: string;
  productName: string;
  productDescription: string;
  productPrice: MoneyDTO;
  productAvailable: boolean;
  imageUrl?: string;
  category?: string;
}

export interface GetAllProductsResponseDTO {
  products: ProductSummaryDTO[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface CreateProductRequestDTO {
  productName: string;
  productDescription: string;
  productPrice: MoneyDTO;
}

export interface UpdateProductRequestDTO {
  productName: string;
  productDescription: string;
  productPrice: MoneyDTO;
}

export interface ChangeProductStatusRequestDTO {
  productStatus: boolean;
}

export interface CartItemSnapshotDTO {
  productId: string;
  productName: string;
  productDescription: string;
  quantity: number;
  unitPrice: MoneyDTO;
  isAvailable?: boolean;
  available?: boolean;
  subTotal: MoneyDTO;
  imageUrl?: string;
}

export interface GetCartResponseDTO {
  cartId: string;
  currency: string;
  cartItemSnapshotDTOS: CartItemSnapshotDTO[];
  total: MoneyDTO;
  cartEmpty?: boolean;
  isCartEmpty?: boolean;
}

export interface CreateCartResponseDTO {
  cartId: string;
  currency: string;
  cartEmpty?: boolean;
  isCartEmpty?: boolean;
}

export interface AddItemToCartResponseDTO {
  cartId: string;
  productId: string;
  quantity: number;
  subtotal: MoneyDTO;
}

export interface UpdateCartItemQuantityResponseDTO {
  cartId: string;
  productId: string;
  quantity: number;
  subtotal: MoneyDTO;
}

export interface RemoveItemFromCartResponseDTO {
  cartId: string;
  removedProductId: string;
  cartEmpty?: boolean;
  isCartEmpty?: boolean;
}

export interface ClearCartResponseDTO {
  cartId: string;
  cartEmpty?: boolean;
  isCartEmpty?: boolean;
}
