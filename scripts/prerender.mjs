import { readFile, writeFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

async function inlineStylesheets(html) {
  let output = html;
  for (const match of html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/g)) {
    const css = (await readFile(`dist${match[1]}`, 'utf8')).replace(/<\/style/gi, '<\\/style');
    output = output.replace(match[0], () => `<style>${css}</style>`);
  }
  return output;
}

const server = await createServer({
  appType: 'custom',
  server: { middlewareMode: true },
});

try {
  const { default: App } = await server.ssrLoadModule('/src/App.jsx');
  const html = await inlineStylesheets(await readFile('dist/index.html', 'utf8'));
  const root = '<div id="root"></div>';
  if (!html.includes(root)) throw new Error('Build output is missing the app root');

  const rendered = renderToString(createElement(App));
  await writeFile('dist/index.html', html.replace(root, () => `<div id="root">${rendered}</div>`));
} finally {
  await server.close();
}
