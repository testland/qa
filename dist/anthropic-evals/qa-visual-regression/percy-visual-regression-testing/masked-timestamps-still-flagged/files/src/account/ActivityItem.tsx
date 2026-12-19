export function ActivityItem({ event }: Props) {
  return (
    <li className="activity-item">
      <span className="activity-text">{event.summary}</span>
      <time className="activity-time" dateTime={event.at}>{formatRelative(new Date(event.at))}</time>
    </li>
  );
}
