'use strict';

// Session user objects are plain objects built from the users table.
function canOpenAdminConsole(user) {
  return user.isAdmin === true;
}

module.exports = { canOpenAdminConsole };
