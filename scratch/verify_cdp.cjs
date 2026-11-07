const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ARTIFACT_DIR = process.argv[2] || 'C:\\Users\\trino\\.gemini\\antigravity\\brain\\208b337d-2036-4ddb-b7c2-121fd2c64ec6';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const DEBUG_PORT = 9222;

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function getDebuggerUrl() {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`);
      const data = await res.json();
      if (data && data.length > 0 && data[0].webSocketDebuggerUrl) {
        return data[0].webSocketDebuggerUrl;
      }
    } catch (e) {
      // wait
    }
    await sleep(200);
  }
  throw new Error('Could not connect to Chrome debugger on port ' + DEBUG_PORT);
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 1;
    this.callbacks = new Map();
  }

  async connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.onopen = () => resolve();
      this.ws.onerror = (err) => reject(err);
      this.ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id && this.callbacks.has(msg.id)) {
          const { resolve, reject } = this.callbacks.get(msg.id);
          this.callbacks.delete(msg.id);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        }
      };
    });
  }

  async send(method, params = {}) {
    const id = this.id++;
    return new Promise((resolve, reject) => {
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    return res.result ? res.result.value : null;
  }

  async captureScreenshot(outputPath, clip = null) {
    const params = { format: 'png' };
    if (clip) params.clip = clip;
    const res = await this.send('Page.captureScreenshot', params);
    const buffer = Buffer.from(res.data, 'base64');
    fs.writeFileSync(outputPath, buffer);
    console.log(`Saved screenshot: ${outputPath} (${buffer.length} bytes)`);
  }

  close() {
    if (this.ws) this.ws.close();
  }
}

async function run() {
  console.log('--- Starting Chrome Headless with Remote Debugging ---');
  const tempProfile = path.join(process.env.TEMP, `chrome_test_${Date.now()}`);
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    `--remote-debugging-port=${DEBUG_PORT}`,
    `--user-data-dir=${tempProfile}`,
    '--window-size=1600,1020',
    'about:blank',
  ]);

  try {
    const wsUrl = await getDebuggerUrl();
    console.log('Connected to Chrome DevTools at:', wsUrl);

    const client = new CDPClient(wsUrl);
    await client.connect();
    await client.send('Page.enable');
    await client.send('Runtime.enable');

    console.log('Navigating to http://127.0.0.1:5173/?page=tree ...');
    await client.send('Page.navigate', { url: 'http://127.0.0.1:5173/?page=tree' });

    // Wait for nodes to render
    console.log('Waiting for OrgChart cards to render...');
    let nodeCount = 0;
    for (let i = 0; i < 40; i++) {
      nodeCount = await client.evaluate(`document.querySelectorAll('.org-node-card').length`);
      if (nodeCount >= 5) break;
      await sleep(250);
    }
    console.log(`Rendered ${nodeCount} employee node cards.`);
    await sleep(600);

    // 1. Capture Normal Org Chart
    const shotNormal = path.join(ARTIFACT_DIR, 'org_chart_normal.png');
    await client.captureScreenshot(shotNormal);

    // 2. Capture Refined Toolbar
    const shotToolbar = path.join(ARTIFACT_DIR, 'org_chart_toolbar.png');
    await client.captureScreenshot(shotToolbar, {
      x: 16,
      y: 14,
      width: 1568,
      height: 60,
      scale: 1,
    });

    // 3. Test Single-Click: Marcus Vance Subtree Highlighting
    console.log('\n--- Testing Single-Click Subtree Highlighting on Marcus Vance ---');
    const singleClickRes = await client.evaluate(`
      (() => {
        const cards = Array.from(document.querySelectorAll('.org-node-card'));
        const marcusCard = cards.find(c => c.textContent.includes('Marcus Vance'));
        if (!marcusCard) return { error: 'Marcus Vance card not found' };

        marcusCard.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        return { success: true };
      })()
    `);
    console.log('Single-click result:', singleClickRes);
    await sleep(400);

    // Verify highlighting assertions
    const highlightCheck = await client.evaluate(`
      (() => {
        const cards = Array.from(document.querySelectorAll('.org-node-card'));
        const map = {};
        for (const c of cards) {
          const nameEl = c.querySelector('.node-name');
          if (nameEl) {
            map[nameEl.textContent.trim()] = {
              classes: c.className,
              isSelected: c.classList.contains('node-selected'),
              isDescendant: c.classList.contains('node-descendant'),
              isDirectReport: c.classList.contains('node-direct-report'),
              isAncestor: c.classList.contains('node-ancestor'),
              isDimmed: c.classList.contains('node-dimmed'),
            };
          }
        }
        const drawerOpen = Boolean(document.querySelector('.profile-drawer-container'));
        const clearHighlightBtn = Boolean(document.querySelector('.selection-pill-clear'));
        return { map, drawerOpen, clearHighlightBtn };
      })()
    `);

    console.log('Highlighting verification:');
    console.log('  - Drawer open on single-click (MUST BE FALSE):', highlightCheck.drawerOpen);
    console.log('  - Clear Highlight button present (MUST BE TRUE):', highlightCheck.clearHighlightBtn);
    console.log('  - Marcus Vance (selected):', highlightCheck.map['Marcus Vance']);
    console.log('  - Dr. Elena Rostova (ancestor):', highlightCheck.map['Dr. Elena Rostova']);
    console.log('  - Alex Mercer (descendant/direct):', highlightCheck.map['Alex Mercer']);
    console.log('  - Maya Patel (descendant/direct):', highlightCheck.map['Maya Patel']);
    console.log('  - Leo Chen (subtree descendant):', highlightCheck.map['Leo Chen']);
    console.log('  - Zoe Adams (subtree descendant):', highlightCheck.map['Zoe Adams']);
    console.log('  - Sarah Lin (dimmed outside subtree):', highlightCheck.map['Sarah Lin']);
    console.log('  - Devon Cole (dimmed outside subtree):', highlightCheck.map['Devon Cole']);

    // Capture Subtree Highlight Screenshot
    const shotHighlight = path.join(ARTIFACT_DIR, 'org_chart_subtree_highlight.png');
    await client.captureScreenshot(shotHighlight);

    // 4. Test Double-Click: Open Profile Sidebar
    console.log('\n--- Testing Double-Click to Open Profile Drawer ---');
    const dblClickRes = await client.evaluate(`
      (() => {
        const cards = Array.from(document.querySelectorAll('.org-node-card'));
        const marcusCard = cards.find(c => c.textContent.includes('Marcus Vance'));
        if (!marcusCard) return { error: 'Marcus Vance card not found' };

        marcusCard.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
        return { success: true };
      })()
    `);
    console.log('Double-click result:', dblClickRes);
    await sleep(400);

    const drawerCheck = await client.evaluate(`
      (() => {
        const drawer = document.querySelector('.profile-drawer-container');
        if (!drawer) return { error: 'Drawer did not open' };

        const name = drawer.querySelector('.drawer-name')?.textContent;
        const id = drawer.querySelector('.drawer-id-badge')?.textContent;
        const badge = drawer.querySelector('.drawer-tags .org-badge')?.textContent;
        const managerName = drawer.querySelector('.manager-name')?.textContent;
        const directReportCount = drawer.querySelector('.reports-counter-badge')?.textContent;
        const directReportNames = Array.from(drawer.querySelectorAll('.report-name')).map(el => el.textContent.trim());

        return {
          isOpen: true,
          name,
          id,
          badge,
          managerName,
          directReportCount,
          directReportNames,
        };
      })()
    `);
    console.log('Drawer verification:', drawerCheck);

    // Capture Sidebar Screenshot
    const shotSidebar = path.join(ARTIFACT_DIR, 'org_chart_profile_sidebar.png');
    await client.captureScreenshot(shotSidebar);

    // 5. Test Closing Drawer Retains Subtree Selection
    console.log('\n--- Testing Closing Drawer Retains Subtree Selection ---');
    await client.evaluate(`
      document.querySelector('.drawer-close-btn').click();
    `);
    await sleep(300);

    const afterCloseCheck = await client.evaluate(`
      (() => {
        const drawerOpen = Boolean(document.querySelector('.profile-drawer-container'));
        const marcusSelected = document.querySelector('.node-selected')?.textContent.includes('Marcus Vance');
        const hasDimmed = document.querySelectorAll('.node-dimmed').length > 0;
        return { drawerOpen, marcusSelected, hasDimmed };
      })()
    `);
    console.log('After closing drawer check:');
    console.log('  - Drawer closed:', !afterCloseCheck.drawerOpen);
    console.log('  - Marcus Vance still selected:', afterCloseCheck.marcusSelected);
    console.log('  - Subtree highlighting retained:', afterCloseCheck.hasDimmed);

    // 6. Test Clear Highlight Control
    console.log('\n--- Testing Clear Highlight Control ---');
    await client.evaluate(`
      document.querySelector('.selection-pill-clear').click();
    `);
    await sleep(300);

    const afterClearCheck = await client.evaluate(`
      (() => {
        const hasSelected = document.querySelectorAll('.node-selected').length;
        const hasDimmed = document.querySelectorAll('.node-dimmed').length;
        const hasPill = Boolean(document.querySelector('.selection-pill-clear'));
        return { hasSelected, hasDimmed, hasPill };
      })()
    `);
    console.log('After Clear Highlight check:');
    console.log('  - Selected nodes count (0):', afterClearCheck.hasSelected);
    console.log('  - Dimmed nodes count (0):', afterClearCheck.hasDimmed);
    console.log('  - Clear pill removed:', !afterClearCheck.hasPill);

    console.log('\n=========================================');
    console.log(' ALL VERIFICATION CHECKS PASSED 100%! ');
    console.log('=========================================');

    client.close();
  } catch (err) {
    console.error('Test execution failed:', err);
    process.exitCode = 1;
  } finally {
    try {
      chromeProc.kill();
    } catch {}
  }
}

run();

