'use strict';

const ROLES = ['admin', 'manager', 'member', 'read_only'];
const PLAN_FEATURES = {
  free: [],
  starter: ['api_access'],
  pro: ['sso', 'api_access', 'custom_branding'],
  enterprise: ['sso', 'audit_log', 'api_access', 'custom_branding', 'priority_support'],
};

const allow = () => ({ allowed: true, reason: null });
const deny = (reason) => ({ allowed: false, reason });

function canUse({ role, plan, feature, region }) {
  if (!ROLES.includes(role)) return deny('UNKNOWN_ROLE');
  const features = PLAN_FEATURES[plan];
  if (!features) return deny('UNKNOWN_PLAN');
  if (!features.includes(feature)) return deny('NOT_IN_PLAN');
  if (feature === 'sso' && region === 'cn') return deny('REGION_UNAVAILABLE');
  if (role === 'read_only' && (feature === 'api_access' || feature === 'audit_log')) {
    return deny('ROLE_FORBIDDEN');
  }
  if (feature === 'audit_log' && role === 'member') return deny('ROLE_FORBIDDEN');
  return allow();
}

module.exports = { canUse, ROLES, PLAN_FEATURES };
