import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Old public links should continue to open after switching to hash routing.
const legacyRouteRedirects = {
  name: 'labpartner-legacy-routes',
  apply: 'build',
  generateBundle() {
    const routes = ['login', 'register', 'dashboard', 'find-partners', 'requests',
      'my-partners', 'partners', 'profile', 'profile/me', 'edit-profile', 'settings'];
    for (const route of routes) {
      const destination = '/#/' + route;
      const source = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>LabPartner Finder</title><script>location.replace(${JSON.stringify(destination)} + location.search);</script>
<meta http-equiv="refresh" content="0;url=${destination}"></head>
<body><a href="${destination}">Continue to LabPartner Finder</a></body></html>`;
      this.emitFile({ type: 'asset', fileName: route + '/index.html', source });
    }
  }
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), legacyRouteRedirects],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false
      }
    }
  }
});

