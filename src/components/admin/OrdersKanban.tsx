import { useRef } from 'react';
import { Loader2, Phone, MapPin, Clock, ChevronRight, Printer, UtensilsCrossed, Truck } from 'lucide-react';
// 👇 Adicionado o useDeleteOrder aqui
import { useOrders, useUpdateOrderStatus, useDeleteOrder } from '@/hooks/useOrders';
import { useRealtimeOrders } from '@/hooks/useRealtimeOrders';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatCurrency, formatDate, formatPhone } from '@/lib/utils';
import { OrderWithItems, OrderStatus } from '@/types';
import { cn } from '@/lib/utils';
import { OrderReceipt } from './OrderReceipt';
import { useReactToPrint } from 'react-to-print';

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; nextStatus?: OrderStatus; nextLabel?: string }> = {
  pending: { 
    label: 'Pendente', 
    color: 'bg-warning text-warning-foreground',
    nextStatus: 'preparing',
    nextLabel: 'Preparar'
  },
  preparing: { 
    label: 'Preparando', 
    color: 'bg-primary text-primary-foreground',
    nextStatus: 'ready',
    nextLabel: 'Pronto'
  },
  ready: { 
    label: 'Pronto', 
    color: 'bg-success text-success-foreground',
    nextStatus: 'delivered',
    nextLabel: 'Entregue'
  },
  delivered: { 
    label: 'Entregue', 
    color: 'bg-muted text-muted-foreground',
    nextStatus: 'completed',
    nextLabel: 'Concluir' // Botão que dispara a exclusão
  },
  completed: { 
    label: 'Concluído', 
    color: 'bg-muted text-muted-foreground'
  },
  cancelled: { 
    label: 'Cancelado', 
    color: 'bg-destructive text-destructive-foreground'
  },
};

interface OrderCardProps {
  order: OrderWithItems;
  onUpdateStatus: (id: string, status: OrderStatus) => void;
  isUpdating: boolean;
}

function OrderCard({ order, onUpdateStatus, isUpdating }: OrderCardProps) {
  const config = STATUS_CONFIG[order.status];
  const isDelivery = order.order_type === 'delivery';
  const receiptRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: receiptRef,
    documentTitle: `Pedido-${order.id.slice(0, 8)}`,
  });

  return (
    <>
      <Card className={cn(
        "animate-fade-in border-l-4",
        isDelivery ? "border-l-blue-500" : "border-l-orange-500"
      )}>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isDelivery ? (
                <Truck className="w-4 h-4 text-blue-500" />
              ) : (
                <UtensilsCrossed className="w-4 h-4 text-orange-500" />
              )}
              <CardTitle className="text-sm font-medium">
                #{String(order.id).slice(0, 8).toUpperCase()}
              </CardTitle>
            </div>
            <Badge className={config.color}>{config.label}</Badge>
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="w-3 h-3" />
            {formatDate(order.created_at)}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Order Type Badge */}
          <div className={cn(
            "text-center py-1 rounded text-sm font-semibold",
            isDelivery ? "bg-blue-100 text-blue-800" : "bg-orange-100 text-orange-800"
          )}>
            {isDelivery ? '🚚 DELIVERY' : `🍽️ MESA #${order.table_number}`}
          </div>

          <div>
            <p className="font-medium">{order.customer_name}</p>
            {order.phone && (
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Phone className="w-3 h-3" />
                {formatPhone(order.phone)}
              </div>
            )}
            {isDelivery && order.address && (
              <div className="flex items-start gap-1 text-sm text-muted-foreground">
                <MapPin className="w-3 h-3 mt-0.5 shrink-0" />
                <span className="line-clamp-2">{order.address}</span>
              </div>
            )}
          </div>

          <div className="border-t pt-2 space-y-1">
            {order.order_items.map((item) => (
              <div key={item.id} className="text-sm flex justify-between">
                <span>
                  {item.quantity}x {item.product_name || item.product?.name}
                </span>
                <span className="text-muted-foreground">
                  {formatCurrency(item.unit_price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t pt-2 flex justify-between items-center">
            <span className="font-semibold">Total</span>
            <span className="font-bold text-primary">
              {formatCurrency(order.total_amount ?? (order as any).total_price)}
            </span>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePrint()}
              className="flex-1"
            >
              <Printer className="w-4 h-4 mr-1" />
              Imprimir
            </Button>
            
            {config.nextStatus && (
              <Button
                className="flex-1 gradient-brand text-primary-foreground"
                size="sm"
                onClick={() => onUpdateStatus(order.id, config.nextStatus!)}
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    {config.nextLabel}
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </>
                )}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Hidden receipt for printing */}
      <div className="hidden">
        <OrderReceipt ref={receiptRef} order={order} />
      </div>
    </>
  );
}

export function OrdersKanban() {
  const { data: orders, isLoading, error } = useOrders();
  const updateStatus = useUpdateOrderStatus();
  const deleteOrder = useDeleteOrder(); // 👇 Inicializa o hook de delete
  
  // Enable realtime updates
  useRealtimeOrders();

  const handleUpdateStatus = (id: string, status: OrderStatus) => {
    // 👇 LÓGICA NOVA: Se o status for "completed", deletamos o pedido
    if (status === 'completed') {
      const confirmDelete = window.confirm("Deseja finalizar e remover este pedido da tela?");
      if (confirmDelete) {
        deleteOrder.mutate(id);
      }
      return;
    }

    // Caso contrário, atualiza normalmente
    updateStatus.mutate({ id, status });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-20 text-destructive">
        Erro ao carregar pedidos. Tente novamente.
      </div>
    );
  }

  const columns: { status: OrderStatus; label: string }[] = [
    { status: 'pending', label: 'Pendentes' },
    { status: 'preparing', label: 'Preparando' },
    { status: 'ready', label: 'Prontos' },
    { status: 'delivered', label: 'Entregues' },
  ];

  const ordersByStatus = columns.reduce((acc, col) => {
    acc[col.status] = orders?.filter((o) => o.status === col.status) || [];
    return acc;
  }, {} as Record<OrderStatus, OrderWithItems[]>);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {columns.map((col) => (
        <div key={col.status} className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold">{col.label}</h3>
            <Badge variant="secondary">{ordersByStatus[col.status].length}</Badge>
          </div>
          <ScrollArea className="h-[calc(100vh-300px)]">
            <div className="space-y-4 pr-4">
              {ordersByStatus[col.status].length === 0 ? (
                <Card className="border-dashed">
                  <CardContent className="py-8 text-center text-muted-foreground text-sm">
                    Nenhum pedido
                  </CardContent>
                </Card>
              ) : (
                ordersByStatus[col.status].map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    onUpdateStatus={handleUpdateStatus}
                    // 👇 O loading agora considera as duas ações
                    isUpdating={updateStatus.isPending || deleteOrder.isPending}
                  />
                ))
              )}
            </div>
          </ScrollArea>
        </div>
      ))}
    </div>
  );
}