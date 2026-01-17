-- =====================================================
-- LANCHONETE HM - COMPLETE DATABASE SETUP
-- =====================================================

-- 1. ENUM para status de pedidos
CREATE TYPE public.order_status AS ENUM ('pending', 'preparing', 'ready', 'delivered', 'cancelled');

-- 2. ENUM para métodos de pagamento
CREATE TYPE public.payment_method AS ENUM ('cash', 'credit', 'debit', 'pix');

-- =====================================================
-- TABELAS
-- =====================================================

-- Tabela de Produtos
CREATE TABLE public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
    category TEXT NOT NULL,
    image_url TEXT,
    is_available BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabela de Ingredientes
CREATE TABLE public.ingredients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    is_additional BOOLEAN DEFAULT false,
    price NUMERIC(10,2) DEFAULT 0 CHECK (price >= 0),
    is_available BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabela de Ingredientes do Produto (composição padrão)
CREATE TABLE public.product_ingredients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    ingredient_id UUID NOT NULL REFERENCES public.ingredients(id) ON DELETE CASCADE,
    UNIQUE(product_id, ingredient_id)
);

-- Tabela de Pedidos
CREATE TABLE public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    address TEXT NOT NULL,
    payment_method public.payment_method NOT NULL,
    status public.order_status DEFAULT 'pending',
    total_price NUMERIC(10,2) NOT NULL CHECK (total_price >= 0),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabela de Itens do Pedido
CREATE TABLE public.order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10,2) NOT NULL,
    customizations JSONB DEFAULT '{"removed": [], "added": []}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- =====================================================
-- TRIGGERS para updated_at
-- =====================================================

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_products_updated_at
    BEFORE UPDATE ON public.products
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
    BEFORE UPDATE ON public.orders
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

-- Habilitar RLS em todas as tabelas
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- PRODUCTS: SELECT público, CRUD para autenticados
CREATE POLICY "Products are viewable by everyone"
    ON public.products FOR SELECT
    USING (true);

CREATE POLICY "Authenticated users can insert products"
    ON public.products FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "Authenticated users can update products"
    ON public.products FOR UPDATE
    TO authenticated
    USING (true);

CREATE POLICY "Authenticated users can delete products"
    ON public.products FOR DELETE
    TO authenticated
    USING (true);

-- INGREDIENTS: SELECT público, CRUD para autenticados
CREATE POLICY "Ingredients are viewable by everyone"
    ON public.ingredients FOR SELECT
    USING (true);

CREATE POLICY "Authenticated users can insert ingredients"
    ON public.ingredients FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "Authenticated users can update ingredients"
    ON public.ingredients FOR UPDATE
    TO authenticated
    USING (true);

CREATE POLICY "Authenticated users can delete ingredients"
    ON public.ingredients FOR DELETE
    TO authenticated
    USING (true);

-- PRODUCT_INGREDIENTS: SELECT público, CRUD para autenticados
CREATE POLICY "Product ingredients are viewable by everyone"
    ON public.product_ingredients FOR SELECT
    USING (true);

CREATE POLICY "Authenticated users can manage product ingredients"
    ON public.product_ingredients FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- ORDERS: INSERT público, SELECT/UPDATE para autenticados
CREATE POLICY "Anyone can create orders"
    ON public.orders FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Authenticated users can view all orders"
    ON public.orders FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Authenticated users can update orders"
    ON public.orders FOR UPDATE
    TO authenticated
    USING (true);

-- ORDER_ITEMS: INSERT público, SELECT para autenticados
CREATE POLICY "Anyone can add order items"
    ON public.order_items FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Authenticated users can view order items"
    ON public.order_items FOR SELECT
    TO authenticated
    USING (true);

-- =====================================================
-- STORAGE BUCKET
-- =====================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('products', 'products', true, 5242880);

-- Storage policies
CREATE POLICY "Product images are publicly accessible"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'products');

CREATE POLICY "Authenticated users can upload product images"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'products');

CREATE POLICY "Authenticated users can update product images"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (bucket_id = 'products');

CREATE POLICY "Authenticated users can delete product images"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (bucket_id = 'products');

-- =====================================================
-- ÍNDICES para performance
-- =====================================================

CREATE INDEX idx_products_category ON public.products(category);
CREATE INDEX idx_products_is_available ON public.products(is_available);
CREATE INDEX idx_orders_status ON public.orders(status);
CREATE INDEX idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX idx_order_items_order_id ON public.order_items(order_id);