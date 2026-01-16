import React, { createContext, useContext, useState, useEffect } from 'react';
import { Inventory } from '../types';
import { inventoryAPI } from '../services/api';

interface InventoryContextType {
  inventory: Inventory[];
  loading: boolean;
  error: string | null;
  addInventoryItem: (item: Omit<Inventory, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  updateInventoryItem: (id: number, item: Partial<Inventory>) => Promise<void>;
  deleteInventoryItem: (id: number) => Promise<void>;
  updateStock: (productId: number, quantity: number) => Promise<void>;
  getInventoryByProductId: (productId: number) => Inventory | undefined;
  fetchInventory: () => Promise<void>;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export const InventoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [inventory, setInventory] = useState<Inventory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await inventoryAPI.getAll();
      setInventory(response.data);
    } catch (err: any) {
      setError(err.message);
      console.error('Failed to fetch inventory:', err);
      setInventory([]);
    } finally {
      setLoading(false);
    }
  };

  const addInventoryItem = async (itemData: Omit<Inventory, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const response = await inventoryAPI.create(itemData);
      setInventory([...inventory, response.data]);
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const updateInventoryItem = async (id: number, itemData: Partial<Inventory>) => {
    try {
      const response = await inventoryAPI.update(id, itemData);
      setInventory(inventory.map(item =>
        item.id === id ? response.data : item
      ));
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const deleteInventoryItem = async (id: number) => {
    try {
      await inventoryAPI.delete(id);
      setInventory(inventory.filter(item => item.id !== id));
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const updateStock = async (productId: number, quantity: number) => {
    try {
      const inventoryItem = inventory.find(item => item.product_id === productId);
      if (!inventoryItem) {
        throw new Error('Inventory item not found');
      }
      const newQuantity = inventoryItem.quantity + quantity;
      const response = await inventoryAPI.update(inventoryItem.id, { 
        quantity: newQuantity 
      });
      setInventory(inventory.map(item =>
        item.id === inventoryItem.id ? response.data : item
      ));
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const getInventoryByProductId = (productId: number) => {
    return inventory.find(item => item.product_id === productId);
  };

  return (
    <InventoryContext.Provider value={{
      inventory,
      loading,
      error,
      addInventoryItem,
      updateInventoryItem,
      deleteInventoryItem,
      updateStock,
      getInventoryByProductId,
      fetchInventory,
    }}>
      {children}
    </InventoryContext.Provider>
  );
};

export const useInventory = () => {
  const context = useContext(InventoryContext);
  if (!context) {
    throw new Error('useInventory must be used within an InventoryProvider');
  }
  return context;
};
