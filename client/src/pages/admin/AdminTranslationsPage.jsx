import { useState, useEffect, useMemo } from 'react';
import { Card } from '../../components/ui/Card';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { InputField } from '../../components/ui/InputField';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { translationsApi } from '../../api/endpoints';

export default function AdminTranslationsPage() {
  const { showToast } = useToast();
  const { reloadTranslations } = useLanguage();

  const [loading, setLoading] = useState(true);
  const [languages, setLanguages] = useState([]);
  const [stats, setStats] = useState({});
  const [rows, setRows] = useState([]);
  const [totalKeys, setTotalKeys] = useState(0);

  // Search & Filter
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Add Language Modal
  const [showAddLangModal, setShowAddLangModal] = useState(false);
  const [newLangCode, setNewLangCode] = useState('');
  const [newLangLabel, setNewLangLabel] = useState('');
  const [addingLang, setAddingLang] = useState(false);

  // Edit Key Modal
  const [editingRow, setEditingRow] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [savingKey, setSavingKey] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const res = await translationsApi.getAdminTable();
      if (res.data?.success) {
        setLanguages(res.data.languages || []);
        setStats(res.data.stats || {});
        setRows(res.data.rows || []);
        setTotalKeys(res.data.totalKeys || 0);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load translation table from database', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const categories = useMemo(() => {
    const set = new Set();
    rows.forEach((r) => {
      if (r.category) set.add(r.category);
    });
    return Array.from(set).sort();
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (selectedCategory !== 'ALL' && r.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      if (r.key && r.key.toLowerCase().includes(q)) return true;
      if (r.category && r.category.toLowerCase().includes(q)) return true;
      // Search in all language column values
      return languages.some((l) => {
        const val = r[l.code];
        return val && String(val).toLowerCase().includes(q);
      });
    });
  }, [rows, search, selectedCategory, languages]);

  async function handleAddLanguage(e) {
    e.preventDefault();
    const code = newLangCode.trim().toLowerCase();
    const label = newLangLabel.trim();

    if (!code) {
      showToast('Please enter a language code (e.g. hi, kn, mr)', 'warning');
      return;
    }

    setAddingLang(true);
    try {
      const res = await translationsApi.addLanguage({ code, label });
      showToast(res.data?.message || `Column '${code}' added to database!`, 'success');
      setShowAddLangModal(false);
      setNewLangCode('');
      setNewLangLabel('');
      await loadData();
      await reloadTranslations();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add language column to database', 'error');
    } finally {
      setAddingLang(false);
    }
  }

  function openEditModal(row) {
    setEditingRow(row);
    const formVals = { category: row.category || 'general' };
    languages.forEach((l) => {
      formVals[l.code] = row[l.code] ?? '';
    });
    setEditForm(formVals);
  }

  async function handleSaveKey(e) {
    e.preventDefault();
    if (!editingRow) return;

    setSavingKey(true);
    try {
      await translationsApi.updateKey(editingRow.key, editForm);
      showToast(`Key '${editingRow.key}' updated in database`, 'success');
      setEditingRow(null);
      await loadData();
      await reloadTranslations();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update translation in database', 'error');
    } finally {
      setSavingKey(false);
    }
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '16px 0' }}>
      {/* Page Header */}
      <div className="page-title-row flex-between" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: '0 0 6px', fontSize: 24 }}>Database Translations & Languages</h1>
          <p className="muted" style={{ margin: 0 }}>
            Translations live in MySQL in the <code>translations</code> table. Each language is a dedicated column.
            Adding a column scales the application to support a new language instantly.
          </p>
        </div>
        <PrimaryButton onClick={() => setShowAddLangModal(true)}>
          + Add New Language Column
        </PrimaryButton>
      </div>

      {/* Overview Cards */}
      <div className="card-grid cols-3" style={{ marginBottom: 24 }}>
        <Card className="stat-card">
          <span className="muted">Database Language Columns</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {languages.map((l) => (
              <span key={l.code} className="badge badge-success" style={{ fontSize: 13, padding: '4px 8px' }}>
                {l.label} (<code>{l.code}</code>)
              </span>
            ))}
          </div>
          <span style={{ fontSize: 12, color: '#64748b', marginTop: 8 }}>
            Auto-detected dynamically from MySQL schema
          </span>
        </Card>

        <Card className="stat-card">
          <span className="muted">Total Translation Keys</span>
          <span className="stat-value" style={{ fontSize: 28, color: '#047857' }}>
            {totalKeys}
          </span>
          <span style={{ fontSize: 12, color: '#64748b' }}>
            Across navigation, forms, nutrition & ingredients
          </span>
        </Card>

        <Card className="stat-card">
          <span className="muted">Language Coverage</span>
          <div style={{ fontSize: 13, marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {languages.map((l) => {
              const s = stats[l.code];
              return (
                <div key={l.code} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{l.label} (<code>{l.code}</code>):</span>
                  <strong>{s ? `${s.translated} / ${s.total} (${s.percent}%)` : '—'}</strong>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* SQL Architecture Tip */}
      <div
        style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: 8,
          padding: '12px 16px',
          marginBottom: 20,
          fontSize: 13,
          color: '#334155',
        }}
      >
        <strong>Scalability Tip:</strong> You can add a new language either by clicking <em>+ Add New Language Column</em> above or by executing SQL in MySQL directly:
        <code style={{ display: 'block', background: '#0f172a', color: '#38bdf8', padding: '8px 12px', borderRadius: 4, marginTop: 6, overflowX: 'auto' }}>
          ALTER TABLE translations ADD COLUMN hi TEXT;{'\n'}
          UPDATE translations SET hi = 'हिन्दी' WHERE `key` = '_meta_language_name';
        </code>
        The system automatically scans the database columns on request and exposes the new language in the UI without restarting the server or frontend!
      </div>

      {/* Filters & Search */}
      <Card style={{ marginBottom: 20, padding: 16 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: '1 1 260px' }}>
            <input
              type="text"
              className="input-field"
              placeholder="Search keys, English or translated text..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ minWidth: 180 }}>
            <select
              className="input-field"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{ width: '100%' }}
            >
              <option value="ALL">All Categories ({totalKeys})</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div style={{ marginLeft: 'auto', fontSize: 13, color: '#64748b' }}>
            Showing <strong>{filteredRows.length}</strong> of {totalKeys} keys
          </div>
        </div>
      </Card>

      {/* Translation Keys Table */}
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="crop-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px', width: 220 }}>Key</th>
                <th style={{ padding: '10px 12px', width: 120 }}>Category</th>
                {languages.map((l) => (
                  <th key={l.code} style={{ padding: '10px 12px' }}>
                    {l.label} <span style={{ color: '#94a3b8', fontWeight: 'normal' }}>({l.code})</span>
                  </th>
                ))}
                <th style={{ padding: '10px 12px', width: 80, textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3 + languages.length} style={{ textAlign: 'center', padding: 32, color: '#64748b' }}>
                    Loading database translations...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={3 + languages.length} style={{ textAlign: 'center', padding: 32, color: '#64748b' }}>
                    No translation keys match your filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((r) => (
                  <tr key={r.key} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 12px', fontFamily: 'monospace', fontWeight: 600, color: '#0f172a' }}>
                      {r.key}
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <span className="badge badge-secondary" style={{ fontSize: 11 }}>
                        {r.category || 'general'}
                      </span>
                    </td>
                    {languages.map((l) => (
                      <td key={l.code} style={{ padding: '10px 12px', maxWidth: 240, wordBreak: 'break-word' }}>
                        {r[l.code] ? (
                          <span>{r[l.code]}</span>
                        ) : (
                          <span style={{ color: '#cbd5e1', fontStyle: 'italic' }}>— missing —</span>
                        )}
                      </td>
                    ))}
                    <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEditModal(r)}
                        style={{ padding: '3px 8px', fontSize: 12 }}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add Language Column Modal */}
      {showAddLangModal && (
        <Modal
          title="Add New Language Column in Database"
          onClose={() => setShowAddLangModal(false)}
        >
          <form onSubmit={handleAddLanguage}>
            <p className="muted" style={{ fontSize: 13, marginTop: 0 }}>
              This will execute an <code>ALTER TABLE translations ADD COLUMN &lt;code&gt; TEXT</code> in MySQL.
              The new language will be immediately available across the whole application.
            </p>

            <InputField
              label="Language Code (2-5 letters)"
              name="langCode"
              placeholder="e.g. hi, kn, ta, mr, gu"
              value={newLangCode}
              onChange={(e) => setNewLangCode(e.target.value)}
              required
            />

            <InputField
              label="Display Name (Native / English)"
              name="langLabel"
              placeholder="e.g. हिन्दी, ಕನ್ನಡ, தமிழ், Marathi"
              value={newLangLabel}
              onChange={(e) => setNewLangLabel(e.target.value)}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
              <SecondaryButton type="button" onClick={() => setShowAddLangModal(false)}>
                Cancel
              </SecondaryButton>
              <PrimaryButton type="submit" disabled={addingLang}>
                {addingLang ? 'Adding DB Column...' : 'Add Language Column'}
              </PrimaryButton>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Key Modal */}
      {editingRow && (
        <Modal
          title={`Edit Translation: ${editingRow.key}`}
          onClose={() => setEditingRow(null)}
        >
          <form onSubmit={handleSaveKey}>
            <InputField
              label="Category"
              name="category"
              value={editForm.category || ''}
              onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value }))}
            />

            {languages.map((l) => (
              <div key={l.code} style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, marginBottom: 4 }}>
                  {l.label} (<code>{l.code}</code>)
                </label>
                <textarea
                  className="input-field"
                  rows={2}
                  value={editForm[l.code] || ''}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, [l.code]: e.target.value }))
                  }
                  style={{ width: '100%', resize: 'vertical' }}
                />
              </div>
            ))}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
              <SecondaryButton type="button" onClick={() => setEditingRow(null)}>
                Cancel
              </SecondaryButton>
              <PrimaryButton type="submit" disabled={savingKey}>
                {savingKey ? 'Saving to Database...' : 'Save Translations'}
              </PrimaryButton>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
