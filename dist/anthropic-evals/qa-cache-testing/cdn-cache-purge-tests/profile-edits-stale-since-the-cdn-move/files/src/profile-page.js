'use strict';

const { publicCacheHeaders } = require('./cache-headers');

function userTag(userId) {
  return `user-${userId}`;
}

function renderProfile(user) {
  return {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      ...publicCacheHeaders([userTag(user.id), 'profile-page']),
    },
    body: `<h1>${user.name}</h1><p>${user.bio}</p>`,
  };
}

module.exports = { renderProfile, userTag };
