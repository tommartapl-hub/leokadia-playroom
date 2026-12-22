// Every Polish letter must come from the app's own fonts, not a stand-in from the device.
// Usage: node tests/fonts.ts     (needs a build in dist/)
import { launch, openApp, serve } from './lib.ts';

const { url, server } = await serve(4193), b = await launch(), { p } = await openApp(b, url, 800, 600), bad: string[] = [];
const cdp = await p.context().newCDPSession(p); await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
for (const [family, weight] of [['Fredoka', 500], ['Fredoka', 600], ['Fredoka', 700], ['Nunito', 700]] as const) for (const c of 'ąćęłńóśźżĄĆĘŁŃÓŚŹŻaA') {
  await p.evaluate(async ({ family, weight, c }) => { let e = document.getElementById('fonttest'); if (!e) { e = document.createElement('div'); e.id = 'fonttest'; document.body.appendChild(e); } e.style.cssText = `position:fixed;left:0;top:0;font:${weight} 40px ${family},monospace`; e.textContent = c; await document.fonts.load(`${weight} 40px ${family}`, c); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }, { family, weight, c });
  const { root } = await cdp.send('DOM.getDocument'), { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#fonttest' });
  const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
  if (!fonts.length || fonts.some(f => !f.familyName.startsWith(family) && f.familyName !== 'Playroom Polish')) bad.push(`${c} (${family} ${weight}) uses ${fonts.map(f => f.familyName).join(', ')}`);
}
await b.close(); await server.close();
if (bad.length) { console.log('FAIL\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('PASS fonts: every Polish letter is in the app\'s own fonts');
