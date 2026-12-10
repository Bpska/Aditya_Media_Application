import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

async function waitFor(action, name) {
  for (let retry = 0; retry < 100; retry++) {
    try {
      const value = await action();
      if (value) return value;
    } catch {
      // The process or page may still be starting.
    }
    await delay(300);
  }
  throw new Error('Timed out waiting for ' + name);
}

export async function verifyAdminBrowser({ apiBase, email, password }) {
  const profile = await mkdtemp(join(tmpdir(), 'aditya-browser-'));
  const listener = createServer().listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const { port } = listener.address();
  await new Promise((resolveClose) => listener.close(resolveClose));
  const origin = 'http://127.0.0.1:' + port;
  const adminDir = resolve('../admin_nextjs');
  const admin = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], {
    cwd: adminDir, windowsHide: true, stdio: 'ignore',
    env: { ...process.env, API_BASE_URL: apiBase, COOKIE_SECURE: 'false' },
  });
  let chrome;
  let socket;
  try {
    await waitFor(async () => (await fetch(origin + '/login')).ok, 'the Next.js login route');
    chrome = spawn(process.env.ADITYA_TEST_CHROME, [
      '--headless', '--disable-background-networking', '--no-first-run', '--disable-extensions',
      '--no-default-browser-check', '--user-data-dir=' + profile, '--remote-debugging-port=0', origin + '/login',
    ], { windowsHide: true, stdio: 'ignore' });
    const raw = await waitFor(() => readFile(join(profile, 'DevToolsActivePort'), 'utf8'), 'Chrome DevTools');
    const [debugPort] = raw.split('\n');
    const target = await waitFor(async () => {
      const tabs = await (await fetch('http://127.0.0.1:' + debugPort + '/json/list')).json();
      return tabs.find((tab) => tab.type === 'page' && tab.url === origin + '/login');
    }, 'the staff login page');
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await once(socket, 'open');
    let requestId = 0;
    const pending = new Map();
    socket.addEventListener('message', ({ data }) => {
      const reply = JSON.parse(data);
      const callback = pending.get(reply.id);
      if (callback) {
        pending.delete(reply.id);
        callback(reply);
      }
    });

    async function run(method, params) {
      const id = ++requestId;
      const result = await new Promise((resolveReply) => {
        pending.set(id, resolveReply);
        socket.send(JSON.stringify({ id, method, params }));
      });
      assert(!result.error, result.error?.message);
      return result.result;
    }

    async function evaluate(expression) {
      const result = await run('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      assert(!result.exceptionDetails, result.exceptionDetails?.text);
      return result.result.value;
    }

    await run('Page.navigate', { url: origin + '/login' });
    await waitFor(() => evaluate(
      `location.origin === ${JSON.stringify(origin)} && document.querySelector('input[type="email"]') !== null`,
    ), 'the loaded login form');
    const credentials = JSON.stringify({ email, password });
    const loginStatus = await evaluate(`fetch(${JSON.stringify(origin + '/api/auth/login')}, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(${credentials}),
    }).then((r) => r.status)`);
    assert.equal(loginStatus, 200);
    assert.equal(await evaluate("document.cookie.includes('am_at=')"), false);
    await run('Page.navigate', { url: origin + '/opportunities' });
    await waitFor(() => evaluate("document.body?.innerText.includes('Casting applications') && document.body?.innerText.includes('Integration audition')"), 'the dashboard listing and review row');
    const title = 'Browser fixture audition';
    const deadline = new Date(Date.now() + 7200000).toISOString().slice(0, 16);
    const fieldsOk = await evaluate(`(() => {
      const originalFetch = window.fetch;
      window.fetch = async (...args) => {
        const response = await originalFetch(...args);
        if (args[1]?.method === 'POST' && String(args[0]).endsWith('/admin/opportunities')) {
          window.__adityaSmokeResponse = { status: response.status, body: await response.clone().text() };
        }
        return response;
      };
      const form = document.querySelector('input[name="title"]').form;
      const values = { title: ${JSON.stringify(title)}, location: 'Cuttack', description: 'Disposable browser fixture',
        eligibility: 'Adults', deadline: ${JSON.stringify(deadline)}, status: 'published' };
      for (const [name, value] of Object.entries(values)) form.elements[name].value = value;
      const invalid = [...form.elements].filter((element) => element.validity && !element.validity.valid);
      if (invalid.length) return invalid.map((element) => element.name);
      form.requestSubmit();
      return [];
    })()`);
    assert.deepEqual(fieldsOk, [], 'The browser rejected form fields');
    const outcome = await waitFor(() => evaluate(`(() => {
      const notice = document.querySelector('[role="status"], [role="alert"]')?.textContent;
      return window.__adityaSmokeResponse || (notice?.includes('Opportunity saved.') ? { status: 201 } : null);
    })()`), 'the admin save request');
    assert.equal(outcome.status, 201, outcome.body);
    await waitFor(() => evaluate("document.body?.innerText.includes('Opportunity saved.')"), 'the admin save confirmation');
    const result = await (await fetch(apiBase + '/opportunities?search=' + encodeURIComponent(title))).json();
    assert.equal(result.data.items[0]?.title, title);
    await run('Network.enable', {});
    const dashboardResponses = [];
    socket.addEventListener('message', ({ data }) => {
      const event = JSON.parse(data);
      const response = event.method === 'Network.responseReceived' ? event.params.response : null;
      if (response?.url.startsWith(origin + '/api/admin/')) dashboardResponses.push(response);
    });
    const sections = [
      '/overview', '/opportunities', '/articles', '/articles/new', '/articles/categories',
      '/images', '/moderation', '/villages', '/events', '/greetings', '/astrology',
      '/polls', '/quizzes', '/rewards', '/shorts', '/troupes', '/notifications',
      '/streaks', '/staff', '/users', '/insurance', '/legal', '/settings',
    ];
    for (const section of sections) {
      const start = dashboardResponses.length;
      await run('Page.navigate', { url: origin + section });
      await waitFor(() => evaluate(`location.pathname === ${JSON.stringify(section)} && !!document.querySelector('main h1, main h2')`), section);
      await delay(450);
      const failures = dashboardResponses.slice(start).filter(({ status }) => status >= 400);
      assert.deepEqual(failures.map(({ status, url }) => [status, new URL(url).pathname]), [], section + ' data requests');
    }
    console.log('Chrome navigation passed for ' + sections.length + ' admin screens.');

    await run('Page.navigate', { url: origin + '/images' });
    await waitFor(() => evaluate("document.querySelector('input[name=image]') !== null"), 'image upload form');
    await evaluate(`(() => {
      const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j1u8AAAAASUVORK5CYII=';
      const file = new File([Uint8Array.from(atob(png), c => c.charCodeAt(0))], 'browser-cover.png', {type: 'image/png'});
      const files = new DataTransfer();
      files.items.add(file);
      const input = document.querySelector('input[name=image]');
      input.files = files.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await waitFor(() => evaluate("document.querySelector('button[type=submit]:not(:disabled)') !== null"), 'enabled image upload');
    await evaluate("document.querySelector('input[name=image]').form.requestSubmit()");
    await waitFor(() => evaluate("document.querySelector('main')?.innerText.includes('browser-cover.png')"), 'uploaded image in the library');
    await waitFor(() => evaluate("Array.from(document.querySelectorAll('main img')).some(img => img.complete && img.naturalWidth > 0)"), 'binary image preview');
    console.log('Chrome verified an uploaded image and its preview through the admin proxy.');

    await run('Page.navigate', { url: origin + '/articles/new' });
    await waitFor(() => evaluate("document.querySelector('select[name=categoryId]')?.options.length > 1"), 'blog editor categories');
    const blogTitle = 'Browser blog with cover';
    await evaluate("document.querySelector('input[name=title]').focus()");
    await run('Input.insertText', { text: blogTitle });
    await evaluate("document.querySelector('#body').focus()");
    await run('Input.insertText', { text: 'A disposable blog publishing fixture.' });
    await evaluate("Array.from(document.querySelectorAll('main button')).find(button => button.textContent.trim() === 'Choose image').click()");
    await waitFor(() => evaluate("Array.from(document.querySelectorAll('main button')).some(button => button.textContent.trim() === 'Use image')"), 'cover chooser images');
    await evaluate("Array.from(document.querySelectorAll('main button')).find(button => button.textContent.trim() === 'Use image').click()");
    await waitFor(() => evaluate("document.querySelector('img[alt=\"Current image preview\"]') !== null && document.querySelector('input[name=slug]').value === 'browser-blog-with-cover'"), 'selected cover and generated slug');
    await evaluate("Array.from(document.querySelectorAll('main button')).find(button => button.textContent.trim() === 'Publish now').click()");
    const published = await waitFor(() => evaluate(`(() => {
      const main = document.querySelector('main');
      if (location.pathname === '/articles' && main?.innerText.includes('Browser blog with cover')) return { ok: true };
      const alert = main?.querySelector('[role=alert]');
      if (alert?.textContent) return { ok: false, message: main.innerText };
      return null;
    })()`), 'published blog listing or validation response');
    assert(published.ok, published.message);
    const publicBlog = await (await fetch(apiBase + '/articles/browser-blog-with-cover')).json();
    assert.equal(publicBlog.data.title, blogTitle);
    assert.equal(publicBlog.data.coverMedia.originalUrl, 'browser-cover.png');
    console.log('Chrome verified choosing a cover and publishing a blog through the dashboard form.');

    console.log('Chrome smoke passed: staff login, HTTP-only cookie, admin list and queue, publish from dashboard to public API.');
  } finally {
    socket?.close();
    for (const child of [chrome, admin]) {
      if (child?.exitCode === null && child.signalCode === null) {
        const stopped = once(child, 'exit');
        child.kill();
        await stopped;
      }
    }
    await rm(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 100 });
  }
}
