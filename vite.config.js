import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Vite copie tout public/ dans dist/, y compris les réglages et données de test
// créés en local. On les retire du dossier à envoyer : sinon un envoi sur
// O2switch écraserait le vrai mot de passe, les vraies réalisations et les photos.
function nettoyerDonneesLocales() {
  let base = '/';
  return {
    name: 'nettoyer-donnees-locales',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    closeBundle() {
      const dist = 'dist';
      // L'adresse de base (« / » ou « /ludo/ ») doit aussi être connue d'Apache.
      const htaccess = join(dist, '.htaccess');
      writeFileSync(htaccess, readFileSync(htaccess, 'utf8').replace(/^RewriteBase .*$/m, `RewriteBase ${base}`));
      rmSync(join(dist, 'api', 'config.php'), { force: true });
      rmSync(join(dist, 'uploads'), { recursive: true, force: true });
      const donnees = join(dist, 'api', 'donnees');
      try {
        for (const fichier of readdirSync(donnees)) {
          if (fichier !== '.htaccess') rmSync(join(donnees, fichier), { recursive: true, force: true });
        }
      } catch {
        // pas de dossier donnees : rien à faire
      }
    },
  };
}

// En développement, l'API PHP tourne à côté avec « npm run api ».
export default defineConfig({
  plugins: [react(), nettoyerDonneesLocales()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
      '/uploads': 'http://localhost:8000',
    },
  },
});
