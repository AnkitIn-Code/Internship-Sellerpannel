import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { PageHeader, Panel } from '@/features/workspace/components';
import { useSettings } from '@/features/settings/useSettings';
import { saveSettings, resetSettings } from '@/features/settings/settingsStore';

export default function SettingsPage() {
  const settings = useSettings();
  const [draft, setDraft] = useState(settings);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const update = (key, value) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setNotice('');
    setError('');
  };
  const save = (event) => {
    event.preventDefault();
    try {
      saveSettings({
        ...draft,
        lowStockThreshold: Number(draft.lowStockThreshold),
        pageSize: Number(draft.pageSize),
      });
      setNotice('Settings saved.');
      setError('');
    } catch (err) {
      setError(err.message);
      setNotice('');
    }
  };
  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader
        title="Settings"
        description="Store preferences saved in this browser."
      />
      <form onSubmit={save} noValidate className="space-y-4">
        <Panel title="Store information">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Store name"
              value={draft.storeName}
              onChange={(e) => update('storeName', e.target.value)}
            />
            <Input
              label="Store email"
              type="email"
              value={draft.storeEmail}
              onChange={(e) => update('storeEmail', e.target.value)}
            />
          </div>
        </Panel>
        <Panel title="Inventory preferences">
          <div className="max-w-sm">
            <Input
              label="Low-stock threshold"
              type="number"
              min="1"
              max="1000000"
              step="1"
              value={draft.lowStockThreshold}
              onChange={(e) => update('lowStockThreshold', e.target.value)}
              hint="Positive quantities up to this threshold are low stock. Zero is always out of stock."
            />
          </div>
        </Panel>
        <Panel title="Display preferences">
          <div className="max-w-sm">
            <Select
              label="Default product table page size"
              value={draft.pageSize}
              onChange={(e) => update('pageSize', e.target.value)}
              options={[25, 50, 100].map((n) => ({
                value: n,
                label: n + ' rows',
              }))}
            />
          </div>
          <p className="mt-3 text-[12px] text-ink-secondary">
            All monetary values use Indian rupees (INR). Imported prices use a fixed demo scale.
            Explicit page-size URL selections take precedence over this default.
          </p>
        </Panel>
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-green-700">
            {notice}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Save Changes</Button>
          <Button
            variant="secondary"
            onClick={() => {
              try {
                setDraft(resetSettings());
                setNotice('Defaults restored.');
                setError('');
              } catch (err) {
                setError(err.message);
              }
            }}
          >
            Reset to Defaults
          </Button>
        </div>
      </form>
    </div>
  );
}
