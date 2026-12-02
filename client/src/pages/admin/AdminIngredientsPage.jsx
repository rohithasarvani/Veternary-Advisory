import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { DataTable } from '../../components/ui/DataTable';
import { Modal } from '../../components/ui/Modal';
import { PrimaryButton, SecondaryButton, DangerButton, TextButton } from '../../components/ui/Button';
import { NetworkError, Skeleton } from '../../components/ui/NetworkError';
import { IngredientFormModal } from './IngredientFormModal';
import { BulkUploadIngredientsModal } from './BulkUploadIngredientsModal';
import { ingredientsApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/constants';

export default function AdminIngredientsPage() {
  const { showToast } = useToast();
  const [ingredients, setIngredients] = useState(null);
  const [error, setError] = useState(false);
  const [modalMode, setModalMode] = useState(null); // 'add' | ingredient object
  const [saving, setSaving] = useState(false);
  const [toDeactivate, setToDeactivate] = useState(null);
  const [showBulkModal, setShowBulkModal] = useState(false);

  async function load() {
    setError(false);
    setIngredients(null);
    try {
      const { data } = await ingredientsApi.list({});
      setIngredients(data);
    } catch {
      setError(true);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(form) {
    setSaving(true);
    try {
      const payload = {
        ...form,
        dry_matter_pct: form.dry_matter_pct === '' || form.dry_matter_pct == null ? null : Number(form.dry_matter_pct),
        crude_protein_pct: Number(form.crude_protein_pct),
        tdn_pct: Number(form.tdn_pct),
        calcium_pct: Number(form.calcium_pct),
        phosphorus_pct: Number(form.phosphorus_pct),
        max_inclusion_pct: Number(form.max_inclusion_pct),
      };
      if (modalMode === 'add') {
        await ingredientsApi.create(payload);
        showToast('Ingredients added successfully.', 'success');
      } else {
        await ingredientsApi.update(modalMode.id, payload);
        showToast('Ingredients updated successfully.', 'success');
      }
      setModalMode(null);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate() {
    try {
      await ingredientsApi.deactivate(toDeactivate.id);
      showToast('Ingredient deactivated.', 'success');
      setToDeactivate(null);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  }

  if (error) return <NetworkError onRetry={load} />;

  return (
    <div>
      <div className="page-title-row flex-between" style={{ flexWrap: 'wrap', gap: 10 }}>
        <h1>Ingredient Management</h1>
        <div style={{ display: 'flex', gap: 10 }}>
          <SecondaryButton
            type="button"
            onClick={() => setShowBulkModal(true)}
            style={{ fontSize: 13, fontWeight: 600 }}
          >
            📂 Bulk Upload Ingredients (CSV/JSON)
          </SecondaryButton>
          <PrimaryButton onClick={() => setModalMode('add')} style={{ maxWidth: 200 }}>
            + Add Ingredient
          </PrimaryButton>
        </div>
      </div>

      {ingredients === null && (
        <Card>
          <Skeleton height={20} />
        </Card>
      )}

      {ingredients && (
        <Card>
          <DataTable
            columns={[
              { key: 'name', label: 'Name', sortable: true },
              { key: 'category', label: 'Category' },
              { key: 'crude_protein_pct', label: 'CP %' },
              { key: 'tdn_pct', label: 'TDN %' },
              { key: 'active', label: 'Status', render: (r) => <Badge type={r.active ? 'active' : 'inactive'}>{r.active ? 'Active' : 'Inactive'}</Badge> },
              {
                key: 'actions',
                label: '',
                render: (r) => (
                  <div className="card-row">
                    <TextButton type="button" onClick={() => setModalMode(r)}>
                      Edit
                    </TextButton>
                    <Link to={`/admin/ingredients/${r.id}/prices`}>Prices</Link>
                    {r.active && (
                      <TextButton type="button" onClick={() => setToDeactivate(r)} style={{ color: 'var(--error)' }}>
                        Deactivate
                      </TextButton>
                    )}
                  </div>
                ),
              },
            ]}
            rows={ingredients}
            pageSize={15}
            renderMobileCard={(r) => (
              <Card>
                <div className="flex-between">
                  <strong>{r.name}</strong>
                  <Badge type={r.active ? 'active' : 'inactive'}>{r.active ? 'Active' : 'Inactive'}</Badge>
                </div>
                <p className="muted">{r.category}</p>
                <div className="card-row">
                  <TextButton type="button" onClick={() => setModalMode(r)}>
                    Edit
                  </TextButton>
                  <Link to={`/admin/ingredients/${r.id}/prices`}>Prices</Link>
                </div>
              </Card>
            )}
          />
        </Card>
      )}

      {modalMode && (
        <IngredientFormModal initial={modalMode === 'add' ? null : modalMode} onClose={() => setModalMode(null)} onSubmit={handleSubmit} saving={saving} />
      )}

      {showBulkModal && (
        <BulkUploadIngredientsModal
          onClose={() => setShowBulkModal(false)}
          onSuccess={load}
        />
      )}

      {toDeactivate && (
        <Modal
          title={`Deactivate ${toDeactivate.name}?`}
          onClose={() => setToDeactivate(null)}
          footer={
            <>
              <SecondaryButton onClick={() => setToDeactivate(null)}>Cancel</SecondaryButton>
              <DangerButton onClick={handleDeactivate}>Deactivate</DangerButton>
            </>
          }
        >
          <p>It will be hidden from new feed plans but historical data is preserved.</p>
        </Modal>
      )}
    </div>
  );
}
