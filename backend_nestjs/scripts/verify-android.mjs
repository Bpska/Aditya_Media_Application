import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

export async function verifyAndroidApp({ changeHero }) {
  const serial = process.env.ADITYA_TEST_ANDROID_SERIAL;
  assert(/^emulator-\d+$/.test(serial), 'Use a disposable Android emulator.');
  const adbPath = resolve(process.env.ANDROID_HOME, 'platform-tools', 'adb.exe');
  const app = 'com.logisaar.adityamedia.aditya_media';
  const activity = app + '/.MainActivity';
  const apk = resolve('../flutter_app/build/app/outputs/flutter-apk/app-debug.apk');
  const path = '/sdcard/aditya-integration-' + Date.now() + '.xml';
  const adb = (...args) => execFileSync(adbPath, ['-s', serial, ...args], {
    encoding: 'utf8', windowsHide: true, timeout: 90000,
  }).trim();

  function boundsFor(xml, label) {
    const element = xml.match(/<node\b[^>]*>/g)?.find((node) =>
      [...node.matchAll(/(?:content-desc|text)="([^"]*)"/g)].some((attribute) => attribute[1].includes(label)),
    );
    const bounds = element?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
    if (!bounds) return null;
    const [left, top, right, bottom] = bounds.slice(1).map(Number);
    return [String(Math.round((left + right) / 2)), String(Math.round((top + bottom) / 2))];
  }

  async function find(...labels) {
    for (let retry = 0; retry < 30; retry++) {
      try {
        const dump = adb('shell', 'uiautomator', 'dump', path);
        if (!dump.includes('UI hierarchy dumped')) continue;
        const xml = adb('shell', 'cat', path);
        for (const label of labels) {
          const bounds = boundsFor(xml, label);
          if (bounds) return { label, bounds };
        }
        if (xml.includes("System UI isn't responding")) {
          const wait = boundsFor(xml, 'Wait');
          if (wait) adb('shell', 'input', 'tap', ...wait);
        }
      } catch {
        // UI Automator may briefly have no root window during a transition.
      }
      await delay(800);
    }
    throw new Error('Could not find Android element ' + labels.join(' or '));
  }

  let emulator;
  try {
    if (process.env.ADITYA_TEST_ANDROID_AVD) {
      let present = false;
      try { present = adb('get-state') === 'device'; } catch { /* newly allocated emulator port */ }
      assert(!present, 'Choose a dedicated unused emulator serial for this test');
      emulator = spawn(resolve(process.env.ANDROID_HOME, 'emulator', 'emulator.exe'), [
        '-avd', process.env.ADITYA_TEST_ANDROID_AVD, '-port', serial.slice(9),
        '-no-window', '-no-audio', '-no-snapshot-save', '-read-only', '-memory', '2048', '-cores', '2',
      ], { windowsHide: true, stdio: 'ignore' });
      let booted = false;
      for (let attempt = 0; attempt < 60; attempt++) {
        if (emulator.exitCode !== null) break;
        try { booted = adb('shell', 'getprop', 'sys.boot_completed') === '1'; } catch { /* during startup */ }
        if (booted) break;
        await delay(2000);
      }
      assert(booted, 'The isolated Android emulator failed to boot');
    }
    assert.equal(adb('shell', 'getprop', 'sys.boot_completed'), '1', 'Wait for the emulator to boot');
    assert.match(adb('install', '-r', apk), /Success/);
    await changeHero('Local live Android hero');
    adb('shell', 'am', 'start', '-W', '-n', activity);
    const entry = await find('Continue as Guest', 'Local live Android hero');
    if (entry.label === 'Continue as Guest') {
      adb('shell', 'input', 'tap', ...entry.bounds);
      await find('Local live Android hero');
    }
    await changeHero('Updated Android hero');
    adb('shell', 'input', 'keyevent', 'KEYCODE_HOME');
    await delay(600);
    adb('shell', 'am', 'start', '-n', activity);
    await find('Updated Android hero');
    console.log('Android guest smoke passed: app startup and live Home updates on resume without reinstall.');
  } finally {
    try { adb('shell', 'rm', '-f', path); } catch { /* emulator startup or connection failure */ }
    if (emulator) {
      try { adb('emu', 'kill'); } catch { /* emulator did not reach its monitor */ }
      if (emulator.exitCode === null) emulator.kill();
    }
  }
}
