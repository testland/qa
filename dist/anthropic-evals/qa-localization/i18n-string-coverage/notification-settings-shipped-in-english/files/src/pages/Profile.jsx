import { useTranslation } from 'react-i18next';

export function Profile({ user }) {
  const { t } = useTranslation();
  return (
    <form className="profile-form" data-testid="profile">
      <h1>{t('profile.title')}</h1>
      <label htmlFor="name">{t('profile.name')}</label>
      <input id="name" defaultValue={user.name} />
      <label htmlFor="email">{t('profile.email')}</label>
      <input id="email" type="email" defaultValue={user.email} />
      <button type="submit">{t('settings.save')}</button>
    </form>
  );
}
