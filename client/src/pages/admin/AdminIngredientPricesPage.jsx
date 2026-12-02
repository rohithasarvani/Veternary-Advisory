import { useEffect, useState, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { InputField } from '../../components/ui/InputField';
import { SelectDropdown } from '../../components/ui/SelectDropdown';
import { PrimaryButton } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { NetworkError, Skeleton } from '../../components/ui/NetworkError';
import { ingredientsApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { INDIAN_STATES, getErrorMessage } from '../../utils/constants';
import { BulkUploadPricesModal } from './BulkUploadPricesModal';

export default function AdminIngredientPricesPage() {
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [ingredients, setIngredients] = useState(null);
  const [selectedId, setSelectedId] = useState(routeId ? String(routeId) : null);
  const [ingredient, setIngredient] = useState(null);
  const [prices, setPrices] = useState(null);
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [error, setError] = useState(false);
  const [form, setForm] = useState({ state: '', district: '', price_per_kg: '' });
  const [saving, setSaving] = useState(false);
  const [directorySearch, setDirectorySearch] = useState('');
  const [showBulkModal, setShowBulkModal] = useState(false);

  // 1. Initial load of all active ingredients with default prices
  async function loadCatalog() {
    setError(false);
    try {
      const { data } = await ingredientsApi.catalog({});
      const list = Array.isArray(data) ? data : [];
      setIngredients(list);

      // Determine active target ingredient ID
      const initialId = routeId ? String(routeId) : (list.length > 0 ? String(list[0].id) : null);
      if (initialId) {
        setSelectedId(initialId);
      }
    } catch {
      setError(true);
    }
  }

  // 2. Load prices for the currently selected ingredient
  async function loadSelectedPrices(targetId) {
    if (!targetId) return;
    setLoadingPrices(true);
    try {
      const [ingRes, pricesRes] = await Promise.all([
        ingredientsApi.get(targetId),
        ingredientsApi.prices(targetId),
      ]);
      setIngredient(ingRes.data);
      setPrices(pricesRes.data || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load prices for ingredient.'), 'error');
    } finally {
      setLoadingPrices(false);
    }
  }

  useEffect(() => {
    loadCatalog();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When selectedId changes, load its prices and sync route
  useEffect(() => {
    if (selectedId) {
      loadSelectedPrices(selectedId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // When route param changes externally, sync selectedId
  useEffect(() => {
    if (routeId && String(routeId) !== String(selectedId)) {
      setSelectedId(String(routeId));
    }
  }, [routeId, selectedId]);

  function handleIngredientSelect(newId) {
    const stringId = String(newId);
    setSelectedId(stringId);
    navigate(`/admin/ingredients/${stringId}/prices`, { replace: true });
    // Scroll smoothly to the price configuration card
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selectedId) return;
    if (!form.state || !form.price_per_kg || Number(form.price_per_kg) <= 0) {
      showToast('Please select a state and enter a positive price.', 'error');
      return;
    }
    setSaving(true);
    try {
      await ingredientsApi.upsertPrice(selectedId, {
        state: form.state,
        district: form.district || undefined,
        price_per_kg: Number(form.price_per_kg),
      });
      showToast(
        `Price updated for ${ingredient?.name || 'ingredient'} (${form.state}${form.district ? ' / ' + form.district : ''}).`,
        'success'
      );
      setForm({ state: '', district: '', price_per_kg: '' });
      await Promise.all([loadSelectedPrices(selectedId), loadCatalog()]);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  }

  // Filtered ingredients for the full directory table
  const filteredDirectory = useMemo(() => {
    if (!ingredients) return [];
    if (!directorySearch.trim()) return ingredients;
    const q = directorySearch.toLowerCase();
    return ingredients.filter(
      (ing) =>
        ing.name.toLowerCase().includes(q) ||
        ing.category.toLowerCase().includes(q)
    );
  }, [ingredients, directorySearch]);

  const ingredientOptions = useMemo(() => {
    if (!ingredients) return [];
    return ingredients.map((ing) => ({
      value: String(ing.id),
      label: `${ing.name} (${ing.category.replace(/_/g, ' ')})`,
    }));
  }, [ingredients]);

  if (error) return <NetworkError onRetry={loadCatalog} />;

  return (
    <div>
      {/* Top Header */}
      <div className="page-title-row flex-between" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ marginBottom: 6 }}>
            <Link to="/admin/ingredients" className="muted" style={{ fontSize: 13, textDecoration: 'none' }}>
              ← Back to Ingredient Catalog
            </Link>
          </div>
          <h1 style={{ margin: '0 0 4px' }}>Regional Market Price Master</h1>
          <p className="muted" style={{ margin: 0 }}>
            Configure default market prices per kg across Indian states and districts for any livestock feed ingredient.
          </p>
        </div>
        <div>
          <PrimaryButton
            type="button"
            onClick={() => setShowBulkModal(true)}
            style={{ padding: '10px 18px', fontSize: 14, background: '#166534', fontWeight: 600 }}
          >
            📂 Bulk Upload Prices (CSV/JSON)
          </PrimaryButton>
        </div>
      </div>

      {/* Main Configuration Card for Selected Ingredient */}
      <Card style={{ marginBottom: 24, marginTop: 16 }}>
        <div style={{ marginBottom: 18 }}>
          <h3 style={{ margin: '0 0 6px' }}>Configure Prices for Feed Ingredient</h3>
          <p className="muted" style={{ fontSize: 13, margin: 0 }}>
            Select any ingredient below to set or update state and district specific pricing.
          </p>
        </div>

        {/* Searchable Ingredient Selector Dropdown */}
        <div style={{ maxWidth: 540, marginBottom: 20 }}>
          <SelectDropdown
            label="Select Feed Ingredient"
            options={ingredientOptions}
            value={selectedId}
            onChange={handleIngredientSelect}
            searchable={true}
            placeholder="Search and choose ingredient..."
          />
        </div>

        {/* Active Ingredient Details Banner */}
        {ingredient && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 16px',
              background: '#f8fafc',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              marginBottom: 20,
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div>
              <span className="muted" style={{ marginRight: 8, fontSize: 13 }}>Current Ingredient:</span>
              <strong style={{ fontSize: 16, color: '#166534' }}>{ingredient.name}</strong>
              <span style={{ marginLeft: 10 }}>
                <Badge type="vet_expert">{ingredient.category.replace(/_/g, ' ')}</Badge>
              </span>
            </div>
            <div style={{ fontSize: 13 }}>
              <span className="muted">National Baseline: </span>
              <strong className="mono" style={{ color: '#1b5e20' }}>
                ₹{Number(ingredient.default_price_per_kg || prices?.[0]?.price_per_kg || 5).toFixed(2)}/kg
              </strong>
            </div>
          </div>
        )}

        {/* Add / Update Regional Price Form */}
        <div style={{ maxWidth: 540, marginBottom: 24 }}>
          <h4 style={{ margin: '0 0 12px', fontSize: 14 }}>Add or Override State / District Rate</h4>
          <form onSubmit={handleSubmit} noValidate>
            <div className="row-2col">
              <SelectDropdown
                label="State"
                options={INDIAN_STATES}
                value={form.state}
                onChange={(v) => setForm((f) => ({ ...f, state: v }))}
                placeholder="Choose State…"
              />
              <InputField
                label="District (optional)"
                placeholder="Leave blank for entire state"
                value={form.district}
                onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
              />
            </div>
            <InputField
              label="Price per unit (₹ / kg)"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="e.g. 18.50"
              value={form.price_per_kg}
              onChange={(e) => setForm((f) => ({ ...f, price_per_kg: e.target.value }))}
              required
            />
            <div style={{ marginTop: 14 }}>
              <PrimaryButton type="submit" loading={saving} disabled={saving || !form.state || !form.price_per_kg}>
                Save Regional Price
              </PrimaryButton>
            </div>
          </form>
        </div>

        {/* Existing Prices Table for Selected Ingredient */}
        <div>
          <h4 style={{ margin: '0 0 10px', fontSize: 14 }}>
            Configured Regional Rates for {ingredient?.name || 'Selected Ingredient'}
          </h4>
          {loadingPrices ? (
            <Skeleton height={60} />
          ) : (
            <DataTable
              columns={[
                { key: 'state', label: 'State', sortable: true, render: (r) => r.state || 'National (All States)' },
                { key: 'district', label: 'District', render: (r) => r.district || '—' },
                {
                  key: 'price_per_kg',
                  label: 'Price per kg',
                  render: (r) => <span className="mono" style={{ fontWeight: 600 }}>₹{Number(r.price_per_kg).toFixed(2)}</span>,
                },
                { key: 'effective_date', label: 'Effective Date' },
              ]}
              rows={prices || []}
              pageSize={5}
            />
          )}
        </div>
      </Card>

      {/* Full 30-Ingredient Master Directory Overview */}
      <Card>
        <div className="page-title-row flex-between" style={{ marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3 style={{ margin: '0 0 4px' }}>All Feed Ingredients Price Directory</h3>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              View and switch between all active feed ingredients to manage regional prices.
            </p>
          </div>
          <div style={{ width: 260 }}>
            <InputField
              placeholder="Search ingredients..."
              value={directorySearch}
              onChange={(e) => setDirectorySearch(e.target.value)}
            />
          </div>
        </div>

        {ingredients === null ? (
          <Skeleton height={120} />
        ) : (
          <DataTable
            columns={[
              {
                key: 'name',
                label: 'Ingredient Name',
                sortable: true,
                render: (r) => (
                  <div>
                    <strong>{r.name}</strong>
                    {String(r.id) === String(selectedId) && (
                      <span className="badge badge-admin" style={{ marginLeft: 8, fontSize: 10, padding: '2px 5px' }}>
                        SELECTED
                      </span>
                    )}
                  </div>
                ),
              },
              {
                key: 'category',
                label: 'Category',
                render: (r) => <Badge type="vet_expert">{r.category.replace(/_/g, ' ')}</Badge>,
              },
              {
                key: 'default_price_per_kg',
                label: 'Default Price (₹/kg)',
                sortable: true,
                render: (r) => (
                  <span className="mono" style={{ fontWeight: 600, color: '#166534' }}>
                    ₹{Number(r.default_price_per_kg || 0).toFixed(2)}
                  </span>
                ),
              },
              {
                key: 'dry_matter_pct',
                label: 'DM %',
                render: (r) => <span className="mono">{r.dry_matter_pct}%</span>,
              },
              {
                key: 'actions',
                label: 'Action',
                render: (r) => (
                  <PrimaryButton
                    type="button"
                    onClick={() => handleIngredientSelect(r.id)}
                    style={{ padding: '6px 12px', fontSize: 12 }}
                  >
                    Configure Prices →
                  </PrimaryButton>
                ),
              },
            ]}
            rows={filteredDirectory}
            pageSize={10}
            renderMobileCard={(r) => (
              <Card>
                <div className="flex-between">
                  <strong>{r.name}</strong>
                  <span className="mono" style={{ fontWeight: 600, color: '#166534' }}>
                    ₹{Number(r.default_price_per_kg || 0).toFixed(2)}
                  </span>
                </div>
                <p className="muted" style={{ margin: '4px 0 10px' }}>{r.category}</p>
                <PrimaryButton
                  type="button"
                  onClick={() => handleIngredientSelect(r.id)}
                  style={{ width: '100%', padding: '6px 12px', fontSize: 12 }}
                >
                  Configure Prices →
                </PrimaryButton>
              </Card>
            )}
          />
        )}
      </Card>

      {showBulkModal && (
        <BulkUploadPricesModal
          onClose={() => setShowBulkModal(false)}
          onSuccess={() => {
            loadCatalog();
            if (selectedId) loadSelectedPrices(selectedId);
          }}
        />
      )}
    </div>
  );
}
