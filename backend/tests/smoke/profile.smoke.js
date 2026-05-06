/**
 * Script de test rapide (Smoke Test) pour les routes de profil.
 * Ce script simule un flux utilisateur complet :
 * 1. Inscription
 * 2. Connexion (pour avoir le cookie)
 * 3. Récupération du profil
 * 4. Mise à jour du profil (avec déclenchement embedding)
 * 
 * Usage: node smoke-test-profile.js
 */

const API_URL = 'http://localhost:3000/api';
const testUser = {
  email: `test-${Date.now()}@example.com`,
  password: 'Password123!',
  name: 'Test User'
};

let cookie = '';

async function runTests() {
  console.log('🚀 Démarrage du test des routes profil...\n');

  try {
    // 1. Inscription
    console.log('1. Tentative d\'inscription...');
    const regRes = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser)
    });
    
    if (!regRes.ok) throw new Error(`Échec inscription: ${await regRes.text()}`);
    console.log('✅ Inscription réussie');

    // On récupère le cookie de la réponse
    cookie = regRes.headers.get('set-cookie');

    // 2. Récupération du profil (Initial)
    console.log('\n2. Récupération du profil initial...');
    const getRes = await fetch(`${API_URL}/users/profile`, {
      headers: { 'Cookie': cookie }
    });
    
    const getData = await getRes.json();
    if (!getRes.ok) throw new Error(`Échec GET profile: ${JSON.stringify(getData)}`);
    console.log('✅ Profil récupéré:', getData.user);

    // 3. Mise à jour du profil (Déclenche l'embedding)
    console.log('\n3. Mise à jour du profil (Bio + Skills)...');
    const updateData = {
      name: 'Lilian Développeur',
      bio: 'Développeur Fullstack passionné par Node.js et l\'IA.',
      skills: ['Node.js', 'React', 'PostgreSQL', 'Python']
    };

    const putRes = await fetch(`${API_URL}/users/profile`, {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Cookie': cookie 
      },
      body: JSON.stringify(updateData)
    });

    const putData = await putRes.json();
    if (!putRes.ok) throw new Error(`Échec PUT profile: ${JSON.stringify(putData)}`);
    console.log('✅ Profil mis à jour avec succès');
    console.log('ℹ️  Nouveau profil:', putData.user);

    // 4. Vérification finale
    console.log('\n4. Vérification finale des données...');
    const finalRes = await fetch(`${API_URL}/users/profile`, {
      headers: { 'Cookie': cookie }
    });
    const finalData = await finalRes.json();
    
    if (finalData.user.skills.length === 4 && finalData.user.name === 'Lilian Développeur') {
      console.log('✅ Test terminé avec succès ! Toutes les données sont cohérentes.');
      console.log('💡 Note: Vérifie les logs du serveur backend pour confirmer que "Embedding mis à jour" s\'est affiché.');
    } else {
      console.log('❌ Erreur: Les données récupérées ne correspondent pas aux données envoyées.');
    }

  } catch (error) {
    console.error('\n❌ TEST ÉCHOUÉ:', error.message);
  }
}

runTests();
