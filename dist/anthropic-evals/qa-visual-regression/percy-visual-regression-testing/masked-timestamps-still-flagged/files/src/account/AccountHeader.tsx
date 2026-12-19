export function AccountHeader({ user, lastLogin }: Props) {
  return (
    <header className="account-header">
      <h1>{user.displayName}</h1>
      <time data-testid="last-login" dateTime={lastLogin.toISOString()}>
        Last sign-in {formatRelative(lastLogin)}
      </time>
    </header>
  );
}
