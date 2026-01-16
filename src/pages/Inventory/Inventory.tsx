import React, { useState, useMemo } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import type { Inventory } from '../../types';
import { useInventory } from '../../context/InventoryContext';
import { useProducts } from '../../context/ProductContext';
import { DataTable } from '../../components/DataTable';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Modal } from '../../components/Modal';
import { Input } from '../../components/Input';
import { Select } from '../../components/Select';
import { showSuccessAlert, showErrorAlert, showDeleteConfirm } from '../../utils/alerts';

export const InventoryPage: React.FC = () => {
  const { inventory, addInventoryItem, updateInventoryItem, deleteInventoryItem, updateStock } = useInventory();
  const { products, getProductById } = useProducts();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isStockModal, setIsStockModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Inventory | null>(null);
  const [selectedItem, setSelectedItem] = useState<Inventory | null>(null);
  const [formData, setFormData] = useState({
    product_id: '',
    quantity: '',
    minimum_stock: '',
  });
  const [stockAdjustment, setStockAdjustment] = useState('');

  const inventoryWithProducts = useMemo(() => {
    return inventory.map(item => ({
      ...item,
      product: getProductById(item.product_id),
    }));
  }, [inventory, products]);

  const columns: ColumnDef<Inventory & { product?: any }>[] = [
    {
      accessorKey: 'product.name',
      header: 'Product',
      cell: ({ row }) => row.original.product?.name || 'Unknown',
    },
    {
      accessorKey: 'product.sku',
      header: 'SKU',
      cell: ({ row }) => row.original.product?.sku || 'N/A',
    },
    {
      accessorKey: 'quantity',
      header: 'Quantity',
      cell: ({ row }) => {
        const quantity = row.original.quantity;
        const minLevel = row.original.minimum_stock;
        const color = quantity <= minLevel ? 'text-red-600 font-bold' : 'text-gray-900';
        return <span className={color}>{quantity}</span>;
      },
    },
    {
      accessorKey: 'minimum_stock',
      header: 'Min Stock',
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const quantity = row.original.quantity;
        const minLevel = row.original.minimum_stock;
        if (quantity === 0) {
          return <span className="badge badge-danger">Out of Stock</span>;
        } else if (quantity <= minLevel) {
          return <span className="badge badge-warning">Low Stock</span>;
        }
        return <span className="badge badge-success">In Stock</span>;
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-2">
          <Button
            variant="success"
            onClick={(e) => {
              e.stopPropagation();
              handleStockAdjustment(row.original);
            }}
          >
            Adjust
          </Button>
          <Button
            variant="primary"
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(row.original);
            }}
          >
            Edit
          </Button>
          <Button
            variant="danger"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(row.original);
            }}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  const resetForm = () => {
    setFormData({
      product_id: '',
      quantity: '',
      minimum_stock: '',
    });
    setEditingItem(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.product_id || !formData.quantity || !formData.minimum_stock) {
      showErrorAlert('Please fill in all required fields');
      return;
    }

    const itemData = {
      product_id: parseInt(formData.product_id),
      quantity: parseInt(formData.quantity),
      minimum_stock: parseInt(formData.minimum_stock),
    };

    if (editingItem) {
      updateInventoryItem(editingItem.id, itemData);
      showSuccessAlert('Inventory updated successfully!');
    } else {
      // Check if product already exists in inventory
      const existing = inventory.find(item => item.product_id === parseInt(formData.product_id));
      if (existing) {
        showErrorAlert('This product is already in inventory. Use Adjust Stock instead.');
        return;
      }
      addInventoryItem(itemData);
      showSuccessAlert('Inventory item added successfully!');
    }

    setIsModalOpen(false);
    resetForm();
  };

  const handleStockAdjustment = (item: Inventory) => {
    setSelectedItem(item);
    setStockAdjustment('');
    setIsStockModal(true);
  };

  const handleStockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !stockAdjustment) return;

    const adjustment = parseInt(stockAdjustment);
    updateStock(selectedItem.product_id, adjustment);
    
    showSuccessAlert(`Stock ${adjustment > 0 ? 'increased' : 'decreased'} by ${Math.abs(adjustment)}`);
    setIsStockModal(false);
    setSelectedItem(null);
    setStockAdjustment('');
  };

  const handleEdit = (item: Inventory) => {
    setEditingItem(item);
    setFormData({
      product_id: item.product_id.toString(),
      quantity: item.quantity.toString(),
      minimum_stock: item.minimum_stock.toString(),
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (item: Inventory) => {
    const product = getProductById(item.product_id);
    const result = await showDeleteConfirm(product?.name || 'this item');
    if (result.isConfirmed) {
      deleteInventoryItem(item.id);
      showSuccessAlert('Inventory item deleted successfully!');
    }
  };

  const handleOpenModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const productOptions = products.map(p => ({ value: p.id, label: `${p.name} (${p.sku})` }));

  return (
    <div className="p-6">
      <Card>
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Inventory Management</h1>
          <Button variant="primary" onClick={handleOpenModal}>
            Add Inventory Item
          </Button>
        </div>

        <DataTable data={inventoryWithProducts} columns={columns} />
      </Card>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          resetForm();
        }}
        title={editingItem ? 'Edit Inventory Item' : 'Add Inventory Item'}
        size="lg"
      >
        <form onSubmit={handleSubmit}>
          <Select
            label="Product *"
            options={productOptions}
            value={formData.product_id}
            onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
            disabled={!!editingItem}
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Initial Quantity *"
              type="number"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              disabled={!!editingItem}
              required
            />
            <Input
              label="Min Stock Level *"
              type="number"
              value={formData.minimum_stock}
              onChange={(e) => setFormData({ ...formData, minimum_stock: e.target.value })}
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
              {editingItem ? 'Update' : 'Add'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Stock Adjustment Modal */}
      <Modal
        isOpen={isStockModal}
        onClose={() => {
          setIsStockModal(false);
          setSelectedItem(null);
          setStockAdjustment('');
        }}
        title="Adjust Stock"
        size="md"
      >
        {selectedItem && (
          <form onSubmit={handleStockSubmit}>
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">
                Product: <strong>{getProductById(selectedItem.product_id)?.name}</strong>
              </p>
              <p className="text-sm text-gray-600 mb-4">
                Current Stock: <strong>{selectedItem.quantity}</strong>
              </p>
            </div>
            <Input
              label="Adjustment (use negative for decrease) *"
              type="number"
              value={stockAdjustment}
              onChange={(e) => setStockAdjustment(e.target.value)}
              placeholder="e.g., 10 or -5"
              required
            />
            <div className="flex justify-end gap-2 mt-6">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setIsStockModal(false);
                  setSelectedItem(null);
                  setStockAdjustment('');
                }}
              >
                Cancel
              </Button>
              <Button type="submit" variant="success">
                Update Stock
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
