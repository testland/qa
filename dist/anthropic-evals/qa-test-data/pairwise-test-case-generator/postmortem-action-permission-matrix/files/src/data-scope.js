'use strict';

const PLAN_FEATURES = {
  free: ['usage_report', 'api_access', 'data_export'],
  starter: ['sso', 'usage_report', 'api_access', 'data_export'],
  pro: ['sso', 'audit_log', 'usage_report', 'api_access', 'data_export'],
  enterprise: ['sso', 'audit_log', 'usage_report', 'api_access', 'data_export'],
};

// How far the data behind a feature reaches for this user:
// 'org' > 'workspace' > 'self' > 'none'.
function dataScope({ role, plan, feature }) {
  if (!PLAN_FEATURES[plan].includes(feature)) return 'none';
  if (feature === 'audit_log') {
    if (role === 'admin') return 'org';
    if (role === 'manager') return 'workspace'; // INC-2291: pro used to return 'org'
    return 'none';
  }
  if (feature === 'usage_report') {
    if (role === 'admin') return 'org';
    if (role === 'manager') return 'workspace';
  }
  return 'self';
}

module.exports = { dataScope, PLAN_FEATURES };
