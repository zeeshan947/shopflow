import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

const supabase = createClient(
  Deno.env.get('SUPABASE_URL'),
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
);

// Helper function to verify admin access
const verifyAdminAccess = async (authHeader: string | undefined) => {
  const accessToken = authHeader?.split(' ')[1];
  if (!accessToken) {
    return { error: "No authorization token provided", status: 401 };
  }

  const { data: { user }, error } = await supabase.auth.getUser(accessToken);
  
  if (!user?.id) {
    return { error: "Unauthorized", status: 401 };
  }

  if (user.email !== "admin@example.com") {
    return { error: "Admin access required", status: 403 };
  }

  return { user, error: null };
};

// Health check endpoint
app.get("/make-server-cd9f4eaf/health", (c) => {
  return c.json({ status: "ok" });
});

// Initialize sample data
app.post("/make-server-cd9f4eaf/init", async (c) => {
  try {
    // Sample products
    const sampleProducts = [
      {
        id: "1",
        name: "Wireless Headphones",
        description: "Premium wireless headphones with noise cancellation",
        price: 299.99,
        category: "Electronics",
        image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&h=500&fit=crop",
        stock: 50,
        featured: true
      },
      {
        id: "2",
        name: "Smart Watch",
        description: "Advanced smartwatch with health tracking",
        price: 399.99,
        category: "Electronics",
        image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&h=500&fit=crop",
        stock: 30,
        featured: true
      },
      {
        id: "3",
        name: "Leather Backpack",
        description: "Handcrafted leather backpack for professionals",
        price: 199.99,
        category: "Fashion",
        image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&h=500&fit=crop",
        stock: 25,
        featured: false
      },
      {
        id: "4",
        name: "Coffee Maker",
        description: "Professional espresso coffee maker",
        price: 799.99,
        category: "Home",
        image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=500&h=500&fit=crop",
        stock: 15,
        featured: true
      },
      {
        id: "5",
        name: "Running Shoes",
        description: "Comfortable running shoes for athletes",
        price: 129.99,
        category: "Sports",
        image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&h=500&fit=crop",
        stock: 40,
        featured: false
      },
      {
        id: "6",
        name: "Desk Lamp",
        description: "Modern LED desk lamp with adjustable brightness",
        price: 89.99,
        category: "Home",
        image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500&h=500&fit=crop",
        stock: 35,
        featured: false
      }
    ];

    await kv.set("products", sampleProducts);
    await kv.set("categories", ["Electronics", "Fashion", "Home", "Sports"]);
    
    return c.json({ message: "Sample data initialized successfully" });
  } catch (error) {
    console.log("Error initializing data:", error);
    return c.json({ error: "Failed to initialize data" }, 500);
  }
});

// User signup
app.post("/make-server-cd9f4eaf/signup", async (c) => {
  try {
    const { email, password, name } = await c.req.json();
    
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });

    if (error) {
      return c.json({ error: error.message }, 400);
    }

    return c.json({ user: data.user });
  } catch (error) {
    console.log("Signup error:", error);
    return c.json({ error: "Signup failed" }, 500);
  }
});

// Get all products
app.get("/make-server-cd9f4eaf/products", async (c) => {
  try {
    const products = await kv.get("products") || [];
    return c.json(products);
  } catch (error) {
    console.log("Error fetching products:", error);
    return c.json({ error: "Failed to fetch products" }, 500);
  }
});

// Get single product
app.get("/make-server-cd9f4eaf/products/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const products = await kv.get("products") || [];
    const product = products.find(p => p.id === id);
    
    if (!product) {
      return c.json({ error: "Product not found" }, 404);
    }
    
    return c.json(product);
  } catch (error) {
    console.log("Error fetching product:", error);
    return c.json({ error: "Failed to fetch product" }, 500);
  }
});

// Get categories
app.get("/make-server-cd9f4eaf/categories", async (c) => {
  try {
    const categories = await kv.get("categories") || [];
    return c.json(categories);
  } catch (error) {
    console.log("Error fetching categories:", error);
    return c.json({ error: "Failed to fetch categories" }, 500);
  }
});

// Create order
app.post("/make-server-cd9f4eaf/orders", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const orderData = await c.req.json();
    const orderId = crypto.randomUUID();
    
    const order = {
      id: orderId,
      userId: user.id,
      items: orderData.items,
      total: orderData.total,
      status: "pending",
      createdAt: new Date().toISOString(),
      shippingAddress: orderData.shippingAddress
    };

    const orders = await kv.get("orders") || [];
    orders.push(order);
    await kv.set("orders", orders);
    
    return c.json({ orderId, message: "Order created successfully" });
  } catch (error) {
    console.log("Error creating order:", error);
    return c.json({ error: "Failed to create order" }, 500);
  }
});

// Get user orders
app.get("/make-server-cd9f4eaf/orders", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const orders = await kv.get("orders") || [];
    const userOrders = orders.filter(order => order.userId === user.id);
    
    return c.json(userOrders);
  } catch (error) {
    console.log("Error fetching orders:", error);
    return c.json({ error: "Failed to fetch orders" }, 500);
  }
});

