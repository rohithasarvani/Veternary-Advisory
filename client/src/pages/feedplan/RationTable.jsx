import { Badge } from '../../components/ui/Badge';
import { formatINR } from '../../utils/constants';
import { useLanguage } from '../../context/LanguageContext';

export default function RationTable({ items, showCost }) {
  const { lang, t, tIngredient } = useLanguage();
  const isTe = lang === 'te';

  function getCategoryLabel(cat) {
    if (cat === 'GREEN_FODDER') return t('catGreenFodder') || (isTe ? 'పచ్చి మేత' : 'Green Fodder');
    if (cat === 'DRY_FODDER') return t('catDryFodder') || (isTe ? 'ఎండు మేత' : 'Dry Fodder');
    if (cat === 'LEGUME_GREEN_FODDER') return t('catLegumeGreenFodder') || (isTe ? 'లెగ్యూమ్ పచ్చి మేత' : 'Legume Green Fodder');
    if (cat === 'CONCENTRATE') return t('catConcentrate') || (isTe ? 'దాణా మిశ్రమం' : 'Concentrate');
    return cat;
  }

  function formatWeight(kgVal) {
    const val = Number(kgVal);
    if (val > 0 && val < 1) {
      return `${Math.round(val * 1000)} ${isTe ? 'గ్రా' : (t('g') || 'g')}`;
    }
    return `${val.toFixed(2)} ${isTe ? 'కిలోలు' : (t('kg') || 'kg')}`;
  }

  function formatTotalWeight(kgVal) {
    const val = Number(kgVal);
    if (val > 0 && val < 1) {
      return `${Math.round(val * 1000)} ${isTe ? 'గ్రా' : (t('g') || 'g')}`;
    }
    return `${val.toFixed(1)} ${isTe ? 'కిలోలు' : (t('kg') || 'kg')}`;
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>{t('thIngredient') || (isTe ? 'దాణా పదార్థం' : 'Ingredient')}</th>
            <th>{t('thCategory') || (isTe ? 'రకం' : 'Category')}</th>
            <th>{t('morningFeed') || (isTe ? 'పూటకు మోతాదు' : 'Feed / Time')} / {t('feedsPerDay') || (isTe ? 'రోజుకు పూటలు' : 'Feeds / Day')}</th>
            <th>{t('dailyTotal') || (isTe ? 'రోజువారీ మొత్తం' : 'Daily Total')}</th>
            <th>{t('planDuration') || (isTe ? 'ప్రణాళిక వ్యవధి' : 'Plan Duration')}</th>
            <th>{t('thSource') || (isTe ? 'స్థితి' : 'Source')}</th>
            {showCost && <th>{t('thYourPrice') || (isTe ? 'మీ ధర (₹/కిలో)' : 'Price (₹/kg)')}</th>}
            {showCost && <th>{t('dailyFeedCost') || (isTe ? 'రోజువారీ ఖర్చు' : 'Daily Cost')}</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.ingredient_id}>
              <td>
                <strong>{tIngredient(i.ingredient_name)}</strong>
                <div style={{ fontSize: 11, color: '#64748b' }}>{i.ingredient_name}</div>
              </td>
              <td><span className="badge badge-subtle">{getCategoryLabel(i.category)}</span></td>
              <td className="mono">{formatWeight(i.quantity_per_feed_kg)}</td>
              <td className="mono">{formatWeight(i.quantity_per_day_kg)}</td>
              <td className="mono">{formatTotalWeight(i.total_quantity_kg)}</td>
              <td>
                {i.is_from_stock ? (
                  <Badge type="STOCK">{t('usesYourStock') || (isTe ? 'ఇంట్లోని నిల్వ (ఉచితం)' : 'On-Farm Stock')}</Badge>
                ) : i.is_supplement ? (
                  <Badge type="SUPPLEMENT">{t('marketSupplement') || (isTe ? 'మార్కెట్ అనుబంధం' : 'Market Supplement')}</Badge>
                ) : i.is_available ? (
                  <Badge type="PRIORITY">{t('localMarketFeed') || (isTe ? 'స్థానిక మార్కెట్ దాణా' : 'Local Market Feed')}</Badge>
                ) : (
                  <Badge type="BUY">{t('marketFeed') || (isTe ? 'మార్కెట్ దాణా' : 'Market Feed')}</Badge>
                )}
              </td>
              {showCost && <td className="mono">{i.price_per_kg === null ? (isTe ? 'ఉచితం' : (t('free') || 'free')) : formatINR(i.price_per_kg)}</td>}
              {showCost && <td className="mono">{i.cost_per_day === null ? (isTe ? 'ఉచితం' : (t('free') || 'free')) : formatINR(i.cost_per_day)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
