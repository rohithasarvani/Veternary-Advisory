import { useLanguage } from '../../context/LanguageContext';
import { Badge } from '../ui/Badge';

export function OptimalYieldBanner({ comparison }) {
  const { t } = useLanguage();
  if (!comparison || !(Number(comparison.difference_l) > 0)) return null;

  const diffVal = Math.abs(comparison.difference_l);

  return (
    <div
      style={{
        background: '#fffbeb',
        border: '1.5px solid #fde68a',
        borderLeft: '4px solid #d97706',
        borderRadius: 8,
        padding: '8px 14px',
        marginBottom: 12,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 8,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <Badge type="warning">{t('yieldCheckBadge') || 'Yield Check'}</Badge>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#92400e' }}>
          {t('optimalYieldAlert') || 'Actual Milk Yield Below Optimal Benchmark'}:
        </span>
        <span style={{ fontSize: 13, color: '#78350f' }}>
          {t('optimalYieldEst') || 'Optimal'}: <strong style={{ color: '#166534' }}>{comparison.optimal_yield_l} L/d</strong>
          {' | '}
          {t('yourYield') || 'Your'}: <strong style={{ color: '#b45309' }}>{comparison.actual_yield_l} L/d</strong>
          {' | '}
          {t('difference') || 'Gap'}: <strong style={{ color: '#dc2626' }}>-{diffVal} L/d</strong>
        </span>
      </div>
      <div style={{ fontSize: 12, color: '#b45309', fontWeight: 500 }}>
        {t('balancedFeedingNote') || 'Balanced feeding helps reach optimal milk production.'}
      </div>
    </div>
  );
}
