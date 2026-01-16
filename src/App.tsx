import React from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { ProductProvider } from './context/ProductContext';
import { InventoryProvider } from './context/InventoryContext';
import { SalesProvider } from './context/SalesContext';
import { OrderProvider } from './context/OrderContext';
import { DamageProvider } from './context/DamageContext';
import { ErrorBoundary } from './components/ErrorBoundary';

import { Dashboard } from './pages/Dashboard/Dashboard';
import { Products } from './pages/Products/Products';
import { Sales } from './pages/Sales/Sales';
import { POS } from './pages/POS/POS';
import { Damages } from './pages/Damages/Damages';

// Admin Layout with sidebar
const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();

  const navItems = [
    { path: '/admin', label: 'Dashboard', icon: '📊' },
    { path: '/admin/products', label: 'Products & Inventory', icon: '📦' },
    { path: '/admin/sales', label: 'Sales', icon: '💰' },
    { path: '/admin/damages', label: 'Damages', icon: '⚠️' },
  ];

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-72 bg-gray-800 text-white shadow-xl">
        <div className="p-8 border-b border-gray-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
              <span className="text-xl">💎</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">POS Pro</h1>
              <p className="text-xs text-gray-400 font-medium">Admin Panel</p>
            </div>
          </div>
        </div>
        <nav className="mt-8 px-4">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`sidebar-link rounded-xl mb-2 ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                }`}
              >
                <span className="text-2xl">{item.icon}</span>
                <span className="font-semibold text-sm tracking-wide">{item.label}</span>
              </Link>
            );
          })}
          <Link
            to="/cashier"
            className="sidebar-link rounded-xl mb-2 text-gray-300 hover:bg-gray-700 hover:text-white border-t border-gray-700 mt-4 pt-4"
          >
            <span className="text-2xl">🛒</span>
            <span className="font-semibold text-sm tracking-wide">Switch to Cashier</span>
          </Link>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-gray-50">
        <div className="min-h-full">
          {children}
        </div>
      </main>
    </div>
  );
};

// Cashier Layout without sidebar
const CashierLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Top Bar */}
      <header className="bg-gray-800 text-white shadow-lg">
        <div className="px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
              <span className="text-xl">💎</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold">POS Pro</h1>
              <p className="text-xs text-gray-400 font-medium">Cashier Terminal</p>
            </div>
          </div>
          <Link
            to="/admin"
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm font-medium transition-colors"
          >
            🔧 Admin Panel
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
};

function App() {
  console.log('App component rendering...');
  
  return (
    <ErrorBoundary>
    <Router>
      <ProductProvider>
        <InventoryProvider>
          <SalesProvider>
            <OrderProvider>
              <DamageProvider>
                <Routes>
                {/* Cashier Route - POS Only */}
                <Route path="/cashier" element={
                  <CashierLayout>
                    <POS />
                  </CashierLayout>
                } />

                {/* Admin Routes - With Sidebar */}
                <Route path="/admin" element={
                  <AdminLayout>
                    <Dashboard />
                  </AdminLayout>
                } />
                <Route path="/admin/products" element={
                  <AdminLayout>
                    <Products />
                  </AdminLayout>
                } />
                <Route path="/admin/sales" element={
                  <AdminLayout>
                    <Sales />
                  </AdminLayout>
                } />
                <Route path="/admin/damages" element={
                  <AdminLayout>
                    <Damages />
                  </AdminLayout>
                } />

                {/* Default redirect to cashier */}
                <Route path="/" element={<Navigate to="/cashier" replace />} />
              </Routes>
            </DamageProvider>
          </OrderProvider>
        </SalesProvider>
      </InventoryProvider>
    </ProductProvider>
    </Router>
    </ErrorBoundary>
  );
}

export default App;