// Admin: Get all orders
app.get("/make-server-cd9f4eaf/admin/orders", async (c) => {
  try {
    const adminCheck = await verifyAdminAccess(c.req.header('Authorization'));
    if (adminCheck.error) {
      return c.json({ error: adminCheck.error }, adminCheck.status);
    }

    const orders = await kv.get("orders") || [];
    return c.json(orders);
  } catch (error) {
    console.log("Error fetching admin orders:", error);
    return c.json({ error: "Failed to fetch orders" }, 500);
  }
});

// Admin: Update order status
app.put("/make-server-cd9f4eaf/admin/orders/:id", async (c) => {
  try {
    const adminCheck = await verifyAdminAccess(c.req.header('Authorization'));
    if (adminCheck.error) {
      return c.json({ error: adminCheck.error }, adminCheck.status);
    }

    const orderId = c.req.param("id");
    const { status } = await c.req.json();
    
    if (!status) {
      return c.json({ error: "Status is required" }, 400);
    }

    const orders = await kv.get("orders") || [];
    const orderIndex = orders.findIndex(order => order.id === orderId);
    
    if (orderIndex === -1) {
      return c.json({ error: "Order not found" }, 404);
    }
    
    orders[orderIndex].status = status;
    orders[orderIndex].updatedAt = new Date().toISOString();
    await kv.set("orders", orders);
    
    return c.json({ message: "Order updated successfully" });
  } catch (error) {
    console.log("Error updating order:", error);
    return c.json({ error: "Failed to update order" }, 500);
  }
});

// Admin: Add product
app.post("/make-server-cd9f4eaf/admin/products", async (c) => {
  try {
    const adminCheck = await verifyAdminAccess(c.req.header('Authorization'));
    if (adminCheck.error) {
      return c.json({ error: adminCheck.error }, adminCheck.status);
    }

    const productData = await c.req.json();
    
    // Validate required fields
    const required = ['name', 'description', 'price', 'category', 'image', 'stock'];
    for (const field of required) {
      if (!productData[field] && productData[field] !== 0) {
        return c.json({ error: `${field} is required` }, 400);
      }
    }

    // Validate data types
    if (typeof productData.price !== 'number' || productData.price < 0) {
      return c.json({ error: "Price must be a positive number" }, 400);
    }
    
    if (typeof productData.stock !== 'number' || productData.stock < 0) {
      return c.json({ error: "Stock must be a non-negative number" }, 400);
    }

    const products = await kv.get("products") || [];
    
    const newProduct = {
      ...productData,
      id: crypto.randomUUID(),
      featured: !!productData.featured,
      createdAt: new Date().toISOString(),
    };
    
    products.push(newProduct);
    await kv.set("products", products);
    
    return c.json({ message: "Product added successfully", product: newProduct });
  } catch (error) {
    console.log("Error adding product:", error);
    return c.json({ error: "Failed to add product" }, 500);
  }
});

// Admin: Update product
app.put("/make-server-cd9f4eaf/admin/products/:id", async (c) => {
  try {
    const adminCheck = await verifyAdminAccess(c.req.header('Authorization'));
    if (adminCheck.error) {
      return c.json({ error: adminCheck.error }, adminCheck.status);
    }

    const productId = c.req.param("id");
    const updateData = await c.req.json();
    
    // Validate required fields
    const required = ['name', 'description', 'price', 'category', 'image', 'stock'];
    for (const field of required) {
      if (!updateData[field] && updateData[field] !== 0) {
        return c.json({ error: `${field} is required` }, 400);
      }
    }

    // Validate data types
    if (typeof updateData.price !== 'number' || updateData.price < 0) {
      return c.json({ error: "Price must be a positive number" }, 400);
    }
    
    if (typeof updateData.stock !== 'number' || updateData.stock < 0) {
      return c.json({ error: "Stock must be a non-negative number" }, 400);
    }

    const products = await kv.get("products") || [];
    const productIndex = products.findIndex(product => product.id === productId);
    
    if (productIndex === -1) {
      return c.json({ error: "Product not found" }, 404);
    }
    
    // Update product while preserving ID and creation date
    products[productIndex] = {
      ...updateData,
      id: productId,
      createdAt: products[productIndex].createdAt,
      updatedAt: new Date().toISOString(),
      featured: !!updateData.featured,
    };
    
    await kv.set("products", products);
    
    return c.json({ message: "Product updated successfully", product: products[productIndex] });
  } catch (error) {
    console.log("Error updating product:", error);
    return c.json({ error: "Failed to update product" }, 500);
  }
});

// Admin: Delete product
app.delete("/make-server-cd9f4eaf/admin/products/:id", async (c) => {
  try {
    const adminCheck = await verifyAdminAccess(c.req.header('Authorization'));
    if (adminCheck.error) {
      return c.json({ error: adminCheck.error }, adminCheck.status);
    }

    const productId = c.req.param("id");
    const products = await kv.get("products") || [];
    const productIndex = products.findIndex(product => product.id === productId);
    
    if (productIndex === -1) {
      return c.json({ error: "Product not found" }, 404);
    }
    
    const deletedProduct = products[productIndex];
    products.splice(productIndex, 1);
    await kv.set("products", products);
    
    return c.json({ 
      message: "Product deleted successfully", 
      deletedProduct: deletedProduct 
    });
  } catch (error) {
    console.log("Error deleting product:", error);
    return c.json({ error: "Failed to delete product" }, 500);
  }
});

Deno.serve(app.fetch);