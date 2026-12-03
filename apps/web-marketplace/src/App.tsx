import React, { useEffect, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { useRouter, RouterProvider } from './app/router';
import { MainCategoryId, SubCategoryId, FoodProduct } from './types/food';
import { Order } from './types/order';
import { UserProfile, PRESET_USERS } from './types/auth';
import { MENU_DATA } from './data/mockFoodProducts';
import { INITIAL_ORDERS } from './data/mockOrders';
import { MarketplaceNavbar } from './components/layout/MarketplaceNavbar';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { MarketplaceFooter } from './components/layout/MarketplaceFooter';
import { HelpSupportModal } from './components/ui/HelpSupportModal';
import { ProfileModal } from './components/ui/ProfileModal';
import { CartDrawer, CartItem } from './features/cart/components/CartDrawer';
import { OrderReceiptModal } from './features/checkout/components/OrderReceiptModal';
import { CatalogView } from './features/catalog/pages/CatalogView';
import { OrdersView } from './features/orders/pages/OrdersView';
import { CheckoutView } from './features/checkout/pages/CheckoutView';
import { HelpView } from './features/help/pages/HelpView';

/**
 * MarketplaceContent — Router-Driven Single Page Application
 * Arsitektur Bersih Sesuai Invarian < 200 Baris.
 */
const MarketplaceContent: React.FC = () => {
  const { currentPath, navigate } = useRouter();
  const [currentUser, setCurrentUser] = useState<UserProfile>(PRESET_USERS[0]);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [selectedMainCategory, setSelectedMainCategory] = useState<MainCategoryId | 'all'>('all');
  const [selectedSubCategory, setSelectedSubCategory] = useState<SubCategoryId>('all');
  const [activeFilter, setActiveFilter] = useState<'all' | 'promo'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<FoodProduct | null>(() => (typeof window !== 'undefined' && window.innerWidth >= 1024 ? MENU_DATA[0] : null));
  const [cart, setCart] = useState<CartItem[]>([{ product: MENU_DATA[0], quantity: 2 }, { product: MENU_DATA[1], quantity: 1 }]);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [isOrderLoading, setIsOrderLoading] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleSelectUser = (user: UserProfile) => {
    setCurrentUser(user);
  };

  const handleAddToCart = (product: FoodProduct, quantity: number = 1) => {
    setIsOrderLoading(true);
    setTimeout(() => {
      setIsOrderLoading(false);
      setOrderSuccess(true);
      const MAX_SAMEDAY_QTY = 30;
      const isPO =
        product.deliveryType === 'PO_H1' ||
        quantity > MAX_SAMEDAY_QTY ||
        (product.stock !== undefined && (product.stock === 0 || quantity > product.stock));
      const itemProduct = isPO ? { ...product, deliveryType: 'PO_H1' as const } : product;
      setCart((prev) => {
        const exist = prev.find((i) => i.product.id === product.id);
        if (exist) {
          const nextQty = exist.quantity + quantity;
          const nextProd = nextQty > MAX_SAMEDAY_QTY ? { ...itemProduct, deliveryType: 'PO_H1' as const } : itemProduct;
          return prev.map((i) => (i.product.id === product.id ? { ...i, product: nextProd, quantity: nextQty } : i));
        }
        return [...prev, { product: itemProduct, quantity }];
      });
      setTimeout(() => setOrderSuccess(false), 1800);
    }, 300);
  };

  const handleUpdateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const isKioskMode = currentUser.id.startsWith('kiosk-');
  const [kioskCheckoutCompleted, setKioskCheckoutCompleted] = useState(false);

  useEffect(() => {
    if (!isKioskMode) return;
    let timer = window.setTimeout(() => {
      setCurrentUser(PRESET_USERS[0]);
      setCart([]);
    }, 120000);
    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setCurrentUser(PRESET_USERS[0]);
        setCart([]);
      }, 120000);
    };
    window.addEventListener('pointerdown', resetTimer);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', resetTimer);
    };
  }, [isKioskMode]);

  const handleCheckoutSubmit = (newOrder: Order) => {
    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);
    setReceiptOrder(newOrder);
    if (isKioskMode) setKioskCheckoutCompleted(true);
    navigate('/orders');
  };

  const handleReorder = (order: Order) => {
    order.items.forEach((item) => {
      const product = MENU_DATA.find((m) => m.id === item.id || m.name.toLowerCase() === item.name.toLowerCase());
      if (product) handleAddToCart(product, item.quantity);
    });
    setIsCartOpen(true);
  };

  const filteredItems = MENU_DATA.filter((item) => {
    const matchQ = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || (item.kanjiName && item.kanjiName.includes(searchQuery));
    const matchM = selectedMainCategory === 'all' || item.category === selectedMainCategory;
    const matchS = selectedSubCategory === 'all' || item.subCategory === selectedSubCategory;
    return matchQ && matchM && matchS && (activeFilter !== 'promo' || !!item.discountBadge);
  });

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#1A1615] font-sans antialiased flex flex-col selection:bg-[#FCE4E9] selection:text-[#83273B] overflow-x-hidden">
      <MarketplaceNavbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        cartCount={cartCount}
        onOpenHelp={() => navigate('/help')}
        onResetFilter={() => { setSelectedItem(null); setSelectedMainCategory('all'); setSelectedSubCategory('all'); setActiveFilter('all'); setSearchQuery(''); }}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        currentPath={currentPath}
        onNavigate={navigate}
        onOpenCart={() => setIsCartOpen(true)}
        currentUser={currentUser}
        onOpenProfileModal={() => setIsProfileModalOpen(true)}
      />

      <main className="w-full pt-28 sm:pt-28 lg:pt-24 pb-28 sm:pb-36 xl:pb-16 min-h-screen block">
        {isKioskMode && (
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 mb-3">
            <div className="p-2.5 px-4 rounded-xl bg-[#FDF0F3] border border-[#83273B]/25 text-xs text-[#83273B] flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>Mode Kiosk Tablet Pabrik Aktif:</strong> {currentUser.name} ({currentUser.nik}) · Auto-reset aktif
              </span>
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => document.documentElement.requestFullscreen?.()}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#83273B]/30 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-[#FAF6F0]"
                >
                  <Maximize2 className="w-3 h-3" />
                  <span>Layar Penuh</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentUser(PRESET_USERS[0]);
                    setCart([]);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#83273B] text-white text-[11px] font-semibold cursor-pointer"
                >
                  Selesai Kiosk
                </button>
              </div>
            </div>
          </div>
        )}
        {currentPath === '/' && (
          <CatalogView
            items={filteredItems}
            allProducts={MENU_DATA}
            selectedItem={selectedItem}
            onSelectItem={(it) => setSelectedItem(selectedItem?.id === it.id ? null : it)}
            onCloseDetail={() => setSelectedItem(null)}
            onOrderNow={handleAddToCart}
            orderSuccess={orderSuccess}
            isOrderLoading={isOrderLoading}
            selectedMainCategory={selectedMainCategory}
            onSelectMainCategory={setSelectedMainCategory}
            selectedSubCategory={selectedSubCategory}
            onSelectSubCategory={setSelectedSubCategory}
            activeFilter={activeFilter}
            onClearPromoFilter={() => setActiveFilter('all')}
          />
        )}
        {currentPath === '/orders' && (
          <OrdersView orders={orders} currentUser={currentUser} onBackToCatalog={() => navigate('/')} onViewReceipt={setReceiptOrder} onReorder={handleReorder} />
        )}
        {currentPath === '/checkout' && (
          <CheckoutView cart={cart} currentUser={currentUser} onBackToCart={() => { setIsCartOpen(true); navigate('/'); }} onSubmitOrder={handleCheckoutSubmit} />
        )}
        {currentPath === '/help' && <HelpView />}
      </main>

      <MobileBottomNav
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        cartCount={cartCount}
        currentPath={currentPath}
        onNavigate={navigate}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <MarketplaceFooter isDetailOpen={currentPath === '/' && !!selectedItem} />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onUpdateQuantity={handleUpdateCartQty}
        onProceedToCheckout={() => { setIsCartOpen(false); navigate('/checkout'); }}
      />
      <OrderReceiptModal
        order={receiptOrder}
        onClose={() => {
          setReceiptOrder(null);
          if (kioskCheckoutCompleted) {
            setKioskCheckoutCompleted(false);
            setCurrentUser(PRESET_USERS[0]);
            navigate('/');
          }
        }}
      />
      <HelpSupportModal isOpen={isHelpModalOpen} onClose={() => setIsHelpModalOpen(false)} />
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        currentUser={currentUser}
        onSelectUser={handleSelectUser}
      />
    </div>
  );
};

export const App: React.FC = () => (
  <RouterProvider>
    <MarketplaceContent />
  </RouterProvider>
);
