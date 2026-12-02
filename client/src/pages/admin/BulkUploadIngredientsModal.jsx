import { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Button';
import { ingredientsApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/constants';

const SAMPLE_CSV = `name,category,dry_matter_pct,crude_protein_pct,tdn_pct,calcium_pct,phosphorus_pct,max_inclusion_pct
Hybrid Napier,GREEN_FODDER,20.5,9.2,56.0,0.55,0.25,45
Groundnut cake,CONCENTRATE,92.0,42.5,75.0,0.30,0.60,35
Sorghum stover,DRY_FODDER,88.5,4.5,48.0,0.35,0.12,65
Lucerne,LEGUME_GREEN_FODDER,22.0,19.5,60.0,1.40,0.30,40`;

const SAMPLE_JSON = `[
  {
    "name": "Hybrid Napier",
    "category": "GREEN_FODDER",
    "dry_matter_pct": 20.5,
    "crude_protein_pct": 9.2,
    "tdn_pct": 56.0,
    "calcium_pct": 0.55,
    "phosphorus_pct": 0.25,
    "max_inclusion_pct": 45
  },
  {
    "name": "Groundnut cake",
    "category": "CONCENTRATE",
    "dry_matter_pct": 92.0,
    "crude_protein_pct": 42.5,
    "tdn_pct": 75.0,
    "calcium_pct": 0.30,
    "phosphorus_pct": 0.60,
    "max_inclusion_pct": 35
  }
]`;

export function BulkUploadIngredientsModal({ onClose, onSuccess }) {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('file'); // 'file' | 'paste'
  const [fileName, setFileName] = useState('');
  const [fileContent, setFileContent] = useState('');
  const [fileFormat, setFileFormat] = useState('csv'); // 'csv' | 'json'
  const [loading, setLoading] = useState(false);
  const [previewRows, setPreviewRows] = useState([]);

  function parseLocalPreview(text, format) {
    try {
      const trimmed = text.trim();
      if (format === 'json' || trimmed.startsWith('{') || trimmed.startsWith('[')) {
        const parsed = JSON.parse(trimmed);
        const list = Array.isArray(parsed) ? parsed : (parsed.ingredients || []);
        return list.slice(0, 10).map((r) => ({
          name: r.name,
          category: r.category,
          dm: r.dry_matter_pct,
          cp: r.crude_protein_pct,
          tdn: r.tdn_pct,
          max: r.max_inclusion_pct,
        }));
      }
      // CSV preview
      const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) return [];
      const hasHeader = lines[0].toLowerCase().includes('name') || lines[0].toLowerCase().includes('category');
      const start = hasHeader ? 1 : 0;
      return lines.slice(start, start + 10).map((line) => {
        const parts = line.split(',').map((s) => s.trim().replace(/^["']|["']$/g, ''));
        return {
          name: parts[0] || '',
          category: parts[1] || '',
          dm: parts[2] || '',
          cp: parts[3] || '',
          tdn: parts[4] || '',
          max: parts[7] || '',
        };
      });
    } catch {
      return [];
    }
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const isJson = file.name.endsWith('.json');
    const fmt = isJson ? 'json' : 'csv';
    setFileFormat(fmt);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result || '';
      setFileContent(content);
      setPreviewRows(parseLocalPreview(content, fmt));
    };
    reader.readAsText(file);
  }

  function handlePasteChange(text) {
    setFileContent(text);
    const isJson = text.trim().startsWith('{') || text.trim().startsWith('[');
    const fmt = isJson ? 'json' : 'csv';
    setFileFormat(fmt);
    setPreviewRows(parseLocalPreview(text, fmt));
  }

  function downloadTemplate(type) {
    const content = type === 'csv' ? SAMPLE_CSV : SAMPLE_JSON;
    const mime = type === 'csv' ? 'text/csv' : 'application/json';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ingredient_upload_template.${type}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleUpload() {
    if (!fileContent.trim()) {
      showToast('Please select a file or paste ingredient data.', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await ingredientsApi.bulkUploadIngredients({
        format: fileFormat,
        content: fileContent,
      });
      const data = res.data;
      if (data.success) {
        showToast(
          `Bulk upload successful! Updated: ${data.updated}, Created: ${data.created} ingredients.`,
          'success'
        );
        if (data.errors && data.errors.length > 0) {
          showToast(`Note: ${data.errors.length} rows had errors.`, 'info');
        }
        onSuccess();
        onClose();
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Bulk ingredient upload failed.'), 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      title="📂 Bulk Upload Feed Ingredients & Nutrition (CSV / JSON)"
      onClose={onClose}
      footer={
        <>
          <SecondaryButton onClick={onClose} disabled={loading}>
            Cancel
          </SecondaryButton>
          <PrimaryButton
            onClick={handleUpload}
            loading={loading}
            disabled={loading || !fileContent.trim()}
          >
            Apply & Update Database
          </PrimaryButton>
        </>
      }
    >
      <div>
        <p className="muted" style={{ margin: '0 0 16px', fontSize: 13 }}>
          Upload nutritional profiles in bulk. Updates live database and automatically syncs with <code>server/data/vet_feed_fodder_table.json</code>!
        </p>

        {/* Tab switch */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button
            type="button"
            className={`btn ${activeTab === 'file' ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => setActiveTab('file')}
          >
            📁 Upload File (.csv, .json)
          </button>
          <button
            type="button"
            className={`btn ${activeTab === 'paste' ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => setActiveTab('paste')}
          >
            📝 Paste Content
          </button>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => downloadTemplate('csv')}
              style={{ fontSize: 11 }}
            >
              ⬇ CSV Template
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => downloadTemplate('json')}
              style={{ fontSize: 11 }}
            >
              ⬇ JSON Template
            </button>
          </div>
        </div>

        {activeTab === 'file' ? (
          <div
            style={{
              border: '2px dashed #cbd5e1',
              borderRadius: 10,
              padding: '24px 16px',
              textAlign: 'center',
              background: '#f8fafc',
              cursor: 'pointer',
              marginBottom: 16,
            }}
          >
            <input
              type="file"
              accept=".csv,.json,.txt"
              id="ingredient-bulk-file-input"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
            <label htmlFor="ingredient-bulk-file-input" style={{ cursor: 'pointer', display: 'block' }}>
              <div style={{ fontSize: 28, marginBottom: 6 }}>🧬</div>
              <div style={{ fontWeight: 600, color: '#166534', marginBottom: 4 }}>
                {fileName ? fileName : 'Click to Browse or Drag & Drop File'}
              </div>
              <div className="muted" style={{ fontSize: 12 }}>
                Allowed Categories: GREEN_FODDER, DRY_FODDER, LEGUME_GREEN_FODDER, CONCENTRATE
              </div>
            </label>
          </div>
        ) : (
          <div style={{ marginBottom: 16 }}>
            <textarea
              rows={6}
              style={{
                width: '100%',
                padding: '10px 12px',
                fontFamily: 'monospace',
                fontSize: 12,
                borderRadius: 8,
                border: '1px solid #cbd5e1',
              }}
              placeholder={`Paste CSV or JSON here...\nColumns: name,category,dry_matter_pct,crude_protein_pct,tdn_pct,calcium_pct,phosphorus_pct,max_inclusion_pct`}
              value={fileContent}
              onChange={(e) => handlePasteChange(e.target.value)}
            />
          </div>
        )}

        {/* Preview of Parsed Entries */}
        {previewRows.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <strong style={{ fontSize: 13, color: '#166534' }}>
                Preview (First {previewRows.length} ingredients detected):
              </strong>
              <span className="badge badge-success" style={{ fontSize: 11 }}>
                Format: {fileFormat.toUpperCase()}
              </span>
            </div>
            <div style={{ maxHeight: 160, overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: 8 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #cbd5e1' }}>
                    <th style={{ padding: '6px 10px', textAlign: 'left' }}>Name</th>
                    <th style={{ padding: '6px 10px', textAlign: 'left' }}>Category</th>
                    <th style={{ padding: '6px 10px', textAlign: 'right' }}>DM %</th>
                    <th style={{ padding: '6px 10px', textAlign: 'right' }}>CP %</th>
                    <th style={{ padding: '6px 10px', textAlign: 'right' }}>TDN %</th>
                    <th style={{ padding: '6px 10px', textAlign: 'right' }}>Max %</th>
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '5px 10px', fontWeight: 600 }}>{row.name}</td>
                      <td style={{ padding: '5px 10px', color: '#64748b' }}>{row.category}</td>
                      <td style={{ padding: '5px 10px', textAlign: 'right' }}>{row.dm}%</td>
                      <td style={{ padding: '5px 10px', textAlign: 'right', color: '#166534' }}>{row.cp}%</td>
                      <td style={{ padding: '5px 10px', textAlign: 'right' }}>{row.tdn}%</td>
                      <td style={{ padding: '5px 10px', textAlign: 'right' }}>{row.max}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
