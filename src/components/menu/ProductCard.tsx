import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Product, getProductImage } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ProductCustomizeDialog } from './ProductCustomizeDialog';
import { formatCurrency } from '@/lib/utils';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);

  return (
    <>
      <Card className="group overflow-hidden border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg">
        <div className="relative aspect-[4/3] overflow-hidden">
          <img
            src={getProductImage(product)}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
            <Button
              size="icon"
              className="rounded-full gradient-brand shadow-glow h-12 w-12"
              onClick={() => setIsCustomizeOpen(true)}
            >
              <Plus className="h-6 w-6" />
            </Button>
          </div>
        </div>
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-display font-semibold text-lg truncate">{product.name}</h3>
              {product.description && (
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                  {product.description}
                </p>
              )}
            </div>
            <div className="text-right shrink-0">
              <span className="font-display font-bold text-lg text-primary">
                {formatCurrency(product.price)}
              </span>
            </div>
          </div>
          <Button
            className="w-full mt-4 gradient-brand text-primary-foreground hover:opacity-90 transition-opacity"
            onClick={() => setIsCustomizeOpen(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            Adicionar
          </Button>
        </CardContent>
      </Card>

      <ProductCustomizeDialog
        product={product}
        isOpen={isCustomizeOpen}
        onClose={() => setIsCustomizeOpen(false)}
      />
    </>
  );
}
