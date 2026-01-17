import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Order, OrderWithItems, CartItem, OrderType, PaymentMethod, OrderStatus } from '@/types';
import { Json } from '@/integrations/supabase/types';
import { toast } from "sonner";

export function useOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items(
            *,
            product:products(*)
          )
        `)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      return (data || []).map((order: any) => ({
        ...order,
        total_amount: order.total_amount ?? order.total_price,
        order_type: order.order_type || 'delivery',
        order_items: (order.order_items || []).map((item: any) => ({
          ...item,
          customizations: item.customizations as { removed: string[]; added: { id: string; name: string; price: number }[] },
        })),
      })) as OrderWithItems[];
    },
  });
}

export interface CreateOrderParams {
  customerInfo: {
    customer_name: string;
    phone?: string;
    address?: string;
    order_type: OrderType;
    table_number?: number | null;
    payment_method: PaymentMethod;
    notes?: string;
  };
  items: CartItem[];
  totalPrice: number;
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ customerInfo, items, totalPrice }: CreateOrderParams) => {
      const orderData: any = {
        customer_name: customerInfo.customer_name,
        phone: customerInfo.phone || null,
        address: customerInfo.address || null,
        order_type: customerInfo.order_type,
        table_number: customerInfo.table_number || null,
        payment_method: customerInfo.payment_method,
        notes: customerInfo.notes || null,
        status: 'pending',
        total_amount: totalPrice,
      };

      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert(orderData)
        .select()
        .single();
      
      if (orderError) throw orderError;

      const orderItems = items.map((item) => ({
        order_id: order.id,
        product_id: item.product.id,
        product_name: item.product.name,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        customizations: item.customizations as unknown as Json,
        removed_ingredients: item.customizations.removed.map(name => ({ name })) as unknown as Json,
        added_ingredients: item.customizations.added as unknown as Json,
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);
      
      if (itemsError) throw itemsError;

      return order as Order;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: OrderStatus }) => {
      // Map 'completed' to 'delivered' for DB compatibility
      const dbStatus = status === 'completed' ? 'delivered' : status;
      
      const { data, error } = await supabase
        .from('orders')
        .update({ status: dbStatus })
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data as Order;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}


export function useDeleteOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orderId: string | number) => {
      // Adicionamos .select() ao final para confirmar a exclusão
      const { data, error } = await supabase
        .from('orders')
        .delete()
        .eq('id', String(orderId))
        .select(); 

      // 1. Erro técnico do banco
      if (error) throw error;

      // 2. Erro de lógica: Comando rodou, mas nada foi apagado (Geralmente RLS)
      if (!data || data.length === 0) {
        throw new Error("Falha ao apagar: Pedido não encontrado ou sem permissão.");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success("Pedido removido do banco de dados!");
    },
    onError: (error) => {
      console.error(error);
      // Mostra a mensagem real do erro na tela
      toast.error(error.message || "Erro ao finalizar pedido.");
    }
  });
}