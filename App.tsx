import React, { useState, useEffect, createContext, useContext } from 'react';
import { supabase } from './utils/supabase/client';
import { Header } from './components/Header';
import { Homepage } from './components/Homepage';
import { ProductCatalog } from './components/ProductCatalog';
import { ProductDetail } from './components/ProductDetail';
import { Cart } from './components/Cart';
import { Checkout } from './components/Checkout';
import { Login } from './components/Login';
import { Signup } from './components/Signup';
import { AdminDashboard } from './components/AdminDashboard';
import { OrderTracking } from './components/OrderTracking';
import { Toaster } from './components/ui/sonner';
import { projectId, publicAnonKey } from './utils/supabase/info';

type CartItem = {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
};

type User = {
  id: string;
  email: string;
  name?: string;
};

type AppContextType = {
  cart: CartItem[];
  addToCart: (product: any) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  user: User | null;
  setUser: (user: User | null) => void;
  accessToken: string | null;
  setAccessToken: (token: string | null) => void;
};

const AppContext = createContext<AppContextType | null>(null);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

type Page = 'home' | 'catalog' | 'product' | 'cart' | 'checkout' | 'login' | 'signup' | 'admin' | 'orders';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  // Initialize sample data and check for existing session
  useEffect(() => {
    const initializeApp = async () => {
      // Initialize sample data
      try {
        await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cd9f4eaf/init`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        });
      } catch (error) {
        console.log('Error initializing data:', error);
      }

      // Check for existing session
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (session?.access_token) {
          setAccessToken(session.access_token);
          setUser({
            id: session.user.id,
            email: session.user.email || '',
            name: session.user.user_metadata?.name
          });
        }
      } catch (error) {
        console.log('Error checking session:', error);
      }
    };

    initializeApp();
  }, []);

  const addToCart = (product: any) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.id === product.id);
      if (existingItem) {
        return prevCart.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        return [...prevCart, {
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          quantity: 1
        }];
      }
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prevCart => prevCart.filter(item => item.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(prevCart =>
      prevCart.map(item =>
        item.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const navigateToProduct = (productId: string) => {
    setSelectedProductId(productId);
    setCurrentPage('product');
  };

  const contextValue: AppContextType = {
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    user,
    setUser,
    accessToken,
    setAccessToken
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <Homepage onNavigateToProduct={navigateToProduct} onNavigate={setCurrentPage} />;
      case 'catalog':
        return <ProductCatalog onNavigateToProduct={navigateToProduct} />;
      case 'product':
        return <ProductDetail productId={selectedProductId} onNavigate={setCurrentPage} />;
      case 'cart':
        return <Cart onNavigate={setCurrentPage} />;
      case 'checkout':
        return <Checkout onNavigate={setCurrentPage} />;
      case 'login':
        return <Login onNavigate={setCurrentPage} />;
      case 'signup':
        return <Signup onNavigate={setCurrentPage} />;
      case 'admin':
        return <AdminDashboard onNavigate={setCurrentPage} />;
      case 'orders':
        return <OrderTracking onNavigate={setCurrentPage} />;
      default:
        return <Homepage onNavigateToProduct={navigateToProduct} onNavigate={setCurrentPage} />;
    }
  };

  return (
    <AppContext.Provider value={contextValue}>
      <div className="min-h-screen bg-background">
        <Header currentPage={currentPage} onNavigate={setCurrentPage} />
        <main>
          {renderPage()}
        </main>
        <Toaster />
      </div>
    </AppContext.Provider>
  );
}