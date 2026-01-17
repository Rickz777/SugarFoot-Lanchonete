import React, { createContext, useContext, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { OrderType } from '@/types';

interface OrderModeContextType {
  orderType: OrderType;
  setOrderType: (type: OrderType) => void;
  tableNumber: number | null;
  setTableNumber: (table: number | null) => void;
  isTableMode: boolean;
}

const OrderModeContext = createContext<OrderModeContextType | undefined>(undefined);

export function OrderModeProvider({ children }: { children: React.ReactNode }) {
  const [searchParams] = useSearchParams();
  const [orderType, setOrderType] = useState<OrderType>('delivery');
  const [tableNumber, setTableNumber] = useState<number | null>(null);
  
  // Check URL for table parameter on mount
  useEffect(() => {
    const tableParam = searchParams.get('table');
    if (tableParam) {
      const tableNum = parseInt(tableParam, 10);
      if (!isNaN(tableNum) && tableNum > 0) {
        setTableNumber(tableNum);
        setOrderType('dine_in');
      }
    }
  }, [searchParams]);

  const isTableMode = !!tableNumber;

  return (
    <OrderModeContext.Provider
      value={{
        orderType,
        setOrderType,
        tableNumber,
        setTableNumber,
        isTableMode,
      }}
    >
      {children}
    </OrderModeContext.Provider>
  );
}

export function useOrderMode() {
  const context = useContext(OrderModeContext);
  if (!context) {
    throw new Error('useOrderMode must be used within an OrderModeProvider');
  }
  return context;
}
