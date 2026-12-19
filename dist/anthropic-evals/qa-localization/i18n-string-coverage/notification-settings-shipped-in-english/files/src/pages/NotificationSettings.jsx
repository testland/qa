import { useTranslation } from 'react-i18next';

export function NotificationSettings({ prefs, onToggle }) {
  const { t } = useTranslation();
  return (
    <section className="notification-settings" data-testid="notification-settings">
      <h1>{t('notifications.title')}</h1>
      <p>{t('notifications.intro')}</p>
      <label>
        <input type="checkbox" checked={prefs.shipping} onChange={() => onToggle('shipping')} />
        Email me when an order ships
      </label>
      <label>
        <input type="checkbox" checked={prefs.sms} onChange={() => onToggle('sms')} />
        Text me delivery updates
      </label>
      <label>
        <input type="checkbox" checked={prefs.deals} onChange={() => onToggle('deals')} />
        Weekly deals
      </label>
      <button type="submit">{t('settings.save')}</button>
    </section>
  );
}
