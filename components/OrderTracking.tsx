import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Package, Truck, CheckCircle, Clock } from 'lucide-react';
import { projectId } from '../utils/supabase/info';
import { useApp } from '../App';
import { ImageWithFallback } from './figma/ImageWithFallback';

type Page = 'home' | 'catalog' | 'product' | 'cart' | 'checkout' | 'login' | 'signup' | 'admin' | 'orders';

interface OrderTrackingProps {
  onNavigate: (page: Page) => void;
}

export function OrderTracking({ onNavigate }: OrderTrackingProps) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user, accessToken } = useApp();

  useEffect(() => {
    if (!user) {
      onNavigate('login');
      return;
    }

    fetchOrders();
  }, [user]);

  const fetchOrders = async () => {
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cd9f4eaf/orders`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        const ordersData = await response.json();
        setOrders(ordersData);
      } else {
        console.log('Failed to fetch orders');
      }
    } catch (error) {
      console.log('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-500" />;
      case 'shipped':
        return <Truck className="w-5 h-5 text-blue-500" />;
      case 'delivered':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      default:
        return <Package className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'secondary';
      case 'shipped':
        return 'default';
      case 'delivered':
        return 'default';
      case 'cancelled':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  if (!user) {
    return null;
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-48"></div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Order History</h1>
        <Button onClick={() => onNavigate('catalog')}>
          Continue Shopping
        </Button>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-12">
          <Package className="w-16 h-16 text-muted-foreground mx-auto mb-6" />
          <h2 className="text-2xl font-bold mb-4">No orders yet</h2>
          <p className="text-muted-foreground mb-6">
            You haven't placed any orders yet. Start shopping to see your orders here.
          </p>
          <Button onClick={() => onNavigate('catalog')}>
            Browse Products
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order: any) => (
            <Card key={order.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {getStatusIcon(order.status)}
                      Order #{order.id.slice(0, 8)}
                    </CardTitle>
                    <p className="text-muted-foreground">
                      Placed on {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge variant={getStatusColor(order.status) as any}>
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </Badge>
                    <p className="text-xl font-bold mt-1">${order.total.toFixed(2)}</p>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {/* Order Items */}
                <div>
                  <h4 className="font-semibold mb-3">Items ({order.items?.length || 0})</h4>
                  <div className="space-y-3">
                    {order.items?.map((item: any, index: number) => (
                      <div key={index} className="flex items-center gap-4">
                        <ImageWithFallback
                          src={item.image}
                          alt={item.name}
                          className="w-16 h-16 object-cover rounded"
                        />
                        <div className="flex-1">
                          <h5 className="font-medium">{item.name}</h5>
                          <p className="text-muted-foreground text-sm">
                            Quantity: {item.quantity} × ${item.price.toFixed(2)}
                          </p>
                        </div>
                        <p className="font-semibold">
                          ${(item.price * item.quantity).toFixed(2)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                {/* Shipping Address */}
                <div>
                  <h4 className="font-semibold mb-2">Shipping Address</h4>
                  <div className="text-muted-foreground text-sm">
                    <p>{order.shippingAddress?.firstName} {order.shippingAddress?.lastName}</p>
                    <p>{order.shippingAddress?.address}</p>
                    <p>{order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.zipCode}</p>
                    <p>{order.shippingAddress?.email}</p>
                  </div>
                </div>

                {/* Order Status Timeline */}
                <div>
                  <h4 className="font-semibold mb-3">Order Status</h4>
                  <div className="flex items-center gap-4">
                    <div className={`flex items-center gap-2 ${order.status === 'pending' ? 'text-primary' : 'text-muted-foreground'}`}>
                      <Clock className="w-4 h-4" />
                      <span className="text-sm">Pending</span>
                    </div>
                    <div className="flex-1 h-px bg-border"></div>
                    <div className={`flex items-center gap-2 ${order.status === 'shipped' || order.status === 'delivered' ? 'text-primary' : 'text-muted-foreground'}`}>
                      <Truck className="w-4 h-4" />
                      <span className="text-sm">Shipped</span>
                    </div>
                    <div className="flex-1 h-px bg-border"></div>
                    <div className={`flex items-center gap-2 ${order.status === 'delivered' ? 'text-primary' : 'text-muted-foreground'}`}>
                      <CheckCircle className="w-4 h-4" />
                      <span className="text-sm">Delivered</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}