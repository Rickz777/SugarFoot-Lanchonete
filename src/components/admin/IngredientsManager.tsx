import { useState } from 'react';
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useIngredients, useCreateIngredient, useUpdateIngredient, useDeleteIngredient } from '@/hooks/useProducts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/utils';
import { Ingredient } from '@/types';

const ingredientSchema = z.object({
  name: z.string().min(2, 'Nome é obrigatório'),
  is_additional: z.boolean().default(false),
  price: z.coerce.number().min(0, 'Preço inválido'),
  is_available: z.boolean().default(true),
});

type IngredientForm = z.infer<typeof ingredientSchema>;

export function IngredientsManager() {
  const { data: ingredients, isLoading } = useIngredients();
  const createIngredient = useCreateIngredient();
  const updateIngredient = useUpdateIngredient();
  const deleteIngredient = useDeleteIngredient();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);

  const form = useForm<IngredientForm>({
    resolver: zodResolver(ingredientSchema),
    defaultValues: {
      name: '',
      is_additional: false,
      price: 0,
      is_available: true,
    },
  });

  const openEditDialog = (ingredient: Ingredient) => {
    setEditingIngredient(ingredient);
    form.reset({
      name: ingredient.name,
      is_additional: ingredient.is_additional,
      price: ingredient.price,
      is_available: ingredient.is_available,
    });
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingIngredient(null);
    form.reset({
      name: '',
      is_additional: false,
      price: 0,
      is_available: true,
    });
    setIsDialogOpen(true);
  };

  const onSubmit = async (data: IngredientForm) => {
    try {
      if (editingIngredient) {
        await updateIngredient.mutateAsync({
          id: editingIngredient.id,
          ...data,
        });
        toast.success('Ingrediente atualizado!');
      } else {
        await createIngredient.mutateAsync({
          name: data.name,
          is_additional: data.is_additional,
          price: data.price,
          is_available: data.is_available,
        });
        toast.success('Ingrediente criado!');
      }
      setIsDialogOpen(false);
    } catch (error) {
      toast.error('Erro ao salvar ingrediente');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteIngredient.mutateAsync(id);
      toast.success('Ingrediente excluído!');
    } catch (error) {
      toast.error('Erro ao excluir ingrediente');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="font-display">Ingredientes</CardTitle>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreateDialog} className="gradient-brand text-primary-foreground">
              <Plus className="w-4 h-4 mr-2" />
              Novo Ingrediente
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-display">
                {editingIngredient ? 'Editar Ingrediente' : 'Novo Ingrediente'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <Label htmlFor="name">Nome *</Label>
                <Input id="name" {...form.register('name')} className="mt-1" />
                {form.formState.errors.name && (
                  <p className="text-sm text-destructive mt-1">{form.formState.errors.name.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="price">Preço (se adicional)</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  {...form.register('price')}
                  className="mt-1"
                />
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  id="is_additional"
                  checked={form.watch('is_additional')}
                  onCheckedChange={(checked) => form.setValue('is_additional', checked)}
                />
                <Label htmlFor="is_additional">É adicional (pode ser adicionado aos pedidos)</Label>
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  id="is_available"
                  checked={form.watch('is_available')}
                  onCheckedChange={(checked) => form.setValue('is_available', checked)}
                />
                <Label htmlFor="is_available">Disponível</Label>
              </div>

              <Button
                type="submit"
                className="w-full gradient-brand text-primary-foreground"
                disabled={createIngredient.isPending || updateIngredient.isPending}
              >
                {(createIngredient.isPending || updateIngredient.isPending) ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : editingIngredient ? (
                  'Salvar Alterações'
                ) : (
                  'Criar Ingrediente'
                )}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Preço</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ingredients?.map((ingredient) => (
              <TableRow key={ingredient.id}>
                <TableCell className="font-medium">{ingredient.name}</TableCell>
                <TableCell>
                  <Badge variant={ingredient.is_additional ? 'default' : 'secondary'}>
                    {ingredient.is_additional ? 'Adicional' : 'Padrão'}
                  </Badge>
                </TableCell>
                <TableCell>
                  {ingredient.is_additional ? formatCurrency(ingredient.price) : '-'}
                </TableCell>
                <TableCell>
                  <Badge variant={ingredient.is_available ? 'default' : 'secondary'}>
                    {ingredient.is_available ? 'Disponível' : 'Indisponível'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="icon" onClick={() => openEditDialog(ingredient)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Excluir ingrediente?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta ação não pode ser desfeita. O ingrediente será permanentemente excluído.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(ingredient.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Excluir
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {ingredients?.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            Nenhum ingrediente cadastrado. Clique em "Novo Ingrediente" para começar.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
