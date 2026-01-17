-- Create categories table
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on categories
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- Categories viewable by everyone
CREATE POLICY "Categories are viewable by everyone" 
ON public.categories FOR SELECT USING (true);

-- Authenticated users can manage categories
CREATE POLICY "Authenticated users can manage categories" 
ON public.categories FOR ALL 
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- Add category_id to products (nullable to not break existing data)
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS category_id uuid REFERENCES public.categories(id);

-- Update orders table for hybrid delivery/dine-in
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS order_type text DEFAULT 'delivery';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS table_number integer;

-- Add constraint for order_type values
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_order_type_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_order_type_check 
  CHECK (order_type IN ('delivery', 'dine_in'));

-- Update payment_method constraint to include 'money'
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_payment_method_check;

-- Update status constraint to include 'completed'
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;

-- Rename total_price to total_amount if exists (or add if not)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'total_price') THEN
    ALTER TABLE public.orders RENAME COLUMN total_price TO total_amount;
  END IF;
EXCEPTION WHEN others THEN
  NULL;
END $$;

-- Update order_items to use product_name instead of product_id reference
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS product_name text;

-- Populate product_name from existing product_id if possible
UPDATE public.order_items oi
SET product_name = p.name
FROM public.products p
WHERE oi.product_id = p.id AND oi.product_name IS NULL;

-- Add columns for removed/added ingredients
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS removed_ingredients jsonb DEFAULT '[]'::jsonb;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS added_ingredients jsonb DEFAULT '[]'::jsonb;

-- Enable realtime for orders
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;

-- Insert default categories
INSERT INTO public.categories (name, slug) VALUES
  ('Hambúrgueres', 'hamburger'),
  ('Porções', 'porcao'),
  ('Bebidas', 'bebida'),
  ('Sobremesas', 'sobremesa'),
  ('Hot Dogs', 'hotdog'),
  ('Pizzas', 'pizza')
ON CONFLICT (slug) DO NOTHING;

-- Update existing products to link to categories based on their category text
UPDATE public.products p
SET category_id = c.id
FROM public.categories c
WHERE LOWER(p.category) = c.slug OR 
      (LOWER(p.category) LIKE '%hambur%' AND c.slug = 'hamburger') OR
      (LOWER(p.category) LIKE '%pizza%' AND c.slug = 'pizza') OR
      (LOWER(p.category) LIKE '%bebida%' AND c.slug = 'bebida') OR
      (LOWER(p.category) LIKE '%sobremesa%' AND c.slug = 'sobremesa') OR
      (LOWER(p.category) LIKE '%hotdog%' AND c.slug = 'hotdog') OR
      (LOWER(p.category) LIKE '%porcao%' AND c.slug = 'porcao');