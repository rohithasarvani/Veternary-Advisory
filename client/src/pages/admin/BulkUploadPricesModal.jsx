import { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Button';
import { ingredientsApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/constants';

const SAMPLE_CSV = `name,price,state,district
Oats,6.50,Telangana,Karimnagar
Paddy straw,4.50,,
Maize,25.00,,
Cotton seed cake,38.50,Telangana,`;

const SAMPLE_JSON = `{
  "prices": {
    "Oats": 6.50,
    "Paddy straw": 4.50,
    "Maize": 25.00,
    "Cotton seed cake": 38.50
  }
}`;

export function BulkUploadPricesModal({ onClose, onSuccess }) {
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
        if (Array.isArray(parsed)) {
          return parsed.slice(0, 10).map((r) => ({
            name: r.name || r.ingredient || r.feed,
            price: r.price != null ? r.price : r.price_per_kg,
            state: r.state || '—',
            district: r.district || '—',
          }));
        }
        const target = parsed.prices && typeof parsed.prices === 'object' ? parsed.prices : parsed;
        return Object.entries(target)
          .slice(0, 10)
          .map(([k, v]) => ({ name: k, price: v, state: '—', district: '—' }));
      }
      // CSV preview
      const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) return [];
      const hasHeader = lines[0].toLowerCase().includes('name') || lines[0].toLowerCase().includes('price');
      const start = hasHeader ? 1 : 0;
      return lines.slice(start, start + 10).map((line) => {
        const parts = line.split(',').map((s) => s.trim().replace(/^["']|["']$/g, ''));
        return {
          name: parts[0] || '',
          price: parts[1] || '',
          state: parts[2] || '—',
          district: parts[3] || '—',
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
    a.download = `price_upload_template.${type}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleUpload() {
    if (!fileContent.trim()) {
      showToast('Please select a file or paste price data.', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await ingredientsApi.bulkUploadPrices({
        format: fileFormat,
        content: fileContent,
      });
      const data = res.data;
      if (data.success) {
        showToast(
          `Bulk update successful! Updated: ${data.updated}, New: ${data.inserted} entries.`,
          'success'
        );
        if (data.errors && data.errors.length > 0) {
          showToast(`Note: ${data.errors.length} rows had warnings.`, 'info');
        }
        onSuccess();
        onClose();
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Bulk price upload failed.'), 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      title="📂 Bulk Upload Feed Prices (CSV / JSON)"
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
          Upload a file to update prices in bulk. The live database and <code>server/data/default_ingredient_prices.json</code> will automatically sync!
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
              id="price-bulk-file-input"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
            <label htmlFor="price-bulk-file-input" style={{ cursor: 'pointer', display: 'block' }}>
              <div style={{ fontSize: 28, marginBottom: 6 }}>📑</div>
              <div style={{ fontWeight: 600, color: '#166534', marginBottom: 4 }}>
                {fileName ? fileName : 'Click to Browse or Drag & Drop File'}
              </div>
              <div className="muted" style={{ fontSize: 12 }}>
                Supports standard CSV (.csv) or JSON (.json) format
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
              placeholder={`Paste CSV or JSON here...\nExample:\nOats,6.50\nPaddy straw,4.50\nMaize,25.00`}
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
                Preview (First {previewRows.length} rows detected):
              </strong>
              <span className="badge badge-success" style={{ fontSize: 11 }}>
                Format: {fileFormat.toUpperCase()}
              </span>
            </div>
            <div style={{ maxHeight: 160, overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: 8 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #cbd5e1' }}>
                    <th style={{ padding: '6px 10px', textAlign: 'left' }}>Ingredient</th>
                    <th style={{ padding: '6px 10px', textAlign: 'right' }}>Price (₹/kg)</th>
                    <th style={{ padding: '6px 10px', textAlign: 'left' }}>State</th>
                    <th style={{ padding: '6px 10px', textAlign: 'left' }}>District</th>
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '5px 10px', fontWeight: 600 }}>{row.name}</td>
                      <td style={{ padding: '5px 10px', textAlign: 'right', color: '#166534', fontWeight: 600 }}>
                        ₹{row.price}
                      </td>
                      <td style={{ padding: '5px 10px', color: '#64748b' }}>{row.state}</td>
                      <td style={{ padding: '5px 10px', color: '#64748b' }}>{row.district}</td>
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
