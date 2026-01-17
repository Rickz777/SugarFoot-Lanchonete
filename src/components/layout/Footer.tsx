import { Phone, MapPin, Clock } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-sidebar text-sidebar-foreground mt-auto">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-full gradient-brand flex items-center justify-center">
                <span className="text-primary-foreground font-display font-bold text-lg">HM</span>
              </div>
              <span className="font-display font-bold text-xl">Lanchonete HM</span>
            </div>
            <p className="text-sidebar-foreground/70">
              Os melhores lanches da cidade, feitos com ingredientes frescos e muito carinho.
            </p>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-display font-semibold text-lg mb-4">Contato</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sidebar-foreground/70">
                <Phone className="h-4 w-4 text-primary" />
                <span>(11) 99999-9999</span>
              </div>
              <div className="flex items-center gap-3 text-sidebar-foreground/70">
                <MapPin className="h-4 w-4 text-primary" />
                <span>Rua dos Lanches, 123 - Centro</span>
              </div>
            </div>
          </div>

          {/* Hours */}
          <div>
            <h3 className="font-display font-semibold text-lg mb-4">Horário</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sidebar-foreground/70">
                <Clock className="h-4 w-4 text-primary" />
                <div>
                  <p>Seg - Sex: 18h às 23h</p>
                  <p>Sáb - Dom: 17h às 00h</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-sidebar-border mt-8 pt-8 text-center text-sidebar-foreground/50 text-sm">
          <p>© {new Date().getFullYear()} Lanchonete HM. Todos os direitos reservados.</p>
        </div>
      </div>
    </footer>
  );
}
