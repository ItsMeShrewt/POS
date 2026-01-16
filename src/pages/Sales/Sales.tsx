import React, { useState } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { Sale } from '../../types';
import { useSales } from '../../context/SalesContext';
import { DataTable } from '../../components/DataTable';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Modal } from '../../components/Modal';
import { Select } from '../../components/Select';
import { showDeleteConfirm, showSuccessAlert } from '../../utils/alerts';

export const Sales: React.FC = () => {
  const { sales, deleteSale } = useSales();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [timeFilter, setTimeFilter] = useState<'today' | 'week' | 'month' | 'year' | 'all'>('all');

  // Filter sales based on selected time period
  const getFilteredSales = () => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    return sales.filter(sale => {
      const saleDate = new Date(sale.created_at || '');
      
      switch (timeFilter) {
        case 'today':
          return saleDate >= startOfToday;
        case 'week':
          return saleDate >= startOfWeek;
        case 'month':
          return saleDate >= startOfMonth;
        case 'year':
          return saleDate >= startOfYear;
        case 'all':
        default:
          return true;
      }
    });
  };

  const filteredSales = getFilteredSales();

  const columns: ColumnDef<Sale>[] = [
    {
      accessorKey: 'id',
      header: 'Sale ID',
    },
    {
      accessorKey: 'created_at',
      header: 'Date',
      cell: ({ getValue }) => new Date(getValue() as Date).toLocaleString(),
    },
    {
      accessorKey: 'total_amount',
      header: 'Total',
      cell: ({ getValue }) => {
        const val = getValue();
        const num = typeof val === 'number' ? val : parseFloat(String(val || 0));
        return `$${(isNaN(num) ? 0 : num).toFixed(2)}`;
      },
    },
    {
      accessorKey: 'payment_method',
      header: 'Payment',
      cell: ({ getValue }) => {
        const method = getValue() as string;
        if (!method) return 'N/A';
        return method.charAt(0).toUpperCase() + method.slice(1);
      },
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => {
        const status = (getValue() as string) || 'completed';
        const statusColors = {
          completed: 'badge-success',
          cancelled: 'badge-danger',
        };
        return (
          <span className={`badge ${statusColors[status as keyof typeof statusColors]}`}>
            {status.toUpperCase()}
          </span>
        );
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-2">
          <Button
            variant="primary"
            onClick={(e) => {
              e.stopPropagation();
              handleViewDetails(row.original);
            }}
          >
            View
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

  const handleViewDetails = (sale: Sale) => {
    setSelectedSale(sale);
    setIsModalOpen(true);
  };

  const handleDelete = async (sale: Sale) => {
    const result = await showDeleteConfirm(`Sale #${sale.id}`);
    if (result.isConfirmed) {
      deleteSale(sale.id);
      showSuccessAlert('Sale deleted successfully!');
    }
  };

  return (
    <div className="p-6">
      <Card>
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Sales History</h1>
          <Button variant="success" onClick={() => window.location.href = '#/cashier'}>
            New Sale (POS)
          </Button>
        </div>

        {/* Time Filter Dropdown */}
        <div className="mb-6 max-w-xs">
          <Select
            label="Filter by Period"
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value as any)}
            options={[
              { value: 'today', label: 'Today' },
              { value: 'week', label: 'This Week' },
              { value: 'month', label: 'This Month' },
              { value: 'year', label: 'This Year' },
              { value: 'all', label: 'All Time' },
            ]}
          />
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600">Total Sales</p>
            <p className="text-2xl font-bold text-blue-600">{filteredSales.length}</p>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600">Completed</p>
            <p className="text-2xl font-bold text-green-600">
              {filteredSales.filter(s => s.status === 'completed').length}
            </p>
          </div>
          <div className="bg-purple-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600">Total Revenue</p>
            <p className="text-2xl font-bold text-purple-600">
              ${(filteredSales.reduce((sum, sale) => {
                const amount = typeof sale.total_amount === 'number' ? sale.total_amount : parseFloat(String(sale.total_amount || 0));
                return sum + (isNaN(amount) ? 0 : amount);
              }, 0)).toFixed(2)}
            </p>
          </div>
        </div>

        <DataTable data={filteredSales} columns={columns} />
      </Card>

      {/* Sale Details Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedSale(null);
        }}
        title={`Sale Details #${selectedSale?.id}`}
        size="lg"
      >
        {selectedSale && (
          <div>
            <div className="mb-4 pb-4 border-b">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Date</p>
                  <p className="font-medium">{new Date(selectedSale.created_at || '').toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Payment Method</p>
                  <p className="font-medium">{selectedSale.payment_method?.toUpperCase() || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Status</p>
                  <p className="font-medium">{selectedSale.status?.toUpperCase() || 'COMPLETED'}</p>
                </div>
              </div>
            </div>

            <div className="mb-4">
              <h3 className="font-bold mb-2">Items</h3>
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left">Product</th>
                    <th className="px-4 py-2 text-right">Qty</th>
                    <th className="px-4 py-2 text-right">Price</th>
                    <th className="px-4 py-2 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedSale.items?.map((item, index) => {
                    const price = typeof item.price === 'number' ? item.price : parseFloat(String(item.price || 0));
                    const subtotal = typeof item.subtotal === 'number' ? item.subtotal : parseFloat(String(item.subtotal || 0));
                    return (
                      <tr key={index} className="border-b">
                        <td className="px-4 py-2">{item.productName}</td>
                        <td className="px-4 py-2 text-right">{item.quantity}</td>
                        <td className="px-4 py-2 text-right">${(isNaN(price) ? 0 : price).toFixed(2)}</td>
                        <td className="px-4 py-2 text-right">${(isNaN(subtotal) ? 0 : subtotal).toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="border-t pt-4">
              <div className="flex justify-between mb-2">
                <span>Subtotal:</span>
                <span>${(() => {
                  const val = selectedSale.total;
                  const num = typeof val === 'number' ? val : parseFloat(String(val || 0));
                  return (isNaN(num) ? 0 : num).toFixed(2);
                })()}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span>Tax:</span>
                <span>${(() => {
                  const val = selectedSale.tax;
                  const num = typeof val === 'number' ? val : parseFloat(String(val || 0));
                  return (isNaN(num) ? 0 : num).toFixed(2);
                })()}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span>Discount:</span>
                <span>-${(() => {
                  const val = selectedSale.discount;
                  const num = typeof val === 'number' ? val : parseFloat(String(val || 0));
                  return (isNaN(num) ? 0 : num).toFixed(2);
                })()}</span>
              </div>
              <div className="flex justify-between text-xl font-bold">
                <span>Grand Total:</span>
                <span>${(() => {
                  const val = selectedSale.total_amount;
                  const num = typeof val === 'number' ? val : parseFloat(String(val || 0));
                  return (isNaN(num) ? 0 : num).toFixed(2);
                })()}</span>
              </div>
            </div>

            {selectedSale.notes && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm text-gray-600">Notes:</p>
                <p>{selectedSale.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
