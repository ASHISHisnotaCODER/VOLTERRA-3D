const { build } = require('esbuild');
const fs = require('node:fs');
const logo =
  'data:image/svg+xml;base64,' +
  fs.readFileSync('public/mark.svg').toString('base64');
const fonts = ['inter', 'space-grotesk', 'jetbrains-mono'].map(
  (x) => '@fontsource-variable/' + x,
);
const notices =
  fs.readFileSync('scene/packages/ATTRIBUTION.md', 'utf8') +
  '\n' +
  fs.readFileSync('scene/packages/LICENSE.md', 'utf8') +
  '\n' +
  [
    'react',
    'react-dom',
    'lucide-react',
    'three',
    'zustand',
    'scheduler',
    ...fonts,
  ]
    .map(
      (pkg) =>
        pkg +
        '\n' +
        fs.readFileSync('node_modules/' + pkg + '/LICENSE', 'utf8'),
    )
    .join('\n\n');
build({
  stdin: {
    loader: 'tsx',
    resolveDir: process.cwd(),
    contents: `
   import {createRoot} from 'react-dom/client'
   import App from './app/page'
   ${fonts.map((f) => "import '" + f + "/index.css'").join('\n')}
   import './app/style.css'
   createRoot(document.getElementById('app')).render(<App/>)
  `,
  },
  plugins: [
    {
      name: 'offline',
      setup(b) {
        b.onResolve({ filter: /^next\/dynamic$/ }, () => ({
          path: 'lazy',
          namespace: 'offline',
        }));
        b.onLoad({ filter: /.*/, namespace: 'offline' }, () => ({
          loader: 'tsx',
          resolveDir: process.cwd(),
          contents: `
      import {lazy, Suspense} from 'react'
      export default function dynamic(load){
        const Component=lazy(load)
        return props=><Suspense fallback={null}><Component {...props}/></Suspense>
      }
    `,
        }));
      },
    },
  ],
  outdir: '../scratch/dist',
  write: false,
  bundle: true,
  platform: 'browser',
  format: 'iife',
  jsx: 'automatic',
  minify: true,
  target: 'chrome110',
  loader: { '.woff2': 'dataurl' },
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'inline',
}).then(({ outputFiles }) => {
  const css = outputFiles.find((f) => f.path.endsWith('.css')).text;
  let js = outputFiles
    .find((f) => f.path.endsWith('.js'))
    .text.replaceAll('/mark.svg', logo);
  for (const png of fs.readdirSync('public/hardware'))
    js = js.replaceAll(
      '/hardware/' + png,
      'data:image/png;base64,' +
        fs.readFileSync('public/hardware/' + png).toString('base64'),
    );
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>VOLTERRA 3D • Energy Command Centre</title><link rel="icon" href="${logo}"><style>${css}</style></head><body><div id="app"></div><script>${js}</script><script type="text/plain" id="third-party-licenses">${notices}</script></body></html>`;
  fs.writeFileSync('../VOLTERRA-3D.html', html);
  fs.writeFileSync(
    '../VOLTERRA-Lime.html',
    html.replace(
      '<body>',
      '<body><script>if(!location.hash)location.hash="circuit-lab"</script>',
    ),
  );
});
