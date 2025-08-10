import React from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { ShoppingCart, User, Search, Menu } from 'lucide-react';
import { useApp } from '../App';
import { supabase } from '../utils/supabase/client';

type Page = 'home' | 'catalog' | 'product' | 'cart' | 'checkout' | 'login' | 'signup' | 'admin' | 'orders';

interface HeaderProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
}

export function Header({ currentPage, onNavigate }: HeaderProps) {
  const { cart, user, setUser, setAccessToken } = useApp();
  
  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      setAccessToken(null);
      onNavigate('home');
    } catch (error) {
      console.log('Logout error:', error);
      // Fallback to simple reload
      window.location.reload();
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Logo */}
        <div className="flex items-center">
          <button
            onClick={() => onNavigate('home')}
            className="text-xl font-semibold hover:opacity-80 transition-opacity"
          >
            ShopFlow
          </button>
        </div>

        {/* Navigation */}
        <nav className="hidden md:flex items-center space-x-6">
          <Button
            variant={currentPage === 'home' ? 'default' : 'ghost'}
            onClick={() => onNavigate('home')}
          >
            Home
          </Button>
          <Button
            variant={currentPage === 'catalog' ? 'default' : 'ghost'}
            onClick={() => onNavigate('catalog')}
          >
            Products
          </Button>
          {user && user.email === 'admin@example.com' && (
            <Button
              variant={currentPage === 'admin' ? 'default' : 'ghost'}
              onClick={() => onNavigate('admin')}
            >
              Admin
            </Button>
          )}
          {user && (
            <Button
              variant={currentPage === 'orders' ? 'default' : 'ghost'}
              onClick={() => onNavigate('orders')}
            >
              Orders
            </Button>
          )}
        </nav>

        {/* Right side actions */}
        <div className="flex items-center space-x-4">
          {/* Search icon */}
          <Button variant="ghost" size="icon">
            <Search className="h-5 w-5" />
          </Button>

          {/* Cart */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onNavigate('cart')}
            className="relative"
          >
            <ShoppingCart className="h-5 w-5" />
            {cartItemCount > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center text-xs p-0"
              >
                {cartItemCount}
              </Badge>
            )}
          </Button>

          {/* User menu */}
          {user ? (
            <div className="flex items-center space-x-2">
              <span className="hidden sm:inline text-sm">Hello, {user.name || user.email}</span>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                title="Logout"
              >
                <User className="h-5 w-5" />
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              onClick={() => onNavigate('login')}
            >
              Login
            </Button>
          )}

          {/* Mobile menu */}
          <Button variant="ghost" size="icon" className="md:hidden">
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </header>
  );
}