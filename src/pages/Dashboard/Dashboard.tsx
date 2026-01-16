import React from 'react';
import { Card } from '../../components/Card';
import { useSales } from '../../context/SalesContext';
import { useProducts } from '../../context/ProductContext';
import { useInventory } from '../../context/InventoryContext';

export const Dashboard: React.FC = () => {
  const { sales } = useSales();
  const { products } = useProducts();
  const { inventory } = useInventory();

  // Helper to parse amounts safely
  const parseAmount = (val: any): number => {
    const num = typeof val === 'number' ? val : parseFloat(String(val || 0));
    return isNaN(num) ? 0 : num;
  };

  // Today's data
  const today = new Date();
  const todaySales = sales.filter(sale => {
    const saleDate = new Date(sale.created_at || '');
    return saleDate.toDateString() === today.toDateString();
  });

  // Yesterday's data
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdaySales = sales.filter(sale => {
    const saleDate = new Date(sale.created_at || '');
    return saleDate.toDateString() === yesterday.toDateString();
  });

  // This week's data
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay());
  weekStart.setHours(0, 0, 0, 0);
  const weekSales = sales.filter(sale => {
    const saleDate = new Date(sale.created_at || '');
    return saleDate >= weekStart;
  });

  // This month's data
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthSales = sales.filter(sale => {
    const saleDate = new Date(sale.created_at || '');
    return saleDate >= monthStart;
  });

  // Revenue calculations
  const todayRevenue = todaySales.reduce((sum, sale) => sum + parseAmount(sale.total_amount), 0);
  const yesterdayRevenue = yesterdaySales.reduce((sum, sale) => sum + parseAmount(sale.total_amount), 0);
  const weekRevenue = weekSales.reduce((sum, sale) => sum + parseAmount(sale.total_amount), 0);
  const monthRevenue = monthSales.reduce((sum, sale) => sum + parseAmount(sale.total_amount), 0);
  const totalRevenue = sales.reduce((sum, sale) => sum + parseAmount(sale.total_amount), 0);

  // Growth calculation
  const growthPercentage = yesterdayRevenue > 0 
    ? ((todayRevenue - yesterdayRevenue) / yesterdayRevenue * 100).toFixed(1)
    : todayRevenue > 0 ? '100.0' : '0.0';

  // Average sale value
  const avgSaleValue = sales.length > 0 ? totalRevenue / sales.length : 0;

  // Inventory calculations
  const totalInventoryValue = inventory.reduce((sum, item) => {
    const product = products.find(p => p.id === item.product_id);
    const price = parseAmount(product?.price);
    return sum + (price * item.quantity);
  }, 0);

  const lowStockItems = inventory.filter(item => item.quantity <= (item.minimum_stock || 10));
  const outOfStockItems = inventory.filter(item => item.quantity === 0);

  const recentSales = [...sales]
    .sort((a, b) => new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime())
    .slice(0, 5);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-2">Dashboard</h1>
        <p className="text-gray-600 font-medium">Welcome back! Here's what's happening today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="stat-card bg-gradient-to-br from-blue-600 to-blue-700 text-white">
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm font-semibold uppercase tracking-wide">Today's Sales</p>
            <span className="text-3xl">📈</span>
          </div>
          <p className="text-4xl font-bold mb-2">${todayRevenue.toFixed(2)}</p>
          <div className="flex items-center gap-2">
            <span className={`text-sm font-medium ${parseFloat(growthPercentage) >= 0 ? 'text-green-200' : 'text-red-200'}`}>
              {parseFloat(growthPercentage) >= 0 ? '↑' : '↓'} {Math.abs(parseFloat(growthPercentage))}% from yesterday
            </span>
          </div>
        </div>

        <div className="stat-card bg-gradient-to-br from-purple-600 to-purple-700 text-white">
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm font-semibold uppercase tracking-wide">This Month</p>
            <span className="text-3xl">💎</span>
          </div>
          <p className="text-4xl font-bold mb-2">${monthRevenue.toFixed(2)}</p>
          <p className="text-sm font-medium">{monthSales.length} sales</p>
        </div>

        <div className="stat-card bg-gradient-to-br from-green-600 to-green-700 text-white">
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm font-semibold uppercase tracking-wide">Products</p>
            <span className="text-3xl">📦</span>
          </div>
          <p className="text-4xl font-bold mb-2">{products.length}</p>
          <p className="text-sm font-medium">{inventory.length} In Inventory</p>
        </div>

        <div className="stat-card bg-gradient-to-br from-orange-600 to-orange-700 text-white">
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm font-semibold uppercase tracking-wide">Avg Sale</p>
            <span className="text-3xl">💰</span>
          </div>
          <p className="text-4xl font-bold mb-2">${avgSaleValue.toFixed(2)}</p>
          <p className="text-sm font-medium">{sales.length} total sales</p>
        </div>
      </div>

      {/* Alerts */}
      {(lowStockItems.length > 0 || outOfStockItems.length > 0) && (
        <div className="mb-8">
          <div className="bg-yellow-500 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-3xl">⚠️</span>
              <h2 className="text-xl font-bold">Inventory Alerts</h2>
            </div>
            <div className="space-y-2">
              {outOfStockItems.length > 0 && (
                <p className="font-semibold">
                  🔴 <strong>{outOfStockItems.length}</strong> item(s) are out of stock
                </p>
              )}
              {lowStockItems.length > 0 && (
                <p className="font-semibold">
                  ⚠️ <strong>{lowStockItems.length}</strong> item(s) are running low
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Revenue Overview */}
        <Card title="📊 Revenue Overview">
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-blue-50 rounded">
              <span className="text-gray-700 font-medium">Today</span>
              <span className="text-blue-600 font-bold text-lg">${todayRevenue.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-purple-50 rounded">
              <span className="text-gray-700 font-medium">This Week</span>
              <span className="text-purple-600 font-bold text-lg">${weekRevenue.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-green-50 rounded">
              <span className="text-gray-700 font-medium">This Month</span>
              <span className="text-green-600 font-bold text-lg">${monthRevenue.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-800 text-white rounded">
              <span className="font-medium">All Time</span>
              <span className="font-bold text-lg">${totalRevenue.toFixed(2)}</span>
            </div>
          </div>
        </Card>

        {/* Sales Analytics */}
        <Card title="🛒 Sales Analytics">
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-blue-50 rounded">
              <span className="text-gray-700 font-medium">Today's Orders</span>
              <span className="text-blue-600 font-bold text-lg">{todaySales.length}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-purple-50 rounded">
              <span className="text-gray-700 font-medium">This Week</span>
              <span className="text-purple-600 font-bold text-lg">{weekSales.length}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-green-50 rounded">
              <span className="text-gray-700 font-medium">This Month</span>
              <span className="text-green-600 font-bold text-lg">{monthSales.length}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-orange-50 rounded">
              <span className="text-gray-700 font-medium">Average Sale</span>
              <span className="text-orange-600 font-bold text-lg">${avgSaleValue.toFixed(2)}</span>
            </div>
          </div>
        </Card>

        {/* Inventory Status */}
        <Card title="📦 Inventory Status">
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-green-50 rounded">
              <span className="text-gray-700 font-medium">Total Products</span>
              <span className="text-green-600 font-bold text-lg">{products.length}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-yellow-50 rounded">
              <span className="text-gray-700 font-medium">Low Stock</span>
              <span className="text-yellow-600 font-bold text-lg">{lowStockItems.length}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-red-50 rounded">
              <span className="text-gray-700 font-medium">Out of Stock</span>
              <span className="text-red-600 font-bold text-lg">{outOfStockItems.length}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-blue-50 rounded">
              <span className="text-gray-700 font-medium">Total Value</span>
              <span className="text-blue-600 font-bold text-lg">${totalInventoryValue.toFixed(2)}</span>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Sales */}
        <Card title="Recent Sales">
          {recentSales.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No sales yet</p>
          ) : (
            <div className="space-y-3">
              {recentSales.map((sale) => (
                <div key={sale.id} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                  <div>
                    <p className="font-medium">Sale #{sale.id}</p>
                    <p className="text-sm text-gray-600">
                      {new Date(sale.created_at || '').toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-600">${(() => {
                      const val = sale.total_amount;
                      const num = typeof val === 'number' ? val : parseFloat(String(val || 0));
                      return (isNaN(num) ? 0 : num).toFixed(2);
                    })()}</p>
                    <span className="badge badge-success">
                      {sale.payment_method}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Low Stock Items */}
        <Card title="Low Stock Items">
          {lowStockItems.length === 0 ? (
            <p className="text-gray-500 text-center py-4">All items are well stocked</p>
          ) : (
            <div className="space-y-3">
              {lowStockItems.slice(0, 5).map((item) => {
                const product = products.find(p => p.id === item.product_id);
                return (
                  <div key={item.id} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <div>
                      <p className="font-medium">{product?.name || 'Unknown'}</p>
                      <p className="text-sm text-gray-600">SKU: {product?.sku}</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold ${item.quantity === 0 ? 'text-red-600' : 'text-yellow-600'}`}>
                        {item.quantity} units
                      </p>
                      <p className="text-sm text-gray-600">Min: {item.minimum_stock}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
