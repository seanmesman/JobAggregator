/**
 * Smoke Test pour l'Authentification (Register & Login)
 */

const API_URL = 'http://localhost:3000/api';
const testUser = {
  email: `auth-test-${Date.now()}@example.com`,
  password: 'Password123!'
};

async function runAuthTest() {
  console.log('🚀 Démarrage du Smoke Test Authentification...\n');

  try {
    // 1. Inscription
    console.log('1. Inscription...');
    const regRes = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser)
    });
    
    if (!regRes.ok) throw new Error(`Échec inscription: ${await regRes.text()}`);
    console.log('✅ Inscription réussie');

    // 2. Connexion
    console.log('\n2. Connexion...');
    const loginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser)
    });
    
    if (!loginRes.ok) throw new Error(`Échec connexion: ${await loginRes.text()}`);
    console.log('✅ Connexion réussie');

    // Vérification du cookie
    const cookie = loginRes.headers.get('set-cookie');
    if (!cookie) throw new Error('Pas de cookie JWT reçu');
    console.log('✅ Cookie JWT reçu');

    // 3. Vérification de la session (Me)
    console.log('\n3. Vérification /me...');
    const meRes = await fetch(`${API_URL}/auth/me`, {
      headers: { 'Cookie': cookie }
    });
    
    const meData = await meRes.json();
    if (meData.user.email === testUser.email) {
      console.log('✅ Session valide pour:', meData.user.email);
    } else {
      throw new Error('L\'utilisateur retourné ne correspond pas');
    }

    console.log('\n🏁 Test d\'authentification terminé avec succès !');

  } catch (error) {
    console.error('\n❌ TEST ÉCHOUÉ:', error.message);
    process.exit(1);
  }
}

runAuthTest();
