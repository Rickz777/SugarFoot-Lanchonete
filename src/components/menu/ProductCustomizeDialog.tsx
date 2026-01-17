import { useState } from 'react';
import { Minus, Plus, X, Check } from 'lucide-react';
import { Product, getProductImage, Customization, Ingredient } from '@/types';
import { useProductIngredients, useIngredients } from '@/hooks/useProducts';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { formatCurrency, cn } from '@/lib/utils';

interface ProductCustomizeDialogProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
}

export function ProductCustomizeDialog({ product, isOpen, onClose }: ProductCustomizeDialogProps) {
  const [quantity, setQuantity] = useState(1);
  const [removedIngredients, setRemovedIngredients] = useState<string[]>([]);
  const [addedIngredients, setAddedIngredients] = useState<{ id: string; name: string; price: number }[]>([]);

  const { data: productIngredients, isLoading: loadingProductIngredients } = useProductIngredients(product.id);
  const { data: allIngredients, isLoading: loadingIngredients } = useIngredients();

  const { addItem } = useCart();

  const additionalIngredients = allIngredients?.filter(
    (ing) => ing.is_additional && ing.is_available
  ) || [];

  const defaultIngredients = productIngredients?.map((pi) => pi.ingredient).filter(Boolean) || [];

  const toggleRemoveIngredient = (ingredientName: string) => {
    setRemovedIngredients((prev) =>
      prev.includes(ingredientName)
        ? prev.filter((name) => name !== ingredientName)
        : [...prev, ingredientName]
    );
  };

  const toggleAddIngredient = (ingredient: Ingredient) => {
    setAddedIngredients((prev) =>
      prev.some((ing) => ing.id === ingredient.id)
        ? prev.filter((ing) => ing.id !== ingredient.id)
        : [...prev, { id: ingredient.id, name: ingredient.name, price: ingredient.price }]
    );
  };

  const additionalPrice = addedIngredients.reduce((sum, ing) => sum + ing.price, 0);
  const totalPrice = (product.price + additionalPrice) * quantity;

  const handleAddToCart = () => {
    const customizations: Customization = {
      removed: removedIngredients,
      added: addedIngredients,
    };
    addItem(product, customizations, quantity);
    handleClose();
  };

  const handleClose = () => {
    setQuantity(1);
    setRemovedIngredients([]);
    setAddedIngredients([]);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="font-display text-xl">{product.name}</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto -mx-6 px-6">
          {/* Product Image */}
          <div className="relative aspect-video rounded-lg overflow-hidden mb-4">
            <img
              src={getProductImage(product)}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          {product.description && (
            <p className="text-muted-foreground mb-4">{product.description}</p>
          )}

          {/* Default Ingredients */}
          {defaultIngredients.length > 0 && (
            <div className="mb-6">
              <h4 className="font-display font-semibold mb-3">Ingredientes</h4>
              <p className="text-sm text-muted-foreground mb-2">Desmarque para remover:</p>
              <div className="space-y-2">
                {defaultIngredients.map((ingredient) => (
                  <label
                    key={ingredient.id}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors",
                      removedIngredients.includes(ingredient.name)
                        ? "border-destructive/30 bg-destructive/5"
                        : "border-border hover:border-primary/30"
                    )}
                  >
                    <Checkbox
                      checked={!removedIngredients.includes(ingredient.name)}
                      onCheckedChange={() => toggleRemoveIngredient(ingredient.name)}
                    />
                    <span className={cn(
                      removedIngredients.includes(ingredient.name) && "line-through text-muted-foreground"
                    )}>
                      {ingredient.name}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Additional Ingredients */}
          {additionalIngredients.length > 0 && (
            <div className="mb-6">
              <Separator className="mb-4" />
              <h4 className="font-display font-semibold mb-3">Adicionais</h4>
              <div className="space-y-2">
                {additionalIngredients.map((ingredient) => {
                  const isAdded = addedIngredients.some((ing) => ing.id === ingredient.id);
                  return (
                    <label
                      key={ingredient.id}
                      className={cn(
                        "flex items-center justify-between gap-3 p-3 rounded-lg border cursor-pointer transition-colors",
                        isAdded
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/30"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <Checkbox
                          checked={isAdded}
                          onCheckedChange={() => toggleAddIngredient(ingredient)}
                        />
                        <span>{ingredient.name}</span>
                      </div>
                      <span className="text-sm font-medium text-primary">
                        +{formatCurrency(ingredient.price)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 pt-4 border-t border-border">
          {/* Quantity Selector */}
          <div className="flex items-center justify-center gap-4 mb-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
            >
              <Minus className="h-4 w-4" />
            </Button>
            <span className="font-display font-bold text-xl w-8 text-center">{quantity}</span>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setQuantity((q) => q + 1)}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {/* Add to Cart Button */}
          <Button
            className="w-full h-12 gradient-brand text-primary-foreground text-lg font-semibold"
            onClick={handleAddToCart}
          >
            Adicionar • {formatCurrency(totalPrice)}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
