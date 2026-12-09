import webpush from 'web-push';

const keys = webpush.generateVAPIDKeys();

console.log('\nWeb Push keys generated. Paste these into server/.env:\n');
console.log(`VAPID_PUBLIC_KEY=${keys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${keys.privateKey}`);
console.log('\nKeep the private key secret. Changing these keys invalidates existing subscriptions.\n');
