-- ==============================================================================
-- 🚨 SCRIPT FINAL: LANCHONETE HM (BASEADO NO SEU SCHEMA ORIGINAL)
-- RODAR ISTO VAI RESETAR O BANCO PARA APLICAR AS CORREÇÕES DE SEGURANÇA
-- ==============================================================================

-- 1. LIMPEZA TOTAL (RESET)
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;

-- Permissões Padrão do Supabase
GRANT USAGE ON SCHEMA public TO postgres;
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;

-- =============================================
-- 2. ENUMS & TIPOS
-- =============================================
-- Adicionei 'completed' aqui para garantir compatibilidade futura, embora a gente vá deletar
CREATE TYPE public.order_status AS ENUM ('pending', 'preparing', 'ready', 'delivered', 'cancelled', 'completed');
CREATE TYPE public.payment_method AS ENUM ('cash', 'card', 'pix');
CREATE TYPE public.app_role AS ENUM ('admin', 'user'); -- NOVO: Para gerenciar admins

-- =============================================
-- 3. TABELAS DE DADOS (SEU SCHEMA ORIGINAL)
-- =============================================

-- Categories
CREATE TABLE public.categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Ingredients
CREATE TABLE public.ingredients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  is_additional BOOLEAN DEFAULT false,
  price NUMERIC DEFAULT 0,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Products
CREATE TABLE public.products (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC NOT NULL,
  category TEXT NOT NULL,
  category_id UUID REFERENCES public.categories(id),
  image_url TEXT,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Product Ingredients (N:N)
CREATE TABLE public.product_ingredients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  ingredient_id UUID NOT NULL REFERENCES public.ingredients(id) ON DELETE CASCADE
);

-- Orders
CREATE TABLE public.orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_name TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  order_type TEXT DEFAULT 'delivery',
  table_number INTEGER,
  payment_method public.payment_method NOT NULL,
  status public.order_status DEFAULT 'pending',
  total_amount NUMERIC NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Order Items
CREATE TABLE public.order_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id),
  product_name TEXT,
  quantity INTEGER NOT NULL,
  unit_price NUMERIC NOT NULL,
  customizations JSONB DEFAULT '{"added": [], "removed": []}'::jsonb,
  removed_ingredients JSONB DEFAULT '[]'::jsonb,
  added_ingredients JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- =============================================
-- 4. TABELA DE PERMISSÕES (NOVO - ESSENCIAL)
-- =============================================
CREATE TABLE public.user_roles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);

-- =============================================
-- 5. FUNÇÕES AUXILIARES E TRIGGERS
-- =============================================

-- Atualizar Updated At (Original)
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Verificar Role (NOVO: Segurança do Admin)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- Criar Admin Seguro (NOVO: Para a tela de registro)
CREATE OR REPLACE FUNCTION public.handle_new_admin(p_user_id UUID, p_invite_code TEXT) 
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF p_invite_code = 'LANCHONETEHM2026' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (p_user_id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    RAISE EXCEPTION 'Código de convite inválido.';
  END IF;
END;
$$;

-- =============================================
-- 6. POLÍTICAS DE SEGURANÇA (RLS) - CORRIGIDAS
-- =============================================
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 6.1 Categories (Leitura pública, Escrita Admin)
CREATE POLICY "Categories viewable by everyone" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Admins manage categories" ON public.categories FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- 6.2 Ingredients (Leitura pública, Escrita Admin)
CREATE POLICY "Ingredients viewable by everyone" ON public.ingredients FOR SELECT USING (true);
CREATE POLICY "Admins manage ingredients" ON public.ingredients FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- 6.3 Products (Leitura pública, Escrita Admin)
CREATE POLICY "Products viewable by everyone" ON public.products FOR SELECT USING (true);
CREATE POLICY "Admins manage products" ON public.products FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- 6.4 Product Ingredients
CREATE POLICY "Product ingredients viewable by everyone" ON public.product_ingredients FOR SELECT USING (true);
CREATE POLICY "Admins manage product ingredients" ON public.product_ingredients FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- 6.5 Orders (AQUI ESTAVA O PROBLEMA DO DELETE)
-- Qualquer um cria pedido
CREATE POLICY "Anyone create orders" ON public.orders FOR INSERT WITH CHECK (true);
-- Admin vê tudo, Cliente vê o seu (se estivesse logado, mas deixamos público o SELECT por enquanto para tracking simples ou só admin)
CREATE POLICY "Admins view all orders" ON public.orders FOR SELECT USING (public.has_role(auth.uid(), 'admin') OR auth.uid() IS NULL); 
-- Admin Atualiza (Status)
CREATE POLICY "Admins update orders" ON public.orders FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
-- ⚠️ A REGRA DE OURO: Admin Deleta
CREATE POLICY "Admins delete orders" ON public.orders FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

-- 6.6 Order Items
CREATE POLICY "Anyone create order items" ON public.order_items FOR INSERT WITH CHECK (true);
CREATE POLICY "View order items" ON public.order_items FOR SELECT USING (true);
CREATE POLICY "Admins manage order items" ON public.order_items FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- 6.7 User Roles
CREATE POLICY "Read own role" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- =============================================
-- 7. STORAGE E REALTIME
-- =============================================
INSERT INTO storage.buckets (id, name, public) VALUES ('products', 'products', true) ON CONFLICT DO NOTHING;

CREATE POLICY "Public view images" ON storage.objects FOR SELECT USING (bucket_id = 'products');
CREATE POLICY "Admins manage images" ON storage.objects FOR ALL USING (bucket_id = 'products' AND public.has_role(auth.uid(), 'admin'));

ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;

-- FIM DO SCRIPT

--1

-- Pega o último usuário que logou/criou conta e define como ADMIN
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin' 
FROM auth.users 
ORDER BY created_at DESC 
LIMIT 1
ON CONFLICT (user_id, role) DO NOTHING;

-- Verifica se deu certo (tem que aparecer uma linha com seu ID e role 'admin')
SELECT * FROM public.user_roles;

--2

-- Garante que a política de criar produtos existe
DROP POLICY IF EXISTS "Admins manage products" ON public.products;

CREATE POLICY "Admins manage products"
ON public.products
FOR ALL -- ALL inclui SELECT, INSERT (POST), UPDATE, DELETE
USING (public.has_role(auth.uid(), 'admin'));