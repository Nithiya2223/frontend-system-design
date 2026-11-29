// permissions-policy.js: build a Permissions-Policy header from a readable object, and an iframe "allow" value.
// Run: node permissions-policy.js
const origin = (o) => (o === 'self' ? 'self' : `"${o}"`);
const header = (policy) => Object.entries(policy).map(([feature, list]) => `${feature}=(${list.map(origin).join(' ')})`).join(', ');

const policy = {
  camera: [],                         // nobody, not even this page
  microphone: [],
  geolocation: ['self'],              // this origin only
  payment: ['self', 'https://pay.example.com'],
  fullscreen: ['self'],
};
console.log('Permissions-Policy:', header(policy));
// An iframe only gets a feature if BOTH the page header allows it AND the iframe has an allow attribute for it:
console.log('<iframe allow="payment https://pay.example.com" src="https://pay.example.com/form"></iframe>');
console.log('Feature names change over time and differ between browsers. VERIFY each one in the browser you target.');
module.exports = { header };
