import { useEffect, useState, useMemo } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Button';
import { Skeleton, NetworkError } from '../../components/ui/NetworkError';
import { ingredientsApi } from '../../api/endpoints';
import { useLanguage } from '../../context/LanguageContext';

export default function StepIngredientPrices({
  prices,
  setPrices,
  stock,
  setStock,
  dailyFed = {},
  setDailyFed,
  requirements,
  availableIds = new Set(),
  setAvailableIds,
  excludedIds = new Set(),
  setExcludedIds,
  onBack,
  onSubmit,
  submitting,
}) {
  const { lang, t, tIngredient } = useLanguage();
  const isTe = lang === 'te';

  const [ingredients, setIngredients] = useState(null);
  const [error, setError] = useState(false);
  const [selectedFeedId, setSelectedFeedId] = useState('');
  const [inputDailyQty, setInputDailyQty] = useState('');
  const [inputStockQty, setInputStockQty] = useState('');

  async function load() {
    setError(false);
    try {
      const { data } = await ingredientsApi.catalog();
      setIngredients(data);
    } catch {
      setError(true);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Sync availableIds if user already has stock > 0 or daily fed > 0
  useEffect(() => {
    if (!ingredients || !setAvailableIds) return;
    const withActivity = Object.entries({ ...stock, ...dailyFed })
      .filter(([, v]) => Number(v) > 0)
      .map(([k]) => Number(k));

    if (withActivity.length > 0) {
      setAvailableIds((prev) => {
        let changed = false;
        const next = new Set(prev);
        withActivity.forEach((id) => {
          if (!next.has(id)) {
            next.add(id);
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }
  }, [stock, dailyFed, ingredients, setAvailableIds]);

  function getCategoryLabel(cat) {
    if (cat === 'GREEN_FODDER') return t('catGreenFodder') || (isTe ? 'పచ్చి మేత' : 'Green Fodder');
    if (cat === 'DRY_FODDER') return t('catDryFodder') || (isTe ? 'ఎండు మేత' : 'Dry Fodder');
    if (cat === 'LEGUME_GREEN_FODDER') return t('catLegumeGreenFodder') || (isTe ? 'లెగ్యూమ్ పచ్చి మేత' : 'Legume Green Fodder');
    if (cat === 'CONCENTRATE') return t('catConcentrate') || (isTe ? 'దాణా మిశ్రమం (కాన్సంట్రేట్)' : 'Concentrate');
    return cat;
  }

  const activeIngredients = useMemo(() => {
    if (!ingredients) return [];
    return ingredients.filter((i) => !excludedIds?.has(i.id));
  }, [ingredients, excludedIds]);

  // Ingredients added by the farmer
  const addedIngredients = useMemo(() => {
    return activeIngredients.filter(
      (i) => availableIds.has(i.id) || Number(stock[i.id]) > 0 || Number(dailyFed[i.id]) > 0
    );
  }, [activeIngredients, availableIds, stock, dailyFed]);

  // Ingredients not yet added
  const unaddedIngredients = useMemo(() => {
    const addedSet = new Set(addedIngredients.map((i) => i.id));
    return activeIngredients.filter((i) => !addedSet.has(i.id));
  }, [activeIngredients, addedIngredients]);

  // Group unadded feeds for the dropdown
  const groupedUnaddedFeeds = useMemo(() => {
    const groups = {};
    unaddedIngredients.forEach((item) => {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    });
    return groups;
  }, [unaddedIngredients]);

  // Handlers
  const handleAddFeed = (id, dailyVal = '', stockVal = '') => {
    const numId = Number(id);
    if (!numId || !setAvailableIds) return;
    setAvailableIds((prev) => new Set(prev).add(numId));

    if (dailyVal !== '' && setDailyFed) {
      setDailyFed((d) => ({ ...d, [numId]: dailyVal }));
    } else if (dailyFed[numId] === undefined && setDailyFed) {
      setDailyFed((d) => ({ ...d, [numId]: '0' }));
    }

    if (stockVal !== '') {
      setStock((s) => ({ ...s, [numId]: stockVal }));
    } else if (stock[numId] === undefined) {
      setStock((s) => ({ ...s, [numId]: '0' }));
    }
  };

  const handleAddFromDropdown = () => {
    if (!selectedFeedId) return;
    const dQty = inputDailyQty.trim() === '' ? '0' : inputDailyQty.trim();
    const sQty = inputStockQty.trim() === '' ? '0' : inputStockQty.trim();
    handleAddFeed(selectedFeedId, dQty, sQty);
    setSelectedFeedId('');
    setInputDailyQty('');
    setInputStockQty('');
  };

  const handleRemoveFeed = (id) => {
    if (setAvailableIds) {
      setAvailableIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
    setStock((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    if (setDailyFed) {
      setDailyFed((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const handleAddAllFeeds = () => {
    if (!ingredients || !setAvailableIds) return;
    const allIds = activeIngredients.map((i) => i.id);
    setAvailableIds(new Set(allIds));
    const newStock = { ...stock };
    const newDaily = { ...dailyFed };
    allIds.forEach((id) => {
      if (newStock[id] === undefined) newStock[id] = '0';
      if (newDaily[id] === undefined) newDaily[id] = '0';
    });
    setStock(newStock);
    if (setDailyFed) setDailyFed(newDaily);
  };

  const handleClearAll = () => {
    if (setAvailableIds) setAvailableIds(new Set());
    setStock({});
    if (setDailyFed) setDailyFed({});
  };

  const handleAddCommon = () => {
    const commonMatches = activeIngredients.filter((i) =>
      ['napier', 'stover', 'straw', 'berseem', 'maize', 'groundnut', 'wheat bran'].some((k) =>
        i.name.toLowerCase().includes(k)
      )
    );
    setAvailableIds((prev) => {
      const next = new Set(prev);
      commonMatches.forEach((m) => next.add(m.id));
      return next;
    });
    const newStock = { ...stock };
    const newDaily = { ...dailyFed };
    commonMatches.forEach((m) => {
      if (newStock[m.id] === undefined) newStock[m.id] = '0';
      if (newDaily[m.id] === undefined) newDaily[m.id] = '0';
    });
    setStock(newStock);
    if (setDailyFed) setDailyFed(newDaily);
  };

  // Compute nutrients supplied by current daily feeding
  const currentNutrients = useMemo(() => {
    if (!ingredients) return { dm_kg: 0, tdn_kg: 0, cp_g: 0, ca_g: 0, p_g: 0, hasData: false };
    const ingMap = new Map(ingredients.map((i) => [i.id, i]));
    let totalDm = 0;
    let totalTdn = 0;
    let totalCp = 0;
    let totalCa = 0;
    let totalP = 0;
    let hasData = false;

    Object.entries(dailyFed).forEach(([idStr, qtyStr]) => {
      const qty = Number(qtyStr);
      const ing = ingMap.get(Number(idStr));
      if (qty > 0 && ing) {
        hasData = true;
        const dm = qty * (Number(ing.dry_matter_pct) / 100);
        const tdn = dm * (Number(ing.tdn_pct) / 100);
        const cp = dm * Number(ing.crude_protein_pct) * 10;
        const ca = dm * Number(ing.calcium_pct) * 10;
        const p = dm * Number(ing.phosphorus_pct) * 10;

        totalDm += dm;
        totalTdn += tdn;
        totalCp += cp;
        totalCa += ca;
        totalP += p;
      }
    });

    return {
      dm_kg: Number(totalDm.toFixed(2)),
      tdn_kg: Number(totalTdn.toFixed(2)),
      cp_g: Number(totalCp.toFixed(1)),
      ca_g: Number(totalCa.toFixed(1)),
      p_g: Number(totalP.toFixed(1)),
      hasData,
    };
  }, [dailyFed, ingredients]);

  // Nutrient gap rows (Dry Matter, Energy / TDN, Crude Protein)
  const gapRows = useMemo(() => {
    if (!requirements) return [];
    const rows = [
      {
        key: 'dm',
        name: t('nutrientDm') || (isTe ? 'ఎండు పదార్థం (Dry Matter)' : 'Dry Matter (DM)'),
        unit: isTe ? 'కిలోలు' : 'kg',
        required: Number(requirements.daily_dm_kg?.toFixed(2) || 0),
        current: currentNutrients.dm_kg,
      },
      {
        key: 'tdn',
        name: t('nutrientTdn') || (isTe ? 'జీర్ణమయ్యే పోషకాలు (TDN)' : 'Energy (TDN)'),
        unit: isTe ? 'కిలోలు' : 'kg',
        required: Number(requirements.daily_tdn_kg?.toFixed(2) || 0),
        current: currentNutrients.tdn_kg,
      },
      {
        key: 'cp',
        name: t('nutrientCp') || (isTe ? 'ముడి ప్రొటీన్ (Crude Protein)' : 'Crude Protein (CP)'),
        unit: isTe ? 'గ్రాములు' : 'g',
        required: Number(requirements.daily_cp_g?.toFixed(1) || 0),
        current: currentNutrients.cp_g,
      },
    ];

    return rows.map((r) => {
      const diff = Number((r.current - r.required).toFixed(r.unit.includes('గ్రా') || r.unit === 'g' ? 1 : 2));
      let statusText;
      let statusColor;
      let statusBg;

      if (!currentNutrients.hasData) {
        statusText = t('statusNotEntered') || (isTe ? 'రోజూ ఇచ్చే కిలోలను నమోదు చేయండి' : 'Enter daily kg');
        statusColor = '#64748b';
        statusBg = '#f1f5f9';
      } else if (diff < -0.1) {
        statusText = `${Math.abs(diff)} ${r.unit} ${t('statusDeficit') || (isTe ? 'లోటు' : 'Deficit')}`;
        statusColor = '#dc2626';
        statusBg = '#fef2f2';
      } else if (diff > (r.unit.includes('గ్రా') || r.unit === 'g' ? 50 : 0.5)) {
        statusText = `+${diff} ${r.unit} ${t('statusSurplus') || (isTe ? 'అధికం' : 'Surplus')}`;
        statusColor = '#0284c7';
        statusBg = '#f0f9ff';
      } else {
        statusText = t('statusBalanced') || (isTe ? 'సరిపోయింది' : 'Balanced');
        statusColor = '#16a34a';
        statusBg = '#f0fdf4';
      }

      return { ...r, diff, statusText, statusColor, statusBg };
    });
  }, [requirements, currentNutrients, t, isTe]);

  const hasAnyDeficit = gapRows.some((r) => currentNutrients.hasData && r.diff < -0.1);

  if (error) return <NetworkError onRetry={load} />;
  if (!ingredients) return <Card><Skeleton height={200} /></Card>;

  const totalStockKg = Object.entries(stock)
    .filter(([k, v]) => addedIngredients.some((a) => a.id === Number(k)) && Number(v) > 0)
    .reduce((sum, [, v]) => sum + Number(v), 0);
  const hasStock = totalStockKg > 0;

  const invalid =
    Object.values(prices).some((v) => v !== '' && !(Number(v) > 0)) ||
    Object.values(stock).some((v) => v !== '' && Number(v) < 0) ||
    Object.values(dailyFed).some((v) => v !== '' && Number(v) < 0);

  return (
    <Card style={{ padding: '16px 20px', paddingBottom: 14 }}>
      {/* Title Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
        <h3 style={{ margin: 0, fontSize: 17, color: '#166534', fontWeight: 700 }}>
          {t('stepIngredientsHeading') || (isTe ? 'దాణా పదార్థాలు & రోజువారీ ఆహారం' : 'Feed Ingredients & Daily Feeding')}
        </h3>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={handleAddCommon}
            style={{
              background: '#f0fdf4',
              border: '1px solid #86efac',
              color: '#166534',
              borderRadius: 6,
              padding: '4px 10px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {t('addCommonFeeds') || (isTe ? '+ సాధారణ దాణాలు' : '+ Common Feeds')}
          </button>
          <button
            type="button"
            onClick={handleAddAllFeeds}
            style={{
              background: '#fff',
              border: '1px solid #cbd5e1',
              color: '#475569',
              borderRadius: 6,
              padding: '4px 10px',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            {t('useAllMarketFeeds') || (isTe ? 'అన్ని మార్కెట్ దాణాలు' : 'All Market Feeds')}
          </button>
          {addedIngredients.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              style={{
                background: 'transparent',
                border: '1px solid #fca5a5',
                color: '#dc2626',
                borderRadius: 6,
                padding: '4px 8px',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              {t('clear') || (isTe ? 'ఖాళీ చేయండి' : 'Clear')}
            </button>
          )}
        </div>
      </div>

      {/* Direct Add Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: 10,
          padding: '10px 14px',
          background: '#f8fafc',
          border: '1px solid #cbd5e1',
          borderRadius: 8,
          marginBottom: 14,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ flex: '1 1 220px' }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
            {t('feedIngredientLabel') || (isTe ? 'దాణా పదార్థం:' : 'Feed Ingredient:')}
          </label>
          <select
            value={selectedFeedId}
            onChange={(e) => setSelectedFeedId(e.target.value)}
            style={{
              width: '100%',
              padding: '7px 10px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              fontSize: 13,
              background: '#fff',
            }}
          >
            <option value="">{t('selectFeedPlaceholder') || (isTe ? '-- దాణాను ఎంచుకోండి --' : '-- Select feed to add --')}</option>
            {Object.entries(groupedUnaddedFeeds).map(([cat, items]) => (
              <optgroup key={cat} label={getCategoryLabel(cat)}>
                {items.map((item) => {
                  const telugu = tIngredient(item.name);
                  const label = telugu && telugu !== item.name ? `${telugu} (${item.name})` : item.name;
                  return (
                    <option key={item.id} value={item.id}>
                      {label}
                    </option>
                  );
                })}
              </optgroup>
            ))}
          </select>
        </div>

        <div style={{ width: 145 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
            {t('dailyFedLabel') || (isTe ? 'రోజూ ఇచ్చేది (కిలోలు/రోజు):' : 'Daily Fed (kg/day):')}
          </label>
          <input
            type="number"
            min="0"
            step="0.5"
            placeholder="0"
            value={inputDailyQty}
            onChange={(e) => setInputDailyQty(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddFromDropdown();
            }}
            style={{
              width: '100%',
              padding: '7px 10px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              fontSize: 13,
            }}
          />
        </div>

        <div style={{ width: 145 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
            {t('stockQtyLabel') || (isTe ? 'మొత్తం నిల్వ (కిలోలు):' : 'Total Stock (kg):')}
          </label>
          <input
            type="number"
            min="0"
            step="1"
            placeholder="0"
            value={inputStockQty}
            onChange={(e) => setInputStockQty(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddFromDropdown();
            }}
            style={{
              width: '100%',
              padding: '7px 10px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              fontSize: 13,
            }}
          />
        </div>

        <div>
          <button
            type="button"
            onClick={handleAddFromDropdown}
            disabled={!selectedFeedId}
            style={{
              background: selectedFeedId ? '#16a34a' : '#cbd5e1',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              padding: '8px 16px',
              fontSize: 13,
              fontWeight: 600,
              cursor: selectedFeedId ? 'pointer' : 'not-allowed',
              whiteSpace: 'nowrap',
              height: 35,
            }}
          >
            {t('btnAddFeed') || (isTe ? '+ దాణా జోడించండి' : '+ Add Feed')}
          </button>
        </div>
      </div>

      {/* Added Feeds Table */}
      <div style={{ marginBottom: 14 }}>
        {addedIngredients.length === 0 ? (
          <div
            style={{
              padding: '22px 16px',
              textAlign: 'center',
              border: '1px dashed #cbd5e1',
              borderRadius: 8,
              background: '#fafafa',
              color: '#64748b',
              fontSize: 13,
            }}
          >
            {t('noFeedsAddedPrompt') || (isTe ? 'ఇంకా ఏ దాణా జోడించలేదు. పైన దాణాను ఎంచుకుని "+ దాణా జోడించండి" పై క్లిక్ చేయండి, లేదా "+ సాధారణ దాణాలు" క్లిక్ చేయండి.' : 'No feeds added yet. Select a feed above and click "+ Add Feed", or click "+ Common Feeds".')}
          </div>
        ) : (
          <div
            className="table-wrap"
            style={{
              maxHeight: '260px',
              overflowY: 'auto',
              border: '1px solid var(--border)',
              borderRadius: 8,
              background: 'var(--surface)',
            }}
          >
            <table className="data-table" style={{ margin: 0 }}>
              <thead>
                <tr>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface)' }}>
                    {t('thIngredient') || (isTe ? 'దాణా పదార్థం' : 'Feed Ingredient')}
                  </th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface)' }}>
                    {t('thCategory') || (isTe ? 'రకం' : 'Type')}
                  </th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface)', minWidth: 120 }}>
                    {t('thDailyFed') || (isTe ? 'రోజూ ఇచ్చేది (కిలోలు)' : 'Daily Fed (kg/day)')}
                  </th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface)', minWidth: 120 }}>
                    {t('thTotalStock') || (isTe ? 'నిల్వ (కిలోలు)' : 'Stock (kg)')}
                  </th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface)' }}>
                    {t('thPrice') || (isTe ? 'ధర (₹/కిలో)' : 'Price (₹/కిలో)')}
                  </th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface)', textAlign: 'center' }}>
                    {t('thSource') || (isTe ? 'స్థితి' : 'Status')}
                  </th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface)', textAlign: 'center', width: 44 }}>
                  </th>
                </tr>
              </thead>
              <tbody>
                {addedIngredients.map((i) => {
                  const stockVal = stock[i.id] ?? '';
                  const dailyVal = dailyFed[i.id] ?? '';
                  const hasItemStock = Number(stockVal) > 0;
                  const telugu = tIngredient(i.name);
                  return (
                    <tr key={i.id} style={{ background: hasItemStock ? '#f0fdf4' : 'inherit' }}>
                      <td>
                        <strong>{telugu || i.name}</strong>
                        {telugu && telugu !== i.name && (
                          <div style={{ fontSize: 11, color: '#64748b' }}>{i.name}</div>
                        )}
                      </td>
                      <td>
                        <span className="badge badge-subtle">{getCategoryLabel(i.category)}</span>
                      </td>
                      <td>
                        <input
                          className="mono"
                          style={{ width: 85, padding: '4px 8px' }}
                          type="number"
                          min="0"
                          step="0.5"
                          placeholder="0"
                          value={dailyVal}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (setDailyFed) setDailyFed((d) => ({ ...d, [i.id]: val }));
                          }}
                        />
                      </td>
                      <td>
                        <input
                          className="mono"
                          style={{
                            width: 85,
                            padding: '4px 8px',
                            borderColor: hasItemStock ? '#86efac' : 'var(--border)',
                          }}
                          type="number"
                          min="0"
                          step="1"
                          placeholder="0"
                          value={stockVal}
                          onChange={(e) => {
                            const val = e.target.value;
                            setStock((s) => ({ ...s, [i.id]: val }));
                          }}
                        />
                      </td>
                      <td>
                        <input
                          className="mono"
                          style={{ width: 75, padding: '4px 8px' }}
                          type="number"
                          min="0.01"
                          step="0.01"
                          placeholder={i.default_price_per_kg === null ? '0' : String(i.default_price_per_kg)}
                          value={prices[i.id] ?? ''}
                          onChange={(e) => setPrices((p) => ({ ...p, [i.id]: e.target.value }))}
                        />
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {hasItemStock ? (
                          <Badge type="STOCK">{t('inStockFree') || (isTe ? 'నిల్వ (ఉచితం)' : 'Stock (Free)')}</Badge>
                        ) : (
                          <Badge type="BUY">{t('localMarket') || (isTe ? 'మార్కెట్' : 'Market')}</Badge>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => handleRemoveFeed(i.id)}
                          title="Remove"
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#dc2626',
                            fontSize: 14,
                            fontWeight: 700,
                            cursor: 'pointer',
                            padding: '2px 6px',
                          }}
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Nutrient Gap Analysis Table (Feed Plan Difference) */}
      {requirements && (
        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #cbd5e1',
            borderRadius: 8,
            padding: '12px 14px',
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 6 }}>
            <div>
              <h4 style={{ margin: 0, fontSize: 14, color: '#0f172a', fontWeight: 700 }}>
                {t('nutrientGapTitle') || (isTe ? 'పోషకాల వ్యత్యాస విశ్లేషణ (రోజువారీ దాణా తేడా)' : 'Nutrient Gap Analysis (Daily Feeding Difference)')}
              </h4>
              <p style={{ margin: 0, fontSize: 11.5, color: '#64748b' }}>
                {t('nutrientGapSubtitle') || (isTe ? "మీ పశువుకు రోజూ ఇచ్చే దాణాను ICAR పోషక అవసరాలతో సరిపోల్చండి." : "Compare what you currently feed daily against your animal's ICAR nutritional requirements.")}
              </p>
            </div>
            {currentNutrients.hasData && (
              <span style={{ fontSize: 12, fontWeight: 600, color: hasAnyDeficit ? '#dc2626' : '#16a34a' }}>
                {hasAnyDeficit ? (t('nutrientDeficitDetected') || (isTe ? 'పోషకాల లోటు గుర్తించబడింది' : 'Nutrient Deficit Detected')) : (t('nutritionalNeedsMet') || (isTe ? 'పోషక అవసరాలు సమకూరాయి' : 'Nutritional Needs Met'))}
              </span>
            )}
          </div>

          <div className="table-wrap" style={{ margin: 0, background: '#fff', borderRadius: 6, border: '1px solid #e2e8f0' }}>
            <table className="data-table" style={{ margin: 0 }}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={{ fontSize: 12, padding: '7px 10px' }}>{t('thNutrient') || (isTe ? 'పోషకం' : 'Nutrient')}</th>
                  <th style={{ fontSize: 12, padding: '7px 10px' }}>{t('thRequired') || (isTe ? 'పశువు అవసరం (ICAR)' : 'Animal Needs (ICAR)')}</th>
                  <th style={{ fontSize: 12, padding: '7px 10px' }}>{t('thCurrentFed') || (isTe ? 'ప్రస్తుతం రోజూ ఇచ్చేది' : 'Current Daily Fed')}</th>
                  <th style={{ fontSize: 12, padding: '7px 10px' }}>{t('thGap') || (isTe ? 'తేడా / లోటు' : 'Difference / Gap')}</th>
                </tr>
              </thead>
              <tbody>
                {gapRows.map((row) => (
                  <tr key={row.key}>
                    <td style={{ fontSize: 12.5, fontWeight: 600 }}>{row.name}</td>
                    <td className="mono" style={{ fontSize: 12.5 }}>
                      {row.required} {row.unit}
                    </td>
                    <td className="mono" style={{ fontSize: 12.5 }}>
                      {currentNutrients.hasData ? `${row.current} ${row.unit}` : '—'}
                    </td>
                    <td className="mono" style={{ fontSize: 12.5 }}>
                      {currentNutrients.hasData ? (
                        <span style={{ color: row.statusColor, fontWeight: 600 }}>
                          {row.diff > 0 ? `+${row.diff}` : row.diff} {row.unit} ({row.statusText})
                        </span>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Simple summary alert */}
          <div style={{ marginTop: 8, fontSize: 12, color: hasAnyDeficit ? '#991b1b' : '#166534' }}>
            {hasAnyDeficit ? (
              <span>
                {t('deficitAdviceText') || (isTe ? 'మీ ప్రస్తుత రోజువారీ దాణాలో పోషకాల లోటు ఉంది. సమతుల్య ప్రణాళికను రూపొందించడం ద్వారా ఈ లోటును పూడ్చవచ్చు (ఇంట్లోని నిల్వ ₹0 ఉచితం).' : 'Your current daily feeding leaves a nutritional deficit. Formulating a balanced plan will bridge this gap using your stock at ₹0 cost.')}
              </span>
            ) : currentNutrients.hasData ? (
              <span>
                {t('balancedAdviceText') || (isTe ? 'మీ ప్రస్తుత రోజువారీ దాణా పోషక అవసరాలను తీరుస్తోంది. కనిష్ట వ్యయంతో ప్రణాళికను ఆప్టిమైజ్ చేయవచ్చు.' : 'Your current daily feeding meets requirements. Formulating a plan will optimize ingredient proportions at the lowest possible cost.')}
              </span>
            ) : (
              <span style={{ color: '#64748b' }}>
                {t('enterDailyPromptTip') || (isTe ? 'సూచన: మీ పశువు పోషక అవసరాలు ఎంతవరకు అందుతున్నాయో చూడటానికి పై పట్టికలో రోజూ ఇచ్చే కిలోలను నమోదు చేయండి.' : 'Tip: Enter your daily feeding kg in the table above to see how well it meets your animal\'s nutritional requirements.')}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Stock Summary Note */}
      {hasStock && (
        <div style={{ fontSize: 12.5, color: '#166534', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, padding: '7px 12px', marginBottom: 12 }}>
          <strong>{isTe ? 'క్వాంటిటీ ఆప్టిమైజర్:' : 'Quantity Optimizer:'}</strong>{' '}
          {isTe
            ? `మీ వద్ద ఉన్న ${totalStockKg} కిలోల నిల్వ ₹0 ఉచిత ఖర్చుతో ఉపయోగించబడుతుంది.`
            : `${totalStockKg} kg on-farm stock will be utilized at ₹0 cost.`}
        </div>
      )}

      {/* Actions */}
      <div
        className="card-row flex-between"
        style={{
          marginTop: 6,
          paddingTop: 10,
          borderTop: '1px solid var(--border)',
        }}
      >
        <SecondaryButton type="button" onClick={onBack}>
          {t('btnBack') || (isTe ? '← వెనుకకు' : '← Back')}
        </SecondaryButton>
        <PrimaryButton type="button" onClick={onSubmit} loading={submitting} disabled={invalid}>
          {t('btnFormulateRation') || (isTe ? 'సమతుల్య దాణా ప్రణాళికను రూపొందించండి' : 'Formulate Balanced Ration')} →
        </PrimaryButton>
      </div>
    </Card>
  );
}
