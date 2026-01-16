import React, { useState, useMemo } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { Product } from '../../types';
import { useProducts } from '../../context/ProductContext';
import { useInventory } from '../../context/InventoryContext';
import { DataTable } from '../../components/DataTable';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Modal } from '../../components/Modal';
import { Input } from '../../components/Input';
import { showSuccessAlert, showErrorAlert, showDeleteConfirm } from '../../utils/alerts';

export const Products: React.FC = () => {
  const { products, addProduct, updateProduct, deleteProduct } = useProducts();
  const { inventory, addInventoryItem, updateInventoryItem } = useInventory();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    quantity: '',
  });

  // Enrich products with inventory data
  const enrichedProducts = useMemo(() => {
    return products.map(product => {
      const inventoryItem = inventory.find(inv => inv.product_id === product.id);
      return {
        ...product,
        price: typeof product.price === 'number' ? product.price : parseFloat(String(product.price || 0)),
        quantity: inventoryItem?.quantity ?? 0,
        minimum_stock: inventoryItem?.minimum_stock ?? 0,
        inventoryId: inventoryItem?.id,
      };
    });
  }, [products, inventory]);

  const columns: ColumnDef<typeof enrichedProducts[0]>[] = [
    {
      accessorKey: 'sku',
      header: 'SKU',
    },
    {
      accessorKey: 'name',
      header: 'Product Name',
    },
    {
      accessorKey: 'price',
      header: 'Price',
      cell: ({ getValue }) => {
        const price = getValue();
        const priceNum = typeof price === 'number' ? price : parseFloat(String(price || 0));
        return `$${(isNaN(priceNum) ? 0 : priceNum).toFixed(2)}`;
      },
    },
    {
      accessorKey: 'quantity',
      header: 'Stock',
      cell: ({ row }) => (
        <span className={row.original.quantity <= row.original.minimum_stock ? 'text-red-600 font-bold' : ''}>
          {row.original.quantity}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-2">
          <button
            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(row.original);
            }}
            title="Edit"
          >
            ✏️
          </button>
          <button
            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(row.original);
            }}
            title="Delete"
          >
            🗑️
          </button>
        </div>
      ),
    },
  ];

  const resetForm = () => {
    setFormData({
      name: '',
      price: '',
      quantity: '',
    });
    setEditingProduct(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.price || !formData.quantity) {
      showErrorAlert('Please fill in all required fields');
      return;
    }

    const quantity = parseInt(formData.quantity);
    // Set default minimum stock to 10
    const minStock = 10;

    // Generate SKU: SKU-{YYYYMMDD}-{0001}
    let generatedSku = '';
    if (!editingProduct) {
      const today = new Date();
      const dateStr = today.getFullYear() + 
                     String(today.getMonth() + 1).padStart(2, '0') + 
                     String(today.getDate()).padStart(2, '0');
      const productNumber = String(products.length + 1).padStart(4, '0');
      generatedSku = `SKU-${dateStr}-${productNumber}`;
    }

    const productData = {
      name: formData.name,
      price: parseFloat(formData.price),
      sku: editingProduct ? editingProduct.sku : generatedSku,
    };

    const inventoryData = {
      quantity,
      minimum_stock: minStock,
    };

    if (editingProduct) {
      updateProduct(editingProduct.id, productData);
      
      // Update inventory
      const existingInventory = inventory.find(inv => inv.product_id === editingProduct.id);
      if (existingInventory) {
        updateInventoryItem(existingInventory.id, inventoryData);
      }
      
      showSuccessAlert('Product updated successfully!');
    } else {
      // Add product first, then add inventory
      const newProduct = await addProduct(productData);
      
      // Add inventory with product_id
      if (newProduct && newProduct.id) {
        await addInventoryItem({
          product_id: newProduct.id,
          ...inventoryData,
        });
      }
      
      showSuccessAlert('Product and inventory added successfully!');
    }

    setIsModalOpen(false);
    resetForm();
  };

  const handleEdit = (product: typeof enrichedProducts[0]) => {
    setEditingProduct(product as Product);
    setFormData({
      name: product.name,
      price: typeof product.price === 'number' ? product.price.toString() : String(product.price || ''),
      quantity: product.quantity.toString(),
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (product: Product) => {
    const result = await showDeleteConfirm(product.name);
    if (result.isConfirmed) {
      deleteProduct(product.id);
      showSuccessAlert('Product deleted successfully!');
    }
  };

  const handleOpenModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  return (
    <div className="p-8">
      <Card>
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-1">Products Management</h1>
            <p className="text-gray-600 font-medium">Manage your product catalog</p>
          </div>
          <Button variant="primary" onClick={handleOpenModal}>
            Add New Product
          </Button>
        </div>

        <DataTable data={enrichedProducts} columns={columns} />
      </Card>

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          resetForm();
        }}
        title={editingProduct ? 'Edit Product' : 'Add New Product'}
        size="lg"
      >
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Product Name *"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
            <Input
              label="Price *"
              type="number"
              step="0.01"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              required
            />
            <Input
              label="Initial Quantity *"
              type="number"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              required
            />
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setIsModalOpen(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="success">
              {editingProduct ? 'Update Product' : 'Add Product'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
