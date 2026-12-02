import { useState } from 'react';
import { Navigate, useLocation, useNavigate, Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { NotificationBanner } from '../../components/ui/NotificationBanner';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Button';
import { formatINR, getErrorMessage } from '../../utils/constants';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { feedPlansApi } from '../../api/endpoints';
import { OptimalYieldBanner } from '../../components/feedplan/OptimalYieldBanner';
import RationTable from './RationTable';

export default function FeedPlanResultPage() {
  const { state } = useLocation();
  const nav = useNavigate();
  const { lang, t, tIngredient } = useLanguage();
  const isTe = lang === 'te';
  const { user } = useAuth();
  const { showToast } = useToast();

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function formatNotification(text) {
    if (!text) return null;
    if (!isTe) return text;
    if (text.includes('prioritizes your available feeds, and was supplemented with')) {
      const match = text.match(/supplemented with (.*?) from the local market/);
      if (match && match[1]) {
        const items = match[1].split(',').map((s) => s.trim());
        const translatedItems = items.map((s) => tIngredient(s) || s).join(', ');
        return `మీ వద్ద ఉన్న దాణాకు ప్రాధాన్యత ఇవ్వబడింది. ICAR పోషక ప్రమాణాల కోసం స్థానిక మార్కెట్ నుండి ${translatedItems} అనుబంధంగా జోడించబడ్డాయి.`;
      }
      return 'మీ వద్ద ఉన్న దాణాకు ప్రాధాన్యత ఇవ్వబడింది మరియు సమతుల్య పోషణ కోసం అదనపు దాణా జోడించబడింది.';
    }
    if (text.includes('entirely from your available on-farm stock')) {
      return 'మీ దాణా ప్రణాళిక పూర్తిగా మీ ఇంట్లోని నిల్వ నుండి రూపొందించబడింది (₹0 ఉచితం).';
    }
    if (text.includes('using your available on-farm stock (free) supplemented')) {
      return 'మీ దాణా ప్రణాళిక మీ ఇంట్లోని నిల్వ (ఉచితం) మరియు స్థానిక మార్కెట్ దాణాతో రూపొందించబడింది.';
    }
    if (text.includes('prioritizing the feeds available to you in your local market')) {
      return 'మీ దాణా ప్రణాళిక మీ స్థానిక మార్కెట్‌లో అందుబాటులో ఉన్న దాణాకు ప్రాధాన్యతనిస్తూ రూపొందించబడింది.';
    }
    if (text.includes('existing stock is insufficient')) {
      return 'మీ ఇంట్లోని నిల్వ 30 రోజులకు సరిపోదు. స్థిరమైన ప్రణాళిక కోసం మార్కెట్ నుండి అదనపు దాణా జోడించబడింది.';
    }
    return text;
  }

  function getNutrientLabel(item) {
    if (item.key === 'dm') return isTe ? 'ఎండు పదార్థం (Dry Matter)' : 'Dry matter';
    if (item.key === 'tdn') return isTe ? 'జీర్ణమయ్యే పోషకాలు (TDN)' : 'TDN';
    if (item.key === 'cp') return isTe ? 'ముడి ప్రొటీన్ (Crude Protein)' : 'Crude protein';
    if (item.key === 'ca') return isTe ? 'కాల్షియం (Ca)' : 'Calcium';
    if (item.key === 'p') return isTe ? 'భాస్వరం (P)' : 'Phosphorus';
    return item.label;
  }

  function getUnitLabel(unit) {
    if (!isTe) return unit;
    if (unit === 'kg') return 'కిలోలు';
    if (unit === 'g') return 'గ్రాములు';
    return unit;
  }

  async function handleSavePlan() {
    if (!state?.payload) return;
    setSaving(true);
    try {
      const planName = `${state.payload.animal.breed_name || 'Animal'} - ${new Date().toLocaleDateString()}`;
      await feedPlansApi.save({ ...state.payload, plan_name: planName });
      setSaved(true);
      showToast(t('planSavedSuccess') || 'Feed plan saved successfully to your profile!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save feed plan.'), 'error');
    } finally {
      setSaving(false);
    }
  }

  if (!state || (!state.result && !state.error)) return <Navigate to="/feed-plan" replace />;

  if (state.error) {
    const infeasible = state.error.code === 'INFEASIBLE';
    return (
      <div>
        <h1>{t('resultsTitle')}</h1>
        <Card>
          <NotificationBanner type="error">{state.error.message}</NotificationBanner>
          <p className="muted" style={{ marginTop: 12 }}>
            {infeasible ? t('infeasibleErrorMsg') : 'Please review inputs and try again.'}
          </p>
          <div style={{ marginTop: 16 }}>
            <SecondaryButton onClick={() => nav('/feed-plan')}>{t('startAgain')}</SecondaryButton>
          </div>
        </Card>
      </div>
    );
  }

  const r = state.result;
  const costed = r.optimizer_type !== 'QUANTITY';

  function getOptimizerBadge() {
    if (r.optimizer_type === 'QUANTITY') return t('quantityPlanBadge');
    if (r.optimizer_type === 'COST_FALLBACK') return t('costFallbackBadge');
    return t('costPlanBadge');
  }

  return (
    <div>
      <div className="page-title-row flex-between">
        <h1>{t('resultsTitle')}</h1>
        <Badge type={r.optimizer_type}>{getOptimizerBadge()}</Badge>
      </div>

      {/* Optimal Milk Yield Benchmark Alert: Kept at top of the page throughout the session */}
      {state?.yield_comparison && (
        <OptimalYieldBanner comparison={state.yield_comparison} />
      )}

      {r.notification && <NotificationBanner type="warning">{formatNotification(r.notification)}</NotificationBanner>}
      {r.warnings?.map((w) => (<NotificationBanner key={w} type="info">{formatNotification(w)}</NotificationBanner>))}

      <Card style={{ marginBottom: 16 }}>
        <div className="card-grid cols-4">
          <div>
            <span className="muted">{t('planDuration')}</span>
            <div className="mono">
              {r.plan_duration_days} {t('days')}
              {r.plan_duration_days === 30 && ` (${t('oneMonth')})`}
            </div>
          </div>
          <div>
            <span className="muted">{t('feedsPerDay')}</span>
            <div className="mono">{r.feeds_per_day}</div>
          </div>
          <div>
            <span className="muted">{t('dailyFeedCost')}</span>
            <div className="mono">{costed ? formatINR(r.daily_feed_cost) : t('usesYourStock')}</div>
          </div>
          <div>
            <span className="muted">{t('totalPlanCost')}</span>
            <div className="mono">{costed ? formatINR(r.total_plan_cost) : t('usesYourStock')}</div>
          </div>
        </div>
        {r.optimizer_type === 'QUANTITY' && (
          <p className="muted" style={{ marginTop: 10 }}>
            {t('stockAvailableNotice')} ({r.plan_duration_days} {t('days')}).
          </p>
        )}
      </Card>

      {/* 1. Daily Barn Ration & Feeding Schedule (First) */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              background: '#ecfdf5',
              color: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 14,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            LF
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, color: '#0f172a' }}>{t('rationTitle')}</h3>
          </div>
        </div>

        {/* Farmer-friendly paragraph: only ingredient name and quantity, price at end of paragraph */}
        <div
          style={{
            background: '#f8fafc',
            border: '1.5px solid #cbd5e1',
            borderLeft: '5px solid #16a34a',
            borderRadius: 8,
            padding: '20px 22px',
          }}
        >
          {(!r.items || r.items.length === 0) ? (
            <p style={{ margin: 0, color: '#64748b' }}>
              {t('noFeedItemsAvailable') || 'No recommended feed items available.'}
            </p>
          ) : (
            <p style={{ margin: 0, fontSize: 16, lineHeight: 1.85, color: '#1e293b' }}>
              <span>
                {t('dailyRationPrefix') || (isTe ? 'మీ పశువుకు రోజువారీ సిఫార్సు చేసిన దాణా: ' : 'Daily recommended feed formulation for your animal: ')}
              </span>
              {r.items.map((item, idx) => {
                const name = tIngredient(item.ingredient_name) || item.ingredient_name;
                const weightKg = Number(item.quantity_per_day_kg);
                let qtyText;
                if (weightKg > 0 && weightKg < 1) {
                  const gms = Math.round(weightKg * 1000);
                  qtyText = isTe ? `${gms} గ్రాములు` : `${gms} gms`;
                } else {
                  qtyText = isTe ? `${weightKg.toFixed(2)} కిలోలు` : `${weightKg.toFixed(2)} kg`;
                }
                const isLast = idx === r.items.length - 1;
                const isSecondLast = idx === r.items.length - 2;
                const andWord = t('and') || (isTe ? 'మరియు' : 'and');
                const joiner = isLast ? '' : isSecondLast ? ` ${andWord} ` : ', ';
                return (
                  <span key={item.ingredient_id || idx}>
                    <strong style={{ color: '#0f172a' }}>{name}</strong>{' '}
                    <span style={{ color: '#15803d', fontWeight: 600 }}>({qtyText})</span>
                    {item.is_from_stock && (
                      <span style={{ fontSize: 12, color: '#059669', marginLeft: 4, fontWeight: 600 }}>
                        [{t('fromStockFree') || (isTe ? 'నిల్వ నుండి (ఉచితం)' : 'from stock (free)')}]
                      </span>
                    )}
                    {joiner}
                  </span>
                );
              })}
              {'. '}
              <span style={{ color: '#166534', fontWeight: 600, display: 'inline' }}>
                {costed
                  ? (isTe
                      ? `మొత్తం దాణా ఖర్చు: రోజుకు ${formatINR(r.daily_feed_cost)} (${r.plan_duration_days} రోజులకు ${formatINR(r.total_plan_cost)}).`
                      : (t('totalDailyFeedPrice', {
                          daily: formatINR(r.daily_feed_cost),
                          days: r.plan_duration_days,
                          total: formatINR(r.total_plan_cost),
                        }) || `Total feed price: ${formatINR(r.daily_feed_cost)} per day (${formatINR(r.total_plan_cost)} for ${r.plan_duration_days} days).`))
                  : (isTe
                      ? 'మొత్తం దాణా ఖర్చు: ఉచితం (మీ ఇంట్లోని నిల్వ).'
                      : (t('totalFeedPriceFree', {
                          stock: t('usesYourStock') || 'uses your on-farm stock',
                        }) || `Total feed price: Free (${t('usesYourStock') || 'uses your on-farm stock'}).`))}
                {r.has_stock && costed && (
                  <span style={{ fontSize: 13, color: '#059669', marginLeft: 6, fontWeight: 500 }}>
                    ({t('stockUtilizedFreeNote') || (isTe ? 'ఇంట్లోని నిల్వ ₹0 ఖర్చుతో ఉపయోగించబడింది' : 'on-farm stock utilized at ₹0 cost')})
                  </span>
                )}
              </span>
            </p>
          )}
        </div>

        {/* Optional Collapsible Technical Breakdown Table */}
        <details style={{ marginTop: 14 }}>
          <summary style={{ cursor: 'pointer', fontSize: 13, color: '#64748b' }}>
            {t('viewDetailedTable') || (isTe ? 'పూర్తి సాంకేతిక పట్టికను చూడండి (ఐచ్ఛికం)' : 'View full technical table (optional)')}
          </summary>
          <div style={{ marginTop: 12 }}>
            <RationTable items={r.items} showCost={costed} />
            <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>
              {isTe
                ? `ఎండిన పదార్థంలో దాణా మిశ్రమం (కాన్సంట్రేట్) వాటా: ${r.concentrate_share_pct}%.`
                : (t('concentrateShareNote', { pct: r.concentrate_share_pct }) || `Concentrate share of dry matter: ${r.concentrate_share_pct}%.`)}
            </p>
          </div>
        </details>
      </Card>

      {/* 2. Nutrient Gap Resolved Comparison (Second) */}
      {r.nutrient_summary?.some((n) => n.current_fed != null) && (
        <Card style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 16, color: '#166534' }}>
              {t('nutrientGapResolved') || (isTe ? 'పోషకాల లోటు పరిష్కారం' : 'Nutrient Gap Resolved')}
            </h3>
            <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>
              {t('nutrientGapResolvedDesc') ||
                (isTe ? 'మీరు రోజూ ఇచ్చిన దాణా మరియు సమతుల్య ICAR ప్రణాళిక పోలిక.' : 'Comparison of your initial daily feeding against the balanced ICAR formulation.')}
            </p>
          </div>
          <div className="table-wrap">
            <table className="data-table" style={{ margin: 0 }}>
              <thead>
                <tr>
                  <th>{t('thNutrient') || (isTe ? 'పోషకం' : 'Nutrient')}</th>
                  <th>{t('thRequired') || (isTe ? 'అవసరమైనది (ICAR)' : 'Animal Requirement (ICAR)')}</th>
                  <th>{t('initialDailyFeeding') || (isTe ? 'ప్రస్తుతం రోజూ ఇచ్చేది' : 'Initial Daily Feeding')}</th>
                  <th>{t('initialDeficitGap') || (isTe ? 'ప్రారంభ లోటు / తేడా' : 'Initial Deficit / Shortage')}</th>
                  <th>{t('balancedPlanDelivered') || (isTe ? 'సమతుల్య ప్రణాళిక (అందించినది)' : 'Balanced Plan (Delivered)')}</th>
                </tr>
              </thead>
              <tbody>
                {r.nutrient_summary
                  .filter((n) => n.current_fed != null && n.required != null)
                  .map((n) => {
                    const diff = Number((n.current_fed - n.required).toFixed(n.unit === 'g' ? 1 : 2));
                    const isDeficit = diff < -0.1;
                    const u = getUnitLabel(n.unit);
                    return (
                      <tr key={n.key}>
                        <td><strong>{getNutrientLabel(n)}</strong></td>
                        <td className="mono">{n.required} {u}</td>
                        <td className="mono">{n.current_fed} {u}</td>
                        <td className="mono">
                          {isDeficit ? (
                            <span style={{ color: '#dc2626', fontWeight: 600 }}>
                              {diff} {u} ({isTe ? 'లోటు' : 'Deficit'})
                            </span>
                          ) : (
                            <span style={{ color: '#16a34a', fontWeight: 600 }}>
                              +{diff} {u} ({isTe ? 'సరిపోయింది' : 'Met'})
                            </span>
                          )}
                        </td>
                        <td className="mono" style={{ color: '#166534', fontWeight: 700 }}>
                          {n.supplied} {u}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="card-row" style={{ marginTop: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <PrimaryButton onClick={() => nav('/feed-plan')}>
          {t('btnCreateAnother') || (isTe ? 'మరొక ప్రణాళికను తయారు చేయండి' : 'Calculate Another Ration')}
        </PrimaryButton>

        {user ? (
          <PrimaryButton
            onClick={handleSavePlan}
            loading={saving}
            disabled={saved}
            style={{ background: saved ? '#166534' : undefined }}
          >
            {saved ? (t('planSaved') || (isTe ? 'సేవ్ చేయబడింది' : 'Saved in Profile')) : (t('savePlanBtn') || (isTe ? 'నా ప్రొఫైల్‌లో సేవ్ చేయండి' : 'Save to My Profile'))}
          </PrimaryButton>
        ) : (
          <Link to="/login" className="btn btn-secondary" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', padding: '10px 16px', fontSize: 14 }}>
            {t('loginToSavePlan') || (isTe ? 'ప్రణాళికను సేవ్ చేయడానికి లాగిన్ అవ్వండి' : 'Log in to Save Plan')}
          </Link>
        )}

        <SecondaryButton onClick={() => window.print()}>
          {t('printRation') || (isTe ? 'దాణా ప్రణాళికను ప్రింట్ చేయండి' : 'Print Ration')}
        </SecondaryButton>
      </div>

      {!user && (
        <p className="muted" style={{ marginTop: 14, fontSize: 13, textAlign: 'center' }}>
          {t('loginSaveTip') || 'Want to save this ration to track animal improvements over time?'}{' '}
          <Link to="/register" style={{ fontWeight: 600, color: '#166534' }}>
            {t('signUpPrompt') || 'Sign up for free'}
          </Link>{' '}
          {t('or') || 'or'}{' '}
          <Link to="/login" style={{ fontWeight: 600, color: '#166534' }}>
            {t('login') || 'Log in'}
          </Link>
        </p>
      )}
    </div>
  );
}
