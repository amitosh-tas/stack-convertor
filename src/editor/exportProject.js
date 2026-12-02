const appSource = `import React, { useState } from 'react';
import pages from './pages.js';
import './site.css';

export default function App() {
  const [index, setIndex] = useState(0);
  const page = pages[index];
  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <nav style={{ padding: '10px 16px', display: 'flex', gap: 8, borderBottom: '1px solid #ddd', fontFamily: 'system-ui' }}>
        {pages.map((item, i) => (
          <button
            key={item.url}
            onClick={() => setIndex(i)}
            style={{ padding: '8px 12px', cursor: 'pointer', fontWeight: index === i ? 700 : 400 }}
          >
            {item.title || new URL(item.url).pathname}
          </button>
        ))}
      </nav>
      <iframe
        title={page.title}
        srcDoc={page.html}
        sandbox="allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="no-referrer"
        style={{ border: 0, flex: 1, width: '100%' }}
      />
    </div>
  );
}
`;

export async function downloadProject(host, pages) {
  const serialized = JSON.stringify(pages).replace(/</g, '\\u003c');
  const files = {
    'package.json': JSON.stringify({
      name: 'converted-react-site',
      version: '1.0.0',
      private: true,
      type: 'module',
      scripts: { dev: 'vite', build: 'vite build' },
      dependencies: {
        '@vitejs/plugin-react': '^4.3.4',
        vite: '^6.0.5',
        react: '^18.3.1',
        'react-dom': '^18.3.1',
      },
    }, null, 2),
    'index.html': '<!doctype html><html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/><title>Converted website</title></head><body><div id="root"></div><script type="module" src="/src/main.jsx"></script></body></html>',
    'src/main.jsx': "import React from 'react';import{createRoot}from'react-dom/client';import App from './App.jsx';createRoot(document.getElementById('root')).render(<App/>);",
    'src/App.jsx': appSource,
    'src/pages.js': `const pages=${serialized}; export default pages;`,
    'src/site.css': 'html,body,#root{margin:0;width:100%;height:100%;font-family:system-ui,sans-serif}*{box-sizing:border-box}button{background:#fff;border:1px solid #ddd;border-radius:4px}button:hover{background:#f4f6f3}',
    'README.md': '# Converted React website\n\nRun `npm install` and `npm run dev` to start. Captured page content and page navigation are included.',
  };

  const response = await fetch('/api/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: host + '-react', files }),
  });
  if (!response.ok) throw new Error('Export failed');

  const download = document.createElement('a');
  const objectUrl = URL.createObjectURL(await response.blob());
  download.href = objectUrl;
  download.download = host.replace(/[^a-z0-9-]/gi, '-') + '-react.zip';
  download.click();
  URL.revokeObjectURL(objectUrl);
}
