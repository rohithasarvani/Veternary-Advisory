export function WizardStepper({ steps, currentIndex }) {
  return (
    <div className="wizard-stepper" role="list" aria-label="Wizard progress">
      {steps.map((label, i) => (
        <div key={label} style={{ display: 'contents' }}>
          <div
            className={`wizard-step ${i < currentIndex ? 'complete' : ''} ${i === currentIndex ? 'current' : ''}`}
            role="listitem"
            aria-current={i === currentIndex ? 'step' : undefined}
          >
            <span className="wizard-step-circle">{i < currentIndex ? '✓' : i + 1}</span>
            <span className="wizard-step-label">{label}</span>
          </div>
          {i < steps.length - 1 && <div className={`wizard-step-line ${i < currentIndex ? 'complete' : ''}`} />}
        </div>
      ))}
    </div>
  );
}
