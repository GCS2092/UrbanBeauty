require('dotenv').config();
const { startTunnel } = require('./src/tunnel');
const { execSync } = require('child_process');

(async () => {
  // Générer Prisma Client au démarrage (sécurité en production)
  try {
    execSync('npx prisma generate', { stdio: 'inherit' });
  } catch (err) {
    console.error('Erreur lors de la génération de Prisma Client:', err.message);
  }

  if (process.env.SSH_HOST) {
    await startTunnel();
  }
  require('./server');
})();