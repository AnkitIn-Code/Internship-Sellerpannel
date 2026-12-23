import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useUpdateProductMutation } from '@/features/products/hooks/useProducts';
export function StockAdjustment({ product, onClose }) {
  const [stock, setStock] = useState(String(product.stock));
  const [error, setError] = useState('');
  const mutation = useUpdateProductMutation(product.id);
  const submit = async (event) => {
    event.preventDefault();
    const quantity = Number(stock);
    if (
      stock.trim() === '' ||
      !Number.isInteger(quantity) ||
      quantity < 0 ||
      quantity > 1000000
    ) {
      setError('Enter a whole number between 0 and 1,000,000.');
      return;
    }
    try {
      await mutation.mutateAsync({ ...product, stock: quantity });
      onClose();
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      title="Adjust stock"
      description={product.name + ' · ' + product.sku}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input
          label="Available quantity"
          type="number"
          min="0"
          max="1000000"
          step="1"
          value={stock}
          error={error}
          onChange={(e) => setStock(e.target.value)}
        />
        <p className="text-[12px] text-ink-secondary">
          Set the current available quantity. Historical orders are unaffected.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={mutation.isPending}>
            Save stock
          </Button>
        </div>
      </form>
    </Modal>
  );
}
