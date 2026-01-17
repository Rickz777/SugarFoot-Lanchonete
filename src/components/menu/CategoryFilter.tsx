import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface CategoryFilterProps {
  categories: string[];
  selectedCategory: string | null;
  onSelectCategory: (category: string | null) => void;
}

const CATEGORY_EMOJIS: Record<string, string> = {
  hamburger: '🍔',
  pizza: '🍕',
  hotdog: '🌭',
  bebida: '🥤',
  sobremesa: '🍰',
  lanche: '🥪',
  porcao: '🍟',
};

export function CategoryFilter({ categories, selectedCategory, onSelectCategory }: CategoryFilterProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
      <Button
        variant={selectedCategory === null ? "default" : "outline"}
        className={cn(
          "shrink-0 rounded-full",
          selectedCategory === null && "gradient-brand text-primary-foreground"
        )}
        onClick={() => onSelectCategory(null)}
      >
        Todos
      </Button>
      {categories.map((category) => (
        <Button
          key={category}
          variant={selectedCategory === category ? "default" : "outline"}
          className={cn(
            "shrink-0 rounded-full capitalize",
            selectedCategory === category && "gradient-brand text-primary-foreground"
          )}
          onClick={() => onSelectCategory(category)}
        >
          <span className="mr-1">{CATEGORY_EMOJIS[category.toLowerCase()] || '🍽️'}</span>
          {category}
        </Button>
      ))}
    </div>
  );
}
