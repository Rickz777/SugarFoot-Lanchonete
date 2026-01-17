import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

// Audio notification sound
const playNotificationSound = () => {
  const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleB4dP5bT8p5iHQk6jc/6m2giETSL0P2YbyQQMoTL/5F6KRIygMn+j38vFzF+xv6OhzQaMXnB/YqLOx8xdL36hY5AIGV0uf2CjEYmXXK1/H+KTi1WcbH8fYdVNFBur/x6hF06S22t/HeAYEBIa6z8dH1lRUVpq/xyfWpJQmir/HB6b01AbKr8bndyUj1vqvxsdHVWO3Gq/Gpydk45c6r8aHB4WDd1qvxmbnpaRXaq/GVseV1Cdqr8ZGt5X0B4qvxja3lgQHmq/GJqemA/eqr8YWl6YT56qvxganphPnuq/F9pe2I9e6r8Xmp8Yz18qvxeaX1kPH2q/F1ofWU8fqr8XGh9Zjx+qvxbaH1nO36q/Fpnfmc7f6r8Wmd/aDqAqvxZZ39oOoCq/FhnAGk6gKr8V2cAaTmBqvxXZwBpOYGq/FZmAGo5gar8VmYAajmBqvxWZgBqOYGq/FZmAWo5gar8VmYBajmBqvxWZgFqOYGq/FZmAWo5gar8VmYBajmBqvxWZgFqOYGq');
  audio.volume = 0.5;
  audio.play().catch(() => {
    // Ignore audio play errors (user interaction required)
  });
};

export function useRealtimeOrders() {
  const queryClient = useQueryClient();
  const hasInitialized = useRef(false);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    const channel = supabase
      .channel('orders-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orders',
        },
        (payload) => {
          // Play notification sound
          playNotificationSound();
          
          // Show toast notification
          const orderType = payload.new.order_type === 'dine_in' 
            ? `Mesa #${payload.new.table_number}` 
            : 'Delivery';
          
          toast.success(`🔔 Novo pedido! ${orderType}`, {
            description: `Cliente: ${payload.new.customer_name}`,
            duration: 10000,
          });
          
          // Invalidate orders query to refresh the list
          queryClient.invalidateQueries({ queryKey: ['orders'] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['orders'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);
}
