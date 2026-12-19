# Request from iOS: background inbox sync

1. On **every** inbound message, including muted threads, send each of the
   user's iOS devices a silent push. We handle it in
   `application(_:didReceiveRemoteNotification:fetchCompletionHandler:)`.
2. Put the message itself in the push (`id`, `threadId`, `senderName`, `body`,
   `sentAt`) so the app can insert it into the local inbox without a network
   round trip. Each push = one message.
3. Include the current unread count as the badge in that same push, so the
   icon is right for muted threads too.
4. Please send it high priority so it arrives right away.

Our heaviest users get 200+ messages an hour in busy group threads.
