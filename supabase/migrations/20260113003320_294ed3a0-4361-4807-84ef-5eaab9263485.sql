-- Allow phone and address to be nullable for dine-in orders
ALTER TABLE orders ALTER COLUMN phone DROP NOT NULL;
ALTER TABLE orders ALTER COLUMN address DROP NOT NULL;