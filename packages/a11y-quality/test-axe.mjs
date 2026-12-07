import { JSDOM } from 'jsdom';
import axeCore from 'axe-core';

const html = `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><title>Test</title></head>
<body><img src="chart.png"></body></html>`;

const dom = new JSDOM(html, {
  url: 'http://localhost/test.html',
  runScripts: 'dangerously',
  pretendToBeVisual: true,
});

// Set globals on globalThis
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Element = dom.window.Element;
globalThis.Node = dom.window.Node;

// Also set on global for good measure
global.window = dom.window;
global.document = dom.window.document;

try {
  const results = await axeCore.run(dom.window.document, {
    runOnly: { type: 'tag', values: ['wcag2aa'] },
  });
  console.log(JSON.stringify(results.violations, null, 2));
} catch (e) {
  console.error(e);
}