// Review capture harness: drives system Edge headless over the dev server
// and writes the review viewports into .impeccable/review/.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(root, '.impeccable', 'review');
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
});

async function capture(name, { theme = 'light', currentSession = 's1', viewport = { width: 1440, height: 900 }, navigate = null, fresh = false, idb = false, clickHistory = false } = {}) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.addInitScript(({ theme, currentSession, idb }) => {
    const now = Date.now();
    const sessions = [
      { id: 's1', title: 'Debug React re-render loop', timestamp: now - 3600e3, messages: [
        { role: 'user', content: "Explain why my React component re-renders even though its props didn't change — and give me the three fixes in order of effort." },
        { role: 'assistant', content: "## Re-renders without changed props\n\nA parent re-render cascades into every child unless the child is memoized or its identity is stabilized. Three causes cover most cases.\n\n1. **Cheap:** wrap the component in React.memo and verify props are primitive.\n2. **Medium:** stabilize callbacks and objects with useCallback / useMemo.\n3. **Structural:** lift state down so the mutating parent stops owning the subtree.\n\nHere is the memo pattern:\n\n```jsx\nconst Row = React.memo(function Row({ item, onSelect }) {\n  return (\n    <li onClick={() => onSelect(item.id)}>{item.label}</li>\n  );\n});\n```\n\nIf the parent passes a fresh arrow function each render, memo cannot help." }
      ]},
      { id: 's2', title: 'Draft Q3 launch email', timestamp: now - 7200e3, messages: [{ role: 'user', content: 'Draft an email to the team about the Q3 launch being two weeks late.' }] },
      { id: 's3', title: 'Quantum computing, plainly', timestamp: now - 86400e3, messages: [{ role: 'user', content: 'Explain quantum computing in simple terms.' }] }
    ];
    localStorage.setItem('groq_api_key', 'gsk_demo_key_for_screenshots');
    localStorage.setItem('chat_sessions', JSON.stringify(sessions));
    localStorage.setItem('current_session_id', currentSession);
    localStorage.setItem('aether_theme', theme);

    if (!idb) return;
    return new Promise((resolve) => {
      const req = indexedDB.open('TranscriptionDB', 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('transcriptions')) {
          db.createObjectStore('transcriptions', { keyPath: 'id' });
        }
      };
      req.onsuccess = (e) => {
        const db = e.target.result;
        const tx = db.transaction(['transcriptions'], 'readwrite');
        tx.objectStore('transcriptions').put({
          id: 1730180000000,
          text: 'Team standup, Tuesday morning. The launch checkpoint moves to Thursday. Design review is done. Nothing blocking engineering.',
          segments: [
            { start: 0.0, end: 4.2, text: 'Team standup, Tuesday morning.' },
            { start: 4.2, end: 9.8, text: 'The launch checkpoint moves to Thursday.' },
            { start: 9.8, end: 15.1, text: 'Design review is done. Nothing blocking engineering.' }
          ],
          fileName: 'standup-1028.webm',
          timestamp: new Date(now - 3600e3).toISOString(),
          model: 'whisper-large-v3',
          duration: 15.1
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      };
      req.onerror = () => resolve();
    });
  }, { theme, currentSession, idb });
  await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  if (navigate) {
    await page.getByRole('button', { name: navigate }).click();
    await page.waitForTimeout(1200);
  }
  if (clickHistory) {
    await page.getByText('standup-1028.webm').first().click();
    await page.waitForTimeout(800);
  }
  await page.screenshot({ path: join(outDir, name), fullPage: fresh });
  await context.close();
  console.log('captured', name);
}

await capture('desktop.png');
await capture('desktop-dark.png', { theme: 'dark' });
await capture('desktop-empty.png', { theme: 'dark', currentSession: 's-empty', fresh: true });
await capture('desktop-transcription.png', { theme: 'dark', navigate: 'Transcription' });
await capture('desktop-speech.png', { navigate: 'Speech' });
await capture('desktop-transcript-segments.png', { navigate: 'Transcription', idb: true, clickHistory: true });
await capture('mobile.png', { viewport: { width: 390, height: 844 }, currentSession: 's-empty', fresh: true });

await browser.close();
console.log('done');
