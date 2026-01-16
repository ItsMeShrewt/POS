import React, { createContext, useContext, useState, useEffect } from 'react';
import { Sale, SaleItem } from '../types';
import { salesAPI, saleItemsAPI, apiClient, productsAPI } from '../services/api';

interface SalesContextType {
  sales: Sale[];
  loading: boolean;
  error: string | null;
  addSale: (sale: { total_amount: number; payment_method: 'cash' | 'digital'; items?: SaleItem[] }) => Promise<void>;
  updateSale: (id: number, sale: Partial<Sale>) => Promise<void>;
  deleteSale: (id: number) => Promise<void>;
  getSaleById: (id: number) => Sale | undefined;
  fetchSales: () => Promise<void>;
}

const SalesContext = createContext<SalesContextType | undefined>(undefined);

export const SalesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSales();
  }, []);

  const fetchSales = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await salesAPI.getAll();
      const salesData = response.data;
      console.log('Fetched sales:', salesData);
      
      // Fetch sale items for each sale
      const enrichedSales = await Promise.all(
        salesData.map(async (sale: Sale) => {
          try {
            // Fetch sale items for this sale
            const itemsResponse = await apiClient.get(`/sale-items?sale_id=${sale.id}`);
            const saleItems = itemsResponse.data;
            console.log(`Sale #${sale.id} items:`, saleItems);
            
            // Fetch product details for each item
            const items = await Promise.all(
              saleItems.map(async (item: any) => {
                try {
                  const productResponse = await productsAPI.getById(item.product_id);
                  const product = productResponse.data;
                  return {
                    productId: item.product_id,
                    product_id: item.product_id,
                    productName: product.name,
                    quantity: item.quantity,
                    price: parseFloat(item.price),
                    subtotal: parseFloat(item.price) * item.quantity,
                  };
                } catch (err) {
                  console.error(`Failed to fetch product ${item.product_id}:`, err);
                  return {
                    productId: item.product_id,
                    product_id: item.product_id,
                    productName: 'Unknown Product',
                    quantity: item.quantity,
                    price: parseFloat(item.price),
                    subtotal: parseFloat(item.price) * item.quantity,
                  };
                }
              })
            );
            
            console.log(`Sale #${sale.id} enriched items:`, items);
            return { ...sale, items };
          } catch (err) {
            console.error(`Failed to fetch items for sale ${sale.id}:`, err);
            return { ...sale, items: [] };
          }
        })
      );
      
      console.log('Enriched sales:', enrichedSales);
      setSales(enrichedSales);
    } catch (err: any) {
      setError(err.message);
      console.error('Failed to fetch sales:', err);
      setSales([]);
    } finally {
      setLoading(false);
    }
  };

  const addSale = async (saleData: { total_amount: number; payment_method: 'cash' | 'digital'; items?: SaleItem[] }) => {
    try {
      // Create sale
      const saleResponse = await salesAPI.create({
        total_amount: saleData.total_amount,
        payment_method: saleData.payment_method,
      });

      console.log('Sale created:', saleResponse.data);

      // Create sale items
      if (saleData.items && saleData.items.length > 0) {
        for (const item of saleData.items) {
          const createdItem = await saleItemsAPI.create({
            sale_id: saleResponse.data.id,
            product_id: item.product_id,
            quantity: item.quantity,
            price: item.price,
          });
          console.log('Sale item created:', createdItem.data);
        }
      }

      // Refresh the sales list to get the complete sale with items
      await fetchSales();
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const updateSale = async (id: number, saleData: Partial<Sale>) => {
    try {
      const response = await salesAPI.create(saleData as any);
      setSales(sales.map(sale =>
        sale.id === id ? response.data : sale
      ));
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const deleteSale = async (id: number) => {
    try {
      // Note: API doesn't have delete endpoint for sales, so just remove from state
      setSales(sales.filter(sale => sale.id !== id));
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const getSaleById = (id: number) => {
    return sales.find(sale => sale.id === id);
  };

  return (
    <SalesContext.Provider value={{ 
      sales, 
      loading,
      error,
      addSale, 
      updateSale, 
      deleteSale, 
      getSaleById,
      fetchSales,
    }}>
      {children}
    </SalesContext.Provider>
  );
};

export const useSales = () => {
  const context = useContext(SalesContext);
  if (!context) {
    throw new Error('useSales must be used within a SalesProvider');
  }
  return context;
};
