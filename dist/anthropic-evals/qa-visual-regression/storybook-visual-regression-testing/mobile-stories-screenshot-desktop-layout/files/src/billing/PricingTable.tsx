import { useState } from 'react';

export function PricingTable({ plans }: PricingTableProps) {
  const [columns] = useState(() => (window.innerWidth < 768 ? 1 : plans.length));
  return (
    <div className="pricing" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
      {plans.map((p) => <PlanCard key={p.id} plan={p} />)}
    </div>
  );
}
