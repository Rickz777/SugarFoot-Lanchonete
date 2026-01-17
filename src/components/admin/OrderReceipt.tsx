import { forwardRef } from 'react';
import { OrderWithItems } from '@/types';
import { formatCurrency, formatDate, formatPhone } from '@/lib/utils';

interface OrderReceiptProps {
  order: OrderWithItems;
}

export const OrderReceipt = forwardRef<HTMLDivElement, OrderReceiptProps>(
  ({ order }, ref) => {
    const isDelivery = order.order_type === 'delivery';

    return (
      <div
        ref={ref}
        className="print-receipt bg-white text-black p-4 font-mono text-xs"
        style={{ width: '80mm', maxWidth: '80mm' }}
      >
        {/* Header */}
        <div className="text-center border-b border-dashed border-black pb-2 mb-2">
          <h1 className="text-lg font-bold">LANCHONETE HM</h1>
          <p className="text-[10px]">Rua Principal, 123 - Centro</p>
          <p className="text-[10px]">Tel: (11) 99999-9999</p>
        </div>

        {/* Order Type Banner */}
        <div className={`text-center py-2 mb-2 font-bold text-sm ${
          isDelivery ? 'bg-blue-100' : 'bg-orange-100'
        }`}>
          {isDelivery ? '🚚 DELIVERY' : `🍽️ MESA #${order.table_number}`}
        </div>

        {/* Order Info */}
        <div className="border-b border-dashed border-black pb-2 mb-2">
          <p><strong>Pedido:</strong> #{String(order.id).slice(0, 8).toUpperCase()}</p>
          <p><strong>Data:</strong> {formatDate(order.created_at)}</p>
          <p><strong>Cliente:</strong> {order.customer_name}</p>
          {order.phone && (
            <p><strong>Tel:</strong> {formatPhone(order.phone)}</p>
          )}
          {isDelivery && order.address && (
            <p><strong>Endereço:</strong> {order.address}</p>
          )}
        </div>

        {/* Items */}
        <div className="border-b border-dashed border-black pb-2 mb-2">
          <p className="font-bold mb-1">ITENS DO PEDIDO:</p>
          {order.order_items.map((item, index) => (
            <div key={item.id} className="mb-2">
              <div className="flex justify-between">
                <span>{item.quantity}x {item.product_name || item.product?.name}</span>
                <span>{formatCurrency(item.unit_price * item.quantity)}</span>
              </div>
              {item.customizations && (
                <>
                  {item.customizations.removed?.length > 0 && (
                    <p className="text-[10px] ml-2">
                      SEM: {item.customizations.removed.join(', ')}
                    </p>
                  )}
                  {item.customizations.added?.length > 0 && (
                    <p className="text-[10px] ml-2">
                      EXTRA: {item.customizations.added.map(a => a.name).join(', ')}
                    </p>
                  )}
                </>
              )}
            </div>
          ))}
        </div>

        {/* Total */}
        <div className="border-b border-dashed border-black pb-2 mb-2">
          <div className="flex justify-between font-bold text-sm">
            <span>TOTAL:</span>
            <span>{formatCurrency(order.total_amount ?? (order as any).total_price)}</span>
          </div>
          <p className="text-[10px] mt-1">
            <strong>Pagamento:</strong> {
              order.payment_method === 'pix' ? 'PIX' :
              order.payment_method === 'card' ? 'Cartão' :
              order.payment_method === 'cash' ? 'Dinheiro' :
              order.payment_method
            }
          </p>
        </div>

        {/* Notes */}
        {order.notes && (
          <div className="border-b border-dashed border-black pb-2 mb-2">
            <p className="font-bold">OBS:</p>
            <p className="text-[10px]">{order.notes}</p>
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-[10px] mt-2">
          <p>Obrigado pela preferência!</p>
          <p>Volte sempre!</p>
        </div>
      </div>
    );
  }
);

OrderReceipt.displayName = 'OrderReceipt';
