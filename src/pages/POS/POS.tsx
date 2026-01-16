import React, { useState } from 'react';
import { useProducts } from '../../context/ProductContext';
import { useInventory } from '../../context/InventoryContext';
import { useSales } from '../../context/SalesContext';
import { CartItem } from '../../types';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { Select } from '../../components/Select';
import { Modal } from '../../components/Modal';
import { showSuccessAlert, showErrorAlert, showConfirmDialog } from '../../utils/alerts';

export const POS: React.FC = () => {
  const { products } = useProducts();
  const { inventory, updateStock } = useInventory();
  const { addSale } = useSales();
  
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'digital'>('cash');
  const [discount, setDiscount] = useState('');
  const [taxRate] = useState(0.1); // 10% tax
  const [customerPayment, setCustomerPayment] = useState('');
  const [digitalWalletProvider, setDigitalWalletProvider] = useState('');
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  const addToCart = (productId: number, qty: number = 1) => {
    if (!productId) {
      showErrorAlert('Please select a product');
      return;
    }

    const product = products.find(p => p.id === productId);
    if (!product) {
      showErrorAlert('Product not found');
      return;
    }

    const inventoryItem = inventory.find(i => i.product_id === productId);
    const existingItem = cart.find(item => item.productId === productId);
    const cartQuantity = existingItem?.quantity || 0;
    const availableStock = (inventoryItem?.quantity || 0) - cartQuantity;
    
    if (!inventoryItem || availableStock < qty) {
      showErrorAlert('Insufficient stock available');
      return;
    }

    if (existingItem) {
      setCart(cart.map(item =>
        item.productId === productId
          ? {
              ...item,
              quantity: item.quantity + qty,
              subtotal: (item.quantity + qty) * parseFloat(String(item.price)),
            }
          : item
      ));
    } else {
      const productPrice = typeof product.price === 'number' ? product.price : parseFloat(String(product.price || 0));
      const newItem: CartItem = {
        productId: product.id,
        productName: product.name,
        quantity: qty,
        price: productPrice,
        subtotal: productPrice * qty,
      };
      setCart([...cart, newItem]);
    }
  };

  const removeFromCart = (productId: number) => {
    const newCart = cart.filter(item => item.productId !== productId);
    setCart(newCart);
    
    // Reset payment inputs if cart becomes empty
    if (newCart.length === 0) {
      setPaymentMethod('cash');
      setDiscount('');
      setCustomerPayment('');
      setDigitalWalletProvider('');
    }
  };

  const updateCartQuantity = (productId: number, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }

    const inventoryItem = inventory.find(i => i.product_id === productId);
    if (!inventoryItem || inventoryItem.quantity < newQuantity) {
      showErrorAlert('Insufficient stock available');
      return;
    }

    setCart(cart.map(item =>
      item.productId === productId
        ? {
            ...item,
            quantity: newQuantity,
            subtotal: newQuantity * item.price,
          }
        : item
    ));
  };

  const calculateTotals = () => {
    const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
    const discountAmount = parseFloat(discount) || 0;
    const tax = (subtotal - discountAmount) * taxRate;
    const grandTotal = subtotal - discountAmount + tax;

    return { subtotal, tax, grandTotal, discountAmount };
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      showErrorAlert('Cart is empty');
      return;
    }

    const { grandTotal } = calculateTotals();
    const customerPaymentAmount = parseFloat(customerPayment) || 0;

    // Validate payment
    if (paymentMethod === 'cash' && customerPaymentAmount < grandTotal) {
      showErrorAlert(`Insufficient payment. Customer must pay at least $${grandTotal.toFixed(2)}`);
      return;
    }

    if (paymentMethod === 'digital' && !digitalWalletProvider) {
      showErrorAlert('Please select a digital wallet provider');
      return;
    }

    const result = await showConfirmDialog(
      'Complete Sale?',
      `Total amount: $${grandTotal.toFixed(2)}`
    );

    if (result.isConfirmed) {
      try {
        const { grandTotal } = calculateTotals();

        // Prepare sale items for API
        const saleItems = cart.map(item => ({
          product_id: item.productId,
          quantity: item.quantity,
          price: item.price,
        }));

        // Create sale with API
        const saleData = {
          total_amount: grandTotal,
          payment_method: paymentMethod,
          items: saleItems,
        };

        console.log('Creating sale with data:', saleData);
        await addSale(saleData);

        // Update inventory for each item
        for (const item of cart) {
          console.log('Updating stock for product:', item.productId, 'quantity:', -item.quantity);
          await updateStock(item.productId, -item.quantity);
        }

        showSuccessAlert('Sale completed successfully!');
        
        // Reset
        setCart([]);
        setDiscount('');
        setPaymentMethod('cash');
        setCustomerPayment('');
        setDigitalWalletProvider('');
      } catch (err: any) {
        console.error('Checkout error:', err);
        showErrorAlert(`Failed to complete sale: ${err.message || 'Please try again.'}`);
      }
    }
  };

  const handleClearCart = async () => {
    if (cart.length === 0) return;

    const result = await showConfirmDialog('Clear Cart?', 'This will remove all items from the cart');
    if (result.isConfirmed) {
      setCart([]);
      setPaymentMethod('cash');
      setDiscount('');
      setCustomerPayment('');
      setDigitalWalletProvider('');
    }
  };

  const { subtotal, tax, grandTotal, discountAmount } = calculateTotals();

  const customerPaymentAmount = parseFloat(customerPayment) || 0;
  const changeAmount = customerPaymentAmount - grandTotal;

  // Filter products based on search query
  const filteredProducts = products.filter(product => {
    const query = searchQuery.toLowerCase();
    return (
      product.name.toLowerCase().includes(query) ||
      product.sku.toLowerCase().includes(query)
    );
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedProducts = filteredProducts.slice(startIndex, endIndex);

  // Reset to first page when search changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  return (
    <div className="p-8">
      <div className="grid grid-cols-3 gap-8">
        {/* Left Side - Product Selection */}
        <div className="col-span-2">
          <div className="mb-4">
            <h2 className="text-3xl font-bold text-gray-800 mb-1">Point of Sale</h2>
            <p className="text-gray-600 font-medium">Select products to add to cart</p>
          </div>
          <Card>
            {/* Search Bar */}
            <div className="mb-4">
              <Input
                label="Search Products"
                placeholder="Search by name, SKU, or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Products Table */}
            <div className="mb-6 border rounded-lg overflow-hidden">
              <div className="max-h-96 overflow-y-auto">
                <table className="w-full">
                  <thead className="bg-gray-800 text-white sticky top-0">
                    <tr>
                      <th className="px-4 py-3 text-left">Product</th>
                      <th className="px-4 py-3 text-left">SKU</th>
                      <th className="px-4 py-3 text-left">Category</th>
                      <th className="px-4 py-3 text-right">Price</th>
                      <th className="px-4 py-3 text-right">Stock</th>
                      <th className="px-4 py-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {paginatedProducts.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                          {filteredProducts.length === 0 ? 'No products found' : 'No products on this page'}
                        </td>
                      </tr>
                    ) : (
                      paginatedProducts.map((product) => {
                        const inventoryItem = inventory.find(i => i.product_id === product.id);
                        const cartItem = cart.find(item => item.productId === product.id);
                        const inventoryStock = inventoryItem?.quantity || 0;
                        const cartQuantity = cartItem?.quantity || 0;
                        const availableStock = inventoryStock - cartQuantity;
                        const isOutOfStock = availableStock === 0;
                        
                        return (
                          <tr key={product.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3">
                              <div className="font-medium text-gray-900">{product.name}</div>
                            </td>
                            <td className="px-4 py-3 text-gray-600">{product.sku}</td>
                            <td className="px-4 py-3">
                              <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                                Product
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-medium">
                              ${typeof product.price === 'number' ? product.price.toFixed(2) : parseFloat(String(product.price || 0)).toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span className={`px-2 py-1 rounded text-xs font-medium ${
                                isOutOfStock ? 'bg-red-100 text-red-800' :
                                availableStock < 10 ? 'bg-yellow-100 text-yellow-800' :
                                'bg-green-100 text-green-800'
                              }`}>
                                {availableStock}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <Button
                                variant="primary"
                                onClick={() => addToCart(product.id, 1)}
                                disabled={isOutOfStock}
                                className="text-xs px-3 py-2"
                              >
                                {isOutOfStock ? 'Out of Stock' : (
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 inline-block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                                  </svg>
                                )}
                              </Button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            {filteredProducts.length > itemsPerPage && (
              <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-t">
                <div className="text-sm text-gray-700">
                  Showing <span className="font-medium">{startIndex + 1}</span> to{' '}
                  <span className="font-medium">{Math.min(endIndex, filteredProducts.length)}</span> of{' '}
                  <span className="font-medium">{filteredProducts.length}</span> products
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => setCurrentPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="text-sm"
                  >
                    Previous
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`px-3 py-1 text-sm rounded ${
                          page === currentPage
                            ? 'bg-blue-600 text-white font-medium'
                            : 'bg-white text-gray-700 hover:bg-gray-100 border'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>
                  <Button
                    variant="secondary"
                    onClick={() => setCurrentPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="text-sm"
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Right Side - Checkout */}
        <div>
          <Card>
            <div className="mb-6 pb-4 border-b-2 border-blue-600">
              <h2 className="text-3xl font-bold text-gray-900 mb-1">Checkout</h2>
              <p className="text-gray-600">Complete your transaction</p>
            </div>

            {/* Cart Items */}
            <div className="mb-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 shadow-inner">
              <h3 className="font-bold mb-3 text-gray-800 flex items-center gap-2">
                <span className="text-blue-600">🛒</span> Cart Items ({cart.length})
              </h3>
              {cart.length === 0 ? (
                <p className="text-gray-500 text-center py-8">Your cart is empty</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                  {cart.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between p-3 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow text-sm border border-gray-100"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold truncate text-gray-900">{item.productName}</p>
                        <p className="text-xs text-gray-500">${typeof item.price === 'number' ? item.price.toFixed(2) : parseFloat(String(item.price || 0)).toFixed(2)} each</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                          className="w-8 h-8 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors font-bold"
                        >
                          -
                        </button>
                        <span className="w-10 text-center font-bold text-gray-900">{item.quantity}</span>
                        <button
                          onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                          className="w-8 h-8 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors font-bold"
                        >
                          +
                        </button>
                        <span className="w-20 text-right font-bold text-blue-600">
                          ${item.subtotal.toFixed(2)}
                        </span>
                        <button
                          onClick={() => removeFromCart(item.productId)}
                          className="w-8 h-8 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors font-bold shadow-sm"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <Select
                label="Payment Method"
                options={[
                  { value: 'cash', label: 'Cash' },
                  { value: 'digital', label: 'Digital Wallet' },
                ]}
                value={paymentMethod}
                onChange={(e) => {
                  setPaymentMethod(e.target.value as any);
                  if (e.target.value !== 'digital') {
                    setDigitalWalletProvider('');
                  }
                }}
                disabled={cart.length === 0}
              />

              {paymentMethod === 'digital' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Digital Wallet Provider
                  </label>
                  <button
                    onClick={() => setIsWalletModalOpen(true)}
                    disabled={cart.length === 0}
                    className="w-full p-3 bg-blue-50 border-2 border-blue-200 rounded-lg hover:bg-blue-100 transition-colors text-left flex items-center justify-between disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {digitalWalletProvider ? (
                      <span className="font-semibold text-blue-900 capitalize">
                        {digitalWalletProvider === 'paymaya' ? 'PayMaya' : digitalWalletProvider}
                      </span>
                    ) : (
                      <span className="text-gray-500">Select Provider</span>
                    )}
                    <span className="text-blue-600">▼</span>
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Discount ($)"
                  type="number"
                  step="0.01"
                  min="0"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  disabled={cart.length === 0}
                />

                <Input
                  label="Customer Payment"
                  type="number"
                  step="0.01"
                  min="0"
                  value={customerPayment}
                  onChange={(e) => setCustomerPayment(e.target.value)}
                  disabled={cart.length === 0}
                />
              </div>

              {customerPaymentAmount > 0 && (
                <div className={`p-6 rounded-xl shadow-lg ${
                  changeAmount >= 0 
                    ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-400' 
                    : 'bg-gradient-to-br from-red-50 to-rose-50 border-2 border-red-400'
                }`}>
                  <div className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-2">Change Due</div>
                  <div className={`text-4xl font-bold ${
                    changeAmount >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    ${Math.abs(changeAmount).toFixed(2)}
                  </div>
                  {changeAmount < 0 && (
                    <div className="text-sm font-medium text-red-600 mt-2 flex items-center gap-1">
                      <span>⚠️</span> Insufficient payment
                    </div>
                  )}
                </div>
              )}

              <div className="bg-gradient-to-br from-gray-50 to-slate-50 rounded-xl p-5 shadow-inner border border-gray-200">
                <div className="space-y-3">
                  <div className="flex justify-between text-gray-700">
                    <span className="font-medium">Subtotal:</span>
                    <span className="font-semibold">${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-700">
                    <span className="font-medium">Discount:</span>
                    <span className="font-semibold text-red-600">-${discountAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-700">
                    <span className="font-medium">Tax (10%):</span>
                    <span className="font-semibold">${tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-2xl font-bold border-t-2 border-blue-600 pt-3 text-gray-900">
                    <span>Total:</span>
                    <span className="text-blue-600">${grandTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-6">
                <Button
                  variant="success"
                  onClick={handleCheckout}
                  disabled={cart.length === 0}
                  className="flex-1 py-3 text-sm font-bold shadow-lg hover:shadow-xl transition-shadow"
                >
                  💳 Complete Sale
                </Button>
                <Button
                  variant="danger"
                  onClick={handleClearCart}
                  disabled={cart.length === 0}
                  className="flex-1 py-3 text-sm font-bold shadow-md hover:shadow-lg transition-shadow"
                >
                  🗑️ Clear Cart
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Digital Wallet Provider Modal */}
      <Modal
        isOpen={isWalletModalOpen}
        onClose={() => setIsWalletModalOpen(false)}
        title="Select Digital Wallet Provider"
      >
        <div className="grid grid-cols-1 gap-4">
          <button
            onClick={() => {
              setDigitalWalletProvider('gcash');
              setIsWalletModalOpen(false);
            }}
            className="flex items-center gap-4 p-5 bg-blue-50 hover:bg-blue-100 border-2 border-blue-200 hover:border-blue-400 rounded-xl transition-all"
          >
            <div className="w-16 h-16 bg-white rounded-lg flex items-center justify-center shadow-lg border border-gray-200">
              <svg viewBox="0 0 100 100" className="w-12 h-12">
                <circle cx="50" cy="50" r="45" fill="#007DFF"/>
                <text x="50" y="60" fontSize="32" fontWeight="bold" fill="white" textAnchor="middle" fontFamily="Arial">G</text>
                <text x="50" y="75" fontSize="16" fontWeight="bold" fill="white" textAnchor="middle" fontFamily="Arial">₱</text>
              </svg>
            </div>
            <div className="text-left">
              <div className="font-bold text-xl text-blue-900">GCash</div>
              <div className="text-sm text-gray-600">Mobile wallet payment</div>
            </div>
          </button>

          <button
            onClick={() => {
              setDigitalWalletProvider('paypal');
              setIsWalletModalOpen(false);
            }}
            className="flex items-center gap-4 p-5 bg-blue-50 hover:bg-blue-100 border-2 border-blue-200 hover:border-blue-400 rounded-xl transition-all"
          >
            <div className="w-16 h-16 bg-white rounded-lg flex items-center justify-center shadow-lg border border-gray-200">
              <svg viewBox="0 0 100 100" className="w-12 h-12">
                <path d="M35 20 Q45 15 55 20 Q60 25 60 35 Q60 45 55 50 L45 50 Q40 45 40 35 L35 35 Q30 30 30 25 Q30 20 35 20" fill="#003087"/>
                <path d="M40 35 Q45 30 50 35 Q55 40 55 50 Q55 60 50 65 L40 65 Q35 60 35 50 L30 50 Q25 45 25 40 Q25 35 30 35 L40 35" fill="#009CDE"/>
                <text x="50" y="85" fontSize="14" fontWeight="bold" fill="#003087" textAnchor="middle" fontFamily="Arial">PayPal</text>
              </svg>
            </div>
            <div className="text-left">
              <div className="font-bold text-xl text-blue-900">PayPal</div>
              <div className="text-sm text-gray-600">Global payment platform</div>
            </div>
          </button>

          <button
            onClick={() => {
              setDigitalWalletProvider('paymaya');
              setIsWalletModalOpen(false);
            }}
            className="flex items-center gap-4 p-5 bg-green-50 hover:bg-green-100 border-2 border-green-200 hover:border-green-400 rounded-xl transition-all"
          >
            <div className="w-16 h-16 bg-white rounded-lg flex items-center justify-center shadow-lg border border-gray-200">
              <svg viewBox="0 0 100 100" className="w-12 h-12">
                <circle cx="35" cy="35" r="25" fill="#00B14F"/>
                <circle cx="65" cy="35" r="25" fill="#00B14F"/>
                <path d="M20 50 Q35 65 50 50 Q65 65 80 50" stroke="#00B14F" strokeWidth="8" fill="none" strokeLinecap="round"/>
                <text x="50" y="85" fontSize="12" fontWeight="bold" fill="#00B14F" textAnchor="middle" fontFamily="Arial">PayMaya</text>
              </svg>
            </div>
            <div className="text-left">
              <div className="font-bold text-xl text-green-900">PayMaya</div>
              <div className="text-sm text-gray-600">Digital payment solution</div>
            </div>
          </button>
        </div>
      </Modal>
    </div>
  );
};
