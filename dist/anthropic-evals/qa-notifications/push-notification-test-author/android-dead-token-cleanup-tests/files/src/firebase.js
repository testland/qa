'use strict';

const admin = require('firebase-admin');

admin.initializeApp(); // credentials from GOOGLE_APPLICATION_CREDENTIALS

module.exports = { messaging: admin.messaging() };
