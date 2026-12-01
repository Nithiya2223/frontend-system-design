// form-a11y.js: a form with placeholders and a form with labels, hints and errors wired up, as assistive technology sees them.
// Run: node form-a11y.js (needs Playwright). "name" is what is announced when the field gets focus, "description" is read after it.
const { launch, axNodes } = require('./lib');
const bad = `<form>
  <input type="text" placeholder="Email">
  <input type="password" placeholder="Password (8+ characters)">
  <div class="err" style="color:red">Enter a valid email</div>
  <div class="btn" onclick="submit()">Sign in</div></form>`;
const good = `<form novalidate>
  <p id="summary" role="alert" tabindex="-1">1 problem: Email must include an @ sign.</p>
  <div><label for="email">Email <span aria-hidden="true">*</span></label>
    <input id="email" name="email" type="email" autocomplete="email" required aria-invalid="true" aria-describedby="email-hint email-err">
    <small id="email-hint">We only use it to sign you in.</small><span id="email-err">Error: email must include an @ sign.</span></div>
  <div><label for="pw">Password</label>
    <input id="pw" name="password" type="password" autocomplete="current-password" required aria-describedby="pw-hint"><small id="pw-hint">At least 8 characters.</small></div>
  <fieldset><legend>Remember me for</legend><label><input type="radio" name="r" value="1"> One day</label><label><input type="radio" name="r" value="30"> 30 days</label></fieldset>
  <button type="submit">Sign in</button></form>`;
(async () => {
  const browser = await launch(); const page = await (await browser.newContext()).newPage();
  for (const [title, html] of [['A. placeholders only, error is just red text', bad], ['B. labels, hints and error linked to the fields', good]]) {
    await page.setContent(`<!doctype html><html lang="en"><title>Sign in</title><body>${html}`);
    console.log(`\n${title}`);
    for (const n of await axNodes(page)) {
      if (!['textbox', 'radio', 'button', 'group', 'alert'].includes(n.role)) continue;
      const flags = ['required', 'invalid'].filter((k) => n.props[k] && n.props[k] !== 'false').join(', ');
      console.log(`  ${n.role.padEnd(8)} name: ${JSON.stringify(n.name).padEnd(24)} ${flags ? `[${flags}] ` : ''}${n.description ? `description: ${JSON.stringify(n.description)}` : ''}`);
    }
  }
  console.log('\nIn A the placeholder is only a last-resort name (it vanishes when you type and is usually low contrast), the error is not tied to any field, and the "button" is not a control at all. In B each field has a real label, a hint and an error that are read after the name, and the state is announced.');
  await browser.close();
})();
