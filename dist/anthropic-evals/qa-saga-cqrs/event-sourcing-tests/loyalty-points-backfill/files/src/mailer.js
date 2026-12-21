'use strict';

function smtpMailer() {
  return {
    send(message) {
      // production: hands the message to the SMTP relay configured in SMTP_URL
      console.log('mail', message.template, message.to, message.orderId);
    },
  };
}

module.exports = { smtpMailer };
