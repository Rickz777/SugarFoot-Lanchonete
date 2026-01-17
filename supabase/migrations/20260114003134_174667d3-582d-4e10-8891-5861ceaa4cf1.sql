-- Criar novo enum com 3 valores
CREATE TYPE payment_method_new AS ENUM ('cash', 'card', 'pix');

-- Alterar a coluna para usar o novo enum, convertendo credit/debit para card
ALTER TABLE orders 
  ALTER COLUMN payment_method TYPE payment_method_new 
  USING (
    CASE 
      WHEN payment_method::text IN ('credit', 'debit') THEN 'card'::payment_method_new
      ELSE payment_method::text::payment_method_new
    END
  );

-- Remover o enum antigo e renomear o novo
DROP TYPE payment_method;
ALTER TYPE payment_method_new RENAME TO payment_method;