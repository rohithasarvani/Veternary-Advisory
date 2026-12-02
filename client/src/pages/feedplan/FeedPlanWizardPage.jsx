import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { WizardStepper } from '../../components/ui/WizardStepper';
import StepAnimalProfile from './StepAnimalProfile';
import StepIngredientPrices from './StepIngredientPrices';
import { OptimalYieldBanner } from '../../components/feedplan/OptimalYieldBanner';
import { feedPlansApi } from '../../api/endpoints';
import { getErrorCode, getErrorMessage } from '../../utils/constants';
import { useLanguage } from '../../context/LanguageContext';

const EMPTY_ANIMAL = {
  animal_type: '',
  breed_name: '',
  body_weight_kg: '',
  lactation_stage: '',
  actual_milk_yield_l: '',
  milk_fat_pct: '',
};

export default function FeedPlanWizardPage() {
  const nav = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();

  const [step, setStep] = useState(0);
  const [animal, setAnimal] = useState(() => {
    const pre = location.state?.preselectedAnimalType;
    return pre ? { ...EMPTY_ANIMAL, animal_type: pre } : EMPTY_ANIMAL;
  });
  const [requirements, setRequirements] = useState(null);
  const [prices, setPrices] = useState({}); // ingredient_id -> farmer-edited price (string)
  const [stock, setStock] = useState({}); // ingredient_id -> stock kg (string)
  const [dailyFed, setDailyFed] = useState({}); // ingredient_id -> daily fed kg to animal (string)
  const [availableIds, setAvailableIds] = useState(new Set()); // ingredient IDs farmer has available
  const [excludedIds, setExcludedIds] = useState(new Set());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (location.state?.preselectedAnimalType && !animal.animal_type) {
      setAnimal((a) => ({ ...a, animal_type: location.state.preselectedAnimalType }));
    }
  }, [location.state]);

  function buildPayload() {
    return {
      animal: {
        ...animal,
        body_weight_kg: Number(animal.body_weight_kg),
        actual_milk_yield_l: Number(animal.actual_milk_yield_l),
        milk_fat_pct: animal.milk_fat_pct === '' ? 0 : Number(animal.milk_fat_pct),
      },
      prices: Object.fromEntries(
        Object.entries(prices).filter(([k, v]) => !excludedIds.has(Number(k)) && Number(v) > 0).map(([k, v]) => [k, Number(v)])
      ),
      available_stock: Object.entries(stock)
        .filter(([k, v]) => !excludedIds.has(Number(k)) && Number(v) > 0)
        .map(([k, v]) => ({ ingredient_id: Number(k), stock_kg: Number(v) })),
      current_feeding: Object.entries(dailyFed)
        .filter(([k, v]) => !excludedIds.has(Number(k)) && Number(v) > 0)
        .map(([k, v]) => ({ ingredient_id: Number(k), daily_kg: Number(v) })),
      available_ingredients: Array.from(availableIds).filter((id) => !excludedIds.has(id)),
      excluded_ingredients: Array.from(excludedIds),
    };
  }

  async function submit() {
    setBusy(true);
    const payload = buildPayload();
    try {
      const { data } = await feedPlansApi.optimize(payload);
      nav('/feed-plan/result', {
        state: {
          result: data,
          payload,
          yield_comparison: requirements?.yield_comparison,
          requirements,
          dailyFed,
        },
      });
    } catch (e) {
      nav('/feed-plan/result', {
        state: {
          error: { code: getErrorCode(e) || 'UNKNOWN', message: getErrorMessage(e) },
          payload,
          yield_comparison: requirements?.yield_comparison,
          requirements,
          dailyFed,
        },
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 style={{ marginBottom: 10, fontSize: 24 }}>{t('navFeedPlan')}</h1>

      {/* Optimal Milk Yield Benchmark Alert: Kept at top of the page throughout the session */}
      {requirements?.yield_comparison && (
        <OptimalYieldBanner comparison={requirements.yield_comparison} />
      )}

      <div style={{ marginBottom: 14 }}>
        <WizardStepper steps={[t('step1Title'), t('step2Title')]} currentIndex={step} />
      </div>
      {step === 0 ? (
        <StepAnimalProfile
          animal={animal}
          setAnimal={setAnimal}
          requirements={requirements}
          setRequirements={setRequirements}
          onNext={() => setStep(1)}
        />
      ) : (
        <StepIngredientPrices
          prices={prices}
          setPrices={setPrices}
          stock={stock}
          setStock={setStock}
          dailyFed={dailyFed}
          setDailyFed={setDailyFed}
          requirements={requirements}
          availableIds={availableIds}
          setAvailableIds={setAvailableIds}
          excludedIds={excludedIds}
          setExcludedIds={setExcludedIds}
          onBack={() => setStep(0)}
          onSubmit={submit}
          submitting={busy}
        />
      )}
    </div>
  );
}
