import React, { useState } from 'react';
import { useDamages } from '../../context/DamageContext';
import { useProducts } from '../../context/ProductContext';
import { useInventory } from '../../context/InventoryContext';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { Select } from '../../components/Select';
import { Modal } from '../../components/Modal';
import { DataTable } from '../../components/DataTable';
import { showSuccessAlert, showErrorAlert, showConfirmDialog } from '../../utils/alerts';

export const Damages: React.FC = () => {
  const { damages, addDamage, deleteDamage } = useDamages();
  const { products } = useProducts();
  const { inventory, updateStock } = useInventory();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    productId: 0,
    quantity: '',
    reason: '',
    reportedBy: '',
    notes: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.productId || !formData.quantity || !formData.reason || !formData.reportedBy) {
      showErrorAlert('Please fill in all required fields');
      return;
    }

    const product = products.find(p => p.id === formData.productId);
    if (!product) {
      showErrorAlert('Product not found');
      return;
    }

    const inventoryItem = inventory.find(i => i.product_id === formData.productId);
    if (!inventoryItem || inventoryItem.quantity < parseInt(formData.quantity)) {
      showErrorAlert('Insufficient inventory for this damage report');
      return;
    }

    addDamage({
      productId: formData.productId,
      productName: product.name,
      quantity: parseInt(formData.quantity),
      reason: formData.reason,
      reportedBy: formData.reportedBy,
      status: 'approved',
      notes: formData.notes,
    });

    // Immediately deduct from inventory
    updateStock(formData.productId, -parseInt(formData.quantity));

    showSuccessAlert('Damage report created and inventory updated!');
    setIsModalOpen(false);
    setFormData({
      productId: 0,
      quantity: '',
      reason: '',
      reportedBy: '',
      notes: '',
    });
  };

  const handleDelete = async (id: number) => {
    const result = await showConfirmDialog(
      'Delete Damage Report?',
      'This action cannot be undone'
    );

    if (result.isConfirmed) {
      deleteDamage(id);
      showSuccessAlert('Damage report deleted');
    }
  };

  const columns = [
    {
      header: 'Date',
      accessorKey: 'createdAt',
      cell: (info: any) => new Date(info.getValue()).toLocaleDateString(),
    },
    {
      header: 'Product',
      accessorKey: 'productName',
    },
    {
      header: 'Quantity',
      accessorKey: 'quantity',
    },
    {
      header: 'Reason',
      accessorKey: 'reason',
    },
    {
      header: 'Reported By',
      accessorKey: 'reportedBy',
    },
    {
      header: 'Actions',
      accessorKey: 'id',
      cell: (info: any) => {
        const value = info.getValue();
        return (
          <div className="flex gap-2">
            <Button
              variant="danger"
              onClick={() => handleDelete(value)}
              className="text-sm"
            >
              Delete
            </Button>
          </div>
        );
      },
    },
  ];

  const productOptions = products.map(p => ({
    value: p.id,
    label: `${p.name} (${p.sku})`,
  }));

  const reasonOptions = [
    { value: 'expired', label: 'Expired' },
    { value: 'broken', label: 'Broken/Damaged' },
    { value: 'defective', label: 'Defective' },
    { value: 'contaminated', label: 'Contaminated' },
    { value: 'other', label: 'Other' },
  ];

  return (
    <div className="p-8">
      <Card>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Damage Reports</h1>
            <p className="text-gray-600">Track damaged or defective products</p>
          </div>
          <Button variant="primary" onClick={() => setIsModalOpen(true)}>
            Report Damage
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-6 mb-8">
          <div className="stat-card bg-red-50 border-red-200">
            <div className="text-red-600 text-sm font-medium mb-1">Total Damages</div>
            <div className="text-3xl font-bold text-gray-800">
              {damages.length}
            </div>
          </div>
          <div className="stat-card bg-orange-50 border-orange-200">
            <div className="text-orange-600 text-sm font-medium mb-1">Total Items Lost</div>
            <div className="text-3xl font-bold text-gray-800">
              {damages.reduce((sum, d) => sum + d.quantity, 0)}
            </div>
          </div>
        </div>

        <DataTable columns={columns} data={damages} />
      </Card>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Report Damaged Product"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Product"
            options={productOptions}
            value={formData.productId.toString()}
            onChange={(e) => setFormData({ ...formData, productId: parseInt(e.target.value) || 0 })}
            required
          />

          <Input
            label="Quantity"
            type="number"
            min="1"
            value={formData.quantity}
            onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
            required
          />

          <Select
            label="Reason"
            options={reasonOptions}
            value={formData.reason}
            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            required
          />

          <Input
            label="Reported By"
            type="text"
            value={formData.reportedBy}
            onChange={(e) => setFormData({ ...formData, reportedBy: e.target.value })}
            placeholder="Employee name or ID"
            required
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Additional Notes
            </label>
            <textarea
              className="input w-full"
              rows={3}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Optional additional information..."
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="submit" variant="primary" className="flex-1">
              Submit Report
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsModalOpen(false)}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
