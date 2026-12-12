import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { apiRequest } from './api';
import type { Cart, CartItem, Product, StoreOrder, User } from './types';

const emptyCart: Cart = {
  items: [],
  subtotal: 0,
  discountAmount: 0,
  shippingFee: 0,
  total: 0,
  couponCode: null,
  discountPercentage: 0,
};

interface AuthPayload {
  access_token: string;
  user: User;
}

interface StoreContextValue {
  products: Product[];
  cart: Cart;
  user: User | null;
  loadingProducts: boolean;
  error: string;
  clearError: () => void;
  addToCart: (product: Product, size: string, color: string) => Promise<void>;
  setQuantity: (item: CartItem, quantity: number) => Promise<void>;
  removeFromCart: (item: CartItem) => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (values: {
    name: string;
    email: string;
    password: string;
    phone: string;
  }) => Promise<void>;
  signOut: () => void;
  getOrders: () => Promise<StoreOrder[]>;
  placeOrder: (values: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    province: string;
    postalCode: string;
    paymentMethod: string;
  }) => Promise<StoreOrder>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function readGuestCart(): Cart {
  const raw = localStorage.getItem('ethnc-guest-cart');
  if (!raw) return emptyCart;
  try {
    return JSON.parse(raw) as Cart;
  } catch (error) {
    console.error('Unable to read the saved guest bag.', error);
    localStorage.removeItem('ethnc-guest-cart');
    return emptyCart;
  }
}

function calculateCart(items: CartItem[]): Cart {
  const subtotal = items.reduce((sum, item) => sum + item.itemTotal, 0);
  const shippingFee = items.length > 0 && subtotal < 5000 ? 250 : 0;
  return {
    ...emptyCart,
    items,
    subtotal,
    shippingFee,
    total: subtotal + shippingFee,
  };
}

