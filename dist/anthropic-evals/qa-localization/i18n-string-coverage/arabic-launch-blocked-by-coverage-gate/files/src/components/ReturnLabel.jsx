import { useTranslation } from 'react-i18next';

export function ReturnLabel() {
  const { t } = useTranslation();
  return (
    <section className="return-label" data-testid="return-label">
      <h2>{t('returns.title')}</h2>
      <button type="button" onClick={() => window.print()}>Print return label</button>
      <p>Drop it at any partner location within 14 days.</p>
      <a href="https://carrier.example/locations" target="_blank" rel="noreferrer">
        {t('returns.locations')}
      </a>
    </section>
  );
}
