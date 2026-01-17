import React, { useState, useEffect, useId } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Loader2, Copy, CheckCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCart } from '@/contexts/CartContext';
import { useOrderMode } from '@/contexts/OrderModeContext';
import { useCreateOrder } from '@/hooks/useOrders';
import { Header } from '@/components/layout/Header';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/utils';
import { getProductImage, OrderType, PaymentMethod, PAYMENT_LABELS, PIX_KEY } from '@/types';

const deliverySchema = z.object({
  customer_name: z.string().min(2, 'Nome é obrigatório'),
  phone: z.string().min(10, 'Telefone inválido'),
  address: z.string().min(10, 'Endereço completo é obrigatório'),
  payment_method: z.enum(['cash', 'card', 'pix']),
  notes: z.string().optional(),
});

const dineInSchema = z.object({
  customer_name: z.string().min(2, 'Nome é obrigatório'),
  table_number: z.coerce.number().min(1, 'Número da mesa é obrigatório'),
  payment_method: z.enum(['cash', 'card', 'pix']),
  notes: z.string().optional(),
});

type DeliveryForm = z.infer<typeof deliverySchema>;
type DineInForm = z.infer<typeof dineInSchema>;

const Checkout = () => {
  const navigate = useNavigate();
  const { items, totalPrice, clearCart } = useCart();
  const { orderType, setOrderType, tableNumber, isTableMode } = useOrderMode();
  const createOrder = useCreateOrder();
  const [isSuccess, setIsSuccess] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [pixCopied, setPixCopied] = useState(false);

  const deliveryForm = useForm<DeliveryForm>({
    resolver: zodResolver(deliverySchema),
    defaultValues: {
      customer_name: '',
      phone: '',
      address: '',
      payment_method: 'pix',
      notes: '',
    },
  });

  const dineInForm = useForm<DineInForm>({
    resolver: zodResolver(dineInSchema),
    defaultValues: {
      customer_name: '',
      table_number: tableNumber || undefined,
      payment_method: 'pix',
      notes: '',
    },
  });

  // Update table number if it comes from URL
  useEffect(() => {
    if (tableNumber) {
      dineInForm.setValue('table_number', tableNumber);
    }
  }, [tableNumber, dineInForm]);

  const handleCopyPix = () => {
    navigator.clipboard.writeText(PIX_KEY);
    setPixCopied(true);
    toast.success('Chave PIX copiada!');
    setTimeout(() => setPixCopied(false), 3000);
  };

  const onSubmitDelivery = async (data: DeliveryForm) => {
    try {
      const result = await createOrder.mutateAsync({
        customerInfo: {
          customer_name: data.customer_name,
          phone: data.phone,
          address: data.address,
          order_type: 'delivery',
          payment_method: data.payment_method,
          notes: data.notes,
        },
        items,
        totalPrice,
      });
      
      setOrderId(result.id);
      setIsSuccess(true);
      clearCart();
    } catch (error) {
      toast.error('Erro ao enviar pedido. Tente novamente.');
    }
  };

  const onSubmitDineIn = async (data: DineInForm) => {
    try {
      const result = await createOrder.mutateAsync({
        customerInfo: {
          customer_name: data.customer_name,
          order_type: 'dine_in',
          table_number: data.table_number,
          payment_method: data.payment_method,
          notes: data.notes,
        },
        items,
        totalPrice,
      });
      
      setOrderId(result.id);
      setIsSuccess(true);
      clearCart();
    } catch (error) {
      toast.error('Erro ao enviar pedido. Tente novamente.');
    }
  };

  if (items.length === 0 && !isSuccess) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <CartDrawer />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="font-display text-2xl font-bold mb-4">Seu carrinho está vazio</h1>
            <p className="text-muted-foreground mb-6">Adicione alguns itens ao carrinho para continuar.</p>
            <Button onClick={() => navigate('/')} className="gradient-brand text-primary-foreground">
              Ver Cardápio
            </Button>
          </div>
        </main>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <CartDrawer />
        <main className="flex-1 flex items-center justify-center p-4">
          <Card className="max-w-md w-full text-center animate-scale-in">
            <CardContent className="pt-12 pb-8">
              <div className="w-20 h-20 rounded-full gradient-brand flex items-center justify-center mx-auto mb-6 shadow-glow">
                <Check className="w-10 h-10 text-primary-foreground" />
              </div>
              <h1 className="font-display text-2xl font-bold mb-2">Pedido Enviado!</h1>
              <p className="text-muted-foreground mb-2">
                Seu pedido foi recebido com sucesso.
              </p>
              {orderId && (
                <p className="text-sm font-mono bg-muted p-2 rounded mb-4">
                  Pedido #{String(orderId).slice(0, 8).toUpperCase()}
                </p>
              )}
              <p className="text-sm text-muted-foreground mb-6">
                Acompanhe o status do seu pedido com a equipe.
              </p>
              <Button onClick={() => navigate('/')} className="gradient-brand text-primary-foreground">
                Voltar ao Cardápio
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <CartDrawer />

      <main className="flex-1 py-8">
        <div className="container mx-auto px-4 max-w-4xl">
          <Button
            variant="ghost"
            className="mb-6"
            onClick={() => navigate('/')}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar ao Cardápio
          </Button>

          <h1 className="font-display text-3xl font-bold mb-8">Finalizar Pedido</h1>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Order Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="font-display">Resumo do Pedido</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-3">
                    <img
                      src={getProductImage(item.product)}
                      alt={item.product.name}
                      className="w-16 h-16 rounded-lg object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">
                        {item.quantity}x {item.product.name}
                      </p>
                      {(item.customizations.removed.length > 0 || item.customizations.added.length > 0) && (
                        <p className="text-xs text-muted-foreground">
                          {item.customizations.removed.length > 0 && (
                            <span className="line-through">Sem: {item.customizations.removed.join(', ')}</span>
                          )}
                          {item.customizations.added.length > 0 && (
                            <span className="text-primary ml-1">
                              +{item.customizations.added.map(a => a.name).join(', ')}
                            </span>
                          )}
                        </p>
                      )}
                      <p className="text-sm font-semibold text-primary">
                        {formatCurrency(item.unitPrice * item.quantity)}
                      </p>
                    </div>
                  </div>
                ))}
                <div className="border-t pt-4 flex justify-between items-center">
                  <span className="font-display font-bold text-lg">Total</span>
                  <span className="font-display font-bold text-xl text-primary">
                    {formatCurrency(totalPrice)}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Checkout Form */}
            <Card>
              <CardHeader>
                <CardTitle className="font-display">
                  {isTableMode ? `Mesa #${tableNumber}` : 'Dados do Pedido'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isTableMode ? (
                  // Table mode - fixed dine-in
                  <form onSubmit={dineInForm.handleSubmit(onSubmitDineIn)} className="space-y-4">
                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-center">
                      <p className="font-semibold text-orange-800">🍽️ Pedido para Mesa #{tableNumber}</p>
                    </div>

                    <div>
                      <Label htmlFor="customer_name">Seu Nome *</Label>
                      <Input
                        id="customer_name"
                        placeholder="Seu nome"
                        {...dineInForm.register('customer_name')}
                        className="mt-1"
                      />
                      {dineInForm.formState.errors.customer_name && (
                        <p className="text-sm text-destructive mt-1">
                          {dineInForm.formState.errors.customer_name.message}
                        </p>
                      )}
                    </div>

                    <input type="hidden" {...dineInForm.register('table_number')} />

                    <PaymentMethodSelector 
                      form={dineInForm} 
                      onCopyPix={handleCopyPix}
                      pixCopied={pixCopied}
                      idPrefix="table-payment"
                    />

                    <div>
                      <Label htmlFor="notes">Observações (opcional)</Label>
                      <Textarea
                        id="notes"
                        placeholder="Alguma observação sobre o pedido?"
                        {...dineInForm.register('notes')}
                        className="mt-1"
                      />
                    </div>

                    <Button
                      type="submit"
                      className="w-full h-12 gradient-brand text-primary-foreground text-lg font-semibold"
                      disabled={createOrder.isPending}
                    >
                      {createOrder.isPending ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                          Enviando...
                        </>
                      ) : (
                        <>Confirmar Pedido • {formatCurrency(totalPrice)}</>
                      )}
                    </Button>
                  </form>
                ) : (
                  // Normal mode - tabs for delivery/dine-in
                  <Tabs value={orderType} onValueChange={(v) => setOrderType(v as OrderType)}>
                    <TabsList className="grid w-full grid-cols-2 mb-4">
                      <TabsTrigger value="delivery">🚚 Entrega</TabsTrigger>
                      <TabsTrigger value="dine_in">🍽️ Comer no Local</TabsTrigger>
                    </TabsList>

                    <TabsContent value="delivery">
                      <form onSubmit={deliveryForm.handleSubmit(onSubmitDelivery)} className="space-y-4">
                        <div>
                          <Label htmlFor="delivery_name">Nome *</Label>
                          <Input
                            id="delivery_name"
                            placeholder="Seu nome completo"
                            {...deliveryForm.register('customer_name')}
                            className="mt-1"
                          />
                          {deliveryForm.formState.errors.customer_name && (
                            <p className="text-sm text-destructive mt-1">
                              {deliveryForm.formState.errors.customer_name.message}
                            </p>
                          )}
                        </div>

                        <div>
                          <Label htmlFor="phone">Telefone *</Label>
                          <Input
                            id="phone"
                            placeholder="(11) 99999-9999"
                            {...deliveryForm.register('phone')}
                            className="mt-1"
                          />
                          {deliveryForm.formState.errors.phone && (
                            <p className="text-sm text-destructive mt-1">
                              {deliveryForm.formState.errors.phone.message}
                            </p>
                          )}
                        </div>

                        <div>
                          <Label htmlFor="address">Endereço Completo *</Label>
                          <Textarea
                            id="address"
                            placeholder="Rua, número, bairro, complemento..."
                            {...deliveryForm.register('address')}
                            className="mt-1"
                          />
                          {deliveryForm.formState.errors.address && (
                            <p className="text-sm text-destructive mt-1">
                              {deliveryForm.formState.errors.address.message}
                            </p>
                          )}
                        </div>

                        <PaymentMethodSelector 
                          form={deliveryForm} 
                          onCopyPix={handleCopyPix}
                          pixCopied={pixCopied}
                          idPrefix="delivery-payment"
                        />

                        <div>
                          <Label htmlFor="delivery_notes">Observações (opcional)</Label>
                          <Textarea
                            id="delivery_notes"
                            placeholder="Alguma observação sobre o pedido?"
                            {...deliveryForm.register('notes')}
                            className="mt-1"
                          />
                        </div>

                        <Button
                          type="submit"
                          className="w-full h-12 gradient-brand text-primary-foreground text-lg font-semibold"
                          disabled={createOrder.isPending}
                        >
                          {createOrder.isPending ? (
                            <>
                              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                              Enviando...
                            </>
                          ) : (
                            <>Confirmar Pedido • {formatCurrency(totalPrice)}</>
                          )}
                        </Button>
                      </form>
                    </TabsContent>

                    <TabsContent value="dine_in">
                      <form onSubmit={dineInForm.handleSubmit(onSubmitDineIn)} className="space-y-4">
                        <div>
                          <Label htmlFor="dinein_name">Seu Nome *</Label>
                          <Input
                            id="dinein_name"
                            placeholder="Seu nome"
                            {...dineInForm.register('customer_name')}
                            className="mt-1"
                          />
                          {dineInForm.formState.errors.customer_name && (
                            <p className="text-sm text-destructive mt-1">
                              {dineInForm.formState.errors.customer_name.message}
                            </p>
                          )}
                        </div>

                        <div>
                          <Label htmlFor="table_number">Número da Mesa *</Label>
                          <Input
                            id="table_number"
                            type="number"
                            placeholder="Ex: 5"
                            {...dineInForm.register('table_number')}
                            className="mt-1"
                          />
                          {dineInForm.formState.errors.table_number && (
                            <p className="text-sm text-destructive mt-1">
                              {dineInForm.formState.errors.table_number.message}
                            </p>
                          )}
                        </div>

                        <PaymentMethodSelector 
                          form={dineInForm} 
                          onCopyPix={handleCopyPix}
                          pixCopied={pixCopied}
                          idPrefix="dinein-payment"
                        />

                        <div>
                          <Label htmlFor="dinein_notes">Observações (opcional)</Label>
                          <Textarea
                            id="dinein_notes"
                            placeholder="Alguma observação sobre o pedido?"
                            {...dineInForm.register('notes')}
                            className="mt-1"
                          />
                        </div>

                        <Button
                          type="submit"
                          className="w-full h-12 gradient-brand text-primary-foreground text-lg font-semibold"
                          disabled={createOrder.isPending}
                        >
                          {createOrder.isPending ? (
                            <>
                              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                              Enviando...
                            </>
                          ) : (
                            <>Confirmar Pedido • {formatCurrency(totalPrice)}</>
                          )}
                        </Button>
                      </form>
                    </TabsContent>
                  </Tabs>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

interface PaymentMethodSelectorProps {
  form: any;
  onCopyPix: () => void;
  pixCopied: boolean;
  idPrefix?: string;
}

const PaymentMethodSelector = React.forwardRef<HTMLDivElement, PaymentMethodSelectorProps>(
  ({ form, onCopyPix, pixCopied, idPrefix = 'payment' }, ref) => {
    const uniqueId = useId();
    const selectedMethod = form.watch('payment_method');
    const prefix = `${idPrefix}-${uniqueId}`;

    return (
      <div ref={ref}>
        <Label>Forma de Pagamento *</Label>
        <RadioGroup
          value={selectedMethod}
          onValueChange={(value) => form.setValue('payment_method', value as PaymentMethod)}
          className="mt-2 grid grid-cols-3 gap-2"
        >
          {Object.entries(PAYMENT_LABELS).map(([value, label]) => (
            <Label
              key={value}
              htmlFor={`${prefix}-${value}`}
              className={`flex items-center justify-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors text-center ${
                selectedMethod === value
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/30'
              }`}
            >
              <RadioGroupItem value={value} id={`${prefix}-${value}`} className="sr-only" />
              <span className="text-sm">{label}</span>
            </Label>
          ))}
        </RadioGroup>

        {/* PIX Key display */}
        {selectedMethod === 'pix' && (
          <div className="mt-3 p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground mb-2">Chave PIX:</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-sm bg-background p-2 rounded border font-mono">
                {PIX_KEY}
              </code>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onCopyPix}
              >
                {pixCopied ? (
                  <CheckCircle className="w-4 h-4 text-green-500" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  }
);

PaymentMethodSelector.displayName = 'PaymentMethodSelector';

export default Checkout;
