import { useState } from 'react';
import { LogOut, Package, UtensilsCrossed, ClipboardList } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ProductsManager } from './ProductsManager';
import { IngredientsManager } from './IngredientsManager';
import { OrdersKanban } from './OrdersKanban';

export function AdminDashboard() {
  const { signOut, user } = useAuth();

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold">Painel Admin</h1>
          <p className="text-muted-foreground">Bem-vindo, {user?.email}</p>
        </div>
        <Button variant="outline" onClick={signOut}>
          <LogOut className="w-4 h-4 mr-2" />
          Sair
        </Button>
      </div>

      <Tabs defaultValue="orders" className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="orders" className="gap-2">
            <ClipboardList className="w-4 h-4" />
            <span className="hidden sm:inline">Pedidos</span>
          </TabsTrigger>
          <TabsTrigger value="products" className="gap-2">
            <Package className="w-4 h-4" />
            <span className="hidden sm:inline">Produtos</span>
          </TabsTrigger>
          <TabsTrigger value="ingredients" className="gap-2">
            <UtensilsCrossed className="w-4 h-4" />
            <span className="hidden sm:inline">Ingredientes</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="orders">
          <OrdersKanban />
        </TabsContent>

        <TabsContent value="products">
          <ProductsManager />
        </TabsContent>

        <TabsContent value="ingredients">
          <IngredientsManager />
        </TabsContent>
      </Tabs>
    </div>
  );
}