export function StoreProvider({ children }: PropsWithChildren) {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<Cart>(readGuestCart);
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem('ethnc-token'),
  );
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('ethnc-user');
    return saved ? (JSON.parse(saved) as User) : null;
  });
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [error, setError] = useState('');

  const reportError = useCallback((cause: unknown): never => {
    const message =
      cause instanceof Error ? cause.message : 'Something went wrong.';
    setError(message);
    throw cause;
  }, []);

  const refreshCart = useCallback(
    async (accessToken: string) => {
      const current = await apiRequest<Cart>('/cart', accessToken);
      setCart(current);
      localStorage.removeItem('ethnc-guest-cart');
    },
    [],
  );

  useEffect(() => {
    apiRequest<Product[]>('/products')
      .then(setProducts)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Unable to load products.'))
      .finally(() => setLoadingProducts(false));
  }, []);

  useEffect(() => {
    if (!token) return;
    apiRequest<{ profile: User }>('/auth/profile', token)
      .then(({ profile }) => {
        setUser(profile);
        localStorage.setItem('ethnc-user', JSON.stringify(profile));
        return refreshCart(token);
      })
      .catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : 'Your session could not be restored.');
        localStorage.removeItem('ethnc-token');
        localStorage.removeItem('ethnc-user');
        setToken(null);
        setUser(null);
      });
  }, [refreshCart, token]);

  const saveAuth = useCallback(
    async ({ access_token, user: signedInUser }: AuthPayload) => {
      const guestItems = readGuestCart().items;
      localStorage.setItem('ethnc-token', access_token);
      localStorage.setItem('ethnc-user', JSON.stringify(signedInUser));
      setToken(access_token);
      setUser(signedInUser);

      for (const item of guestItems) {
        await apiRequest<Cart>('/cart', access_token, {
          method: 'POST',
          body: JSON.stringify({
            productId: item.productId,
            quantity: item.quantity,
            size: item.size,
            color: item.color,
          }),
        });
      }
      await refreshCart(access_token);
    },
    [refreshCart],
  );

  const addToCart = useCallback(
    async (product: Product, size: string, color: string) => {
      setError('');
      try {
        if (token) {
          setCart(
            await apiRequest<Cart>('/cart', token, {
              method: 'POST',
              body: JSON.stringify({ productId: product.id, quantity: 1, size, color }),
            }),
          );
          return;
        }
        const items = [...cart.items];
        const existing = items.find(
          (item) => item.productId === product.id && item.size === size && item.color === color,
        );
        if (existing) {
          existing.quantity += 1;
          existing.itemTotal = existing.quantity * existing.price;
        } else {
          items.push({
            productId: product.id,
            name: product.name,
            price: product.price,
            quantity: 1,
            size,
            color,
            itemTotal: product.price,
          });
        }
        const updated = calculateCart(items);
        setCart(updated);
        localStorage.setItem('ethnc-guest-cart', JSON.stringify(updated));
      } catch (cause) {
        reportError(cause);
      }
    },
    [cart.items, reportError, token],
  );

  const setQuantity = useCallback(
    async (item: CartItem, quantity: number) => {
      setError('');
      try {
        if (token) {
          setCart(
            await apiRequest<Cart>('/cart', token, {
              method: 'PATCH',
              body: JSON.stringify({
                productId: item.productId,
                quantity,
                size: item.size,
                color: item.color,
              }),
            }),
          );
          return;
        }
        const items = cart.items
          .map((current) =>
            current.productId === item.productId
              ? { ...current, quantity, itemTotal: current.price * quantity }
              : current,
          )
          .filter((current) => current.quantity > 0);
        const updated = calculateCart(items);
        setCart(updated);
        localStorage.setItem('ethnc-guest-cart', JSON.stringify(updated));
      } catch (cause) {
        reportError(cause);
      }
    },
    [cart.items, reportError, token],
  );

  const removeFromCart = useCallback(
    async (item: CartItem) => {
      if (!token) {
        await setQuantity(item, 0);
        return;
      }
      setError('');
      try {
        setCart(
          await apiRequest<Cart>(
            `/cart/${user?.id}/item/${item.productId}?size=${encodeURIComponent(item.size)}&color=${encodeURIComponent(item.color)}`,
            token,
            {
            method: 'DELETE',
            },
          ),
        );
      } catch (cause) {
        reportError(cause);
      }
    },
    [reportError, setQuantity, token, user?.id],
  );

  const applyCoupon = useCallback(
    async (code: string) => {
      if (!token || !user) throw new Error('Sign in to apply a coupon.');
      setError('');
      try {
        setCart(
          await apiRequest<Cart>(`/cart/${user.id}/coupon`, token, {
            method: 'POST',
            body: JSON.stringify({ code }),
          }),
        );
      } catch (cause) {
        reportError(cause);
      }
    },
    [reportError, token, user],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      setError('');
      try {
        await saveAuth(
          await apiRequest<AuthPayload>('/auth/login', null, {
            method: 'POST',
            body: JSON.stringify({ email, password }),
          }),
        );
      } catch (cause) {
        reportError(cause);
      }
    },
    [reportError, saveAuth],
  );

  const signUp = useCallback(
    async (values: { name: string; email: string; password: string; phone: string }) => {
      setError('');
      try {
        await saveAuth(
          await apiRequest<AuthPayload>('/auth/register', null, {
            method: 'POST',
            body: JSON.stringify(values),
          }),
        );
      } catch (cause) {
        reportError(cause);
      }
    },
    [reportError, saveAuth],
  );

  const signOut = useCallback(() => {
    localStorage.removeItem('ethnc-token');
    localStorage.removeItem('ethnc-user');
    setToken(null);
    setUser(null);
    setCart(readGuestCart());
    setError('');
  }, []);

  const getOrders = useCallback(async (): Promise<StoreOrder[]> => {
    if (!token) throw new Error('Sign in to view your orders.');
    try {
      return await apiRequest<StoreOrder[]>('/orders/my-orders', token);
    } catch (cause) {
      return reportError(cause);
    }
  }, [reportError, token]);

  const placeOrder = useCallback(
    async (values: {
      fullName: string;
      phone: string;
      address: string;
      city: string;
      province: string;
      postalCode: string;
      paymentMethod: string;
    }): Promise<StoreOrder> => {
      if (!token) throw new Error('Sign in to complete your order.');
      setError('');
      try {
        const order = await apiRequest<StoreOrder>('/orders', token, {
          method: 'POST',
          body: JSON.stringify({
            shippingAddress: values,
            paymentMethod: values.paymentMethod,
          }),
        });
        await refreshCart(token);
        return order;
      } catch (cause) {
        return reportError(cause);
      }
    },
    [refreshCart, reportError, token],
  );

  const value = useMemo(
    () => ({
      products,
      cart,
      user,
      loadingProducts,
      error,
      clearError: () => setError(''),
      addToCart,
      setQuantity,
      removeFromCart,
      applyCoupon,
      signIn,
      signUp,
      signOut,
      getOrders,
      placeOrder,
    }),
    [
      addToCart,
      applyCoupon,
      cart,
      error,
      getOrders,
      loadingProducts,
      placeOrder,
      products,
      removeFromCart,
      setQuantity,
      signIn,
      signOut,
      signUp,
      user,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used inside StoreProvider.');
  return context;
}
