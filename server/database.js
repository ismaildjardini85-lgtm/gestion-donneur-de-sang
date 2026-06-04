import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, 'database.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erreur lors de l\'ouverture de la base de données :', err.message);
  } else {
    console.log('Connecté à la base de données SQLite.');
  }
});

// Initialiser les tables
export function initDb() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Activer les clés étrangères
      db.run('PRAGMA foreign_keys = ON');

      // Table Utilisateurs
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          role TEXT CHECK(role IN ('administrateur', 'utilisateur')) NOT NULL,
          nom_complet TEXT NOT NULL
        )
      `);

      // Table Donneurs
      db.run(`
        CREATE TABLE IF NOT EXISTS donors (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nom TEXT NOT NULL,
          prenom TEXT NOT NULL,
          nom_complet TEXT NOT NULL,
          date_naissance TEXT NOT NULL,
          lieu_naissance TEXT NOT NULL,
          telephone TEXT NOT NULL,
          groupe_sanguin TEXT CHECK(groupe_sanguin IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')) NOT NULL,
          observations TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Index pour les donneurs
      db.run('CREATE INDEX IF NOT EXISTS idx_donors_nom_complet ON donors(nom_complet)');
      db.run('CREATE INDEX IF NOT EXISTS idx_donors_telephone ON donors(telephone)');
      db.run('CREATE INDEX IF NOT EXISTS idx_donors_groupe ON donors(groupe_sanguin)');

      // Table Dons
      db.run(`
        CREATE TABLE IF NOT EXISTS donations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          donneur_id INTEGER NOT NULL,
          numero_poche TEXT UNIQUE NOT NULL,
          date_don TEXT NOT NULL,
          observations TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (donneur_id) REFERENCES donors (id) ON DELETE CASCADE
        )
      `);

      // Index pour les dons
      db.run('CREATE INDEX IF NOT EXISTS idx_donations_poche ON donations(numero_poche)');
      db.run('CREATE INDEX IF NOT EXISTS idx_donations_date ON donations(date_don)');

      // Insérer les utilisateurs par défaut si inexistant
      db.get('SELECT COUNT(*) as count FROM users', [], async (err, row) => {
        if (err) return reject(err);
        if (row.count === 0) {
          const salt = await bcrypt.genSalt(10);
          const adminPassword = await bcrypt.hash('admin123', salt);
          const userPassword = await bcrypt.hash('user123', salt);

          db.run(
            `INSERT INTO users (username, password, role, nom_complet) VALUES (?, ?, ?, ?)`,
            ['admin', adminPassword, 'administrateur', 'Administrateur Principal'],
            (err) => { if (err) console.error('Erreur insertion admin:', err.message); }
          );

          db.run(
            `INSERT INTO users (username, password, role, nom_complet) VALUES (?, ?, ?, ?)`,
            ['user', userPassword, 'utilisateur', 'Agent de Saisie'],
            (err) => { if (err) console.error('Erreur insertion user:', err.message); }
          );

          console.log('Utilisateurs par défaut créés (admin / user).');
          
          // Insérer des données d'exemple pour les statistiques de départ
          seedMockData();
        }
        resolve();
      });
    });
  });
}

function seedMockData() {
  const donneursExemples = [
    { nom: 'Dupont', prenom: 'Jean', date_naissance: '1985-05-12', lieu_naissance: 'Paris', telephone: '0612345678', groupe_sanguin: 'O+', observations: 'Donneur régulier' },
    { nom: 'Martin', prenom: 'Marie', date_naissance: '1990-09-24', lieu_naissance: 'Lyon', telephone: '0687654321', groupe_sanguin: 'A-', observations: '' },
    { nom: 'Benali', prenom: 'Karim', date_naissance: '1993-02-18', lieu_naissance: 'Alger', telephone: '0550123456', groupe_sanguin: 'B+', observations: 'Légère fatigue après don' },
    { nom: 'Lefevre', prenom: 'Pierre', date_naissance: '1978-11-03', lieu_naissance: 'Marseille', telephone: '0711223344', groupe_sanguin: 'AB+', observations: '' },
    { nom: 'Aloui', prenom: 'Sarah', date_naissance: '1998-07-30', lieu_naissance: 'Oran', telephone: '0661998877', groupe_sanguin: 'O-', observations: 'Donneur universel' }
  ];

  donneursExemples.forEach((d) => {
    const nom_complet = `${d.nom} ${d.prenom}`;
    db.run(
      `INSERT INTO donors (nom, prenom, nom_complet, date_naissance, lieu_naissance, telephone, groupe_sanguin, observations) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [d.nom, d.prenom, nom_complet, d.date_naissance, d.lieu_naissance, d.telephone, d.groupe_sanguin, d.observations],
      function (err) {
        if (err) {
          console.error('Erreur insertion donneur exemple:', err.message);
          return;
        }
        const donorId = this.lastID;
        
        // Ajouter un historique de dons pour certains
        if (d.nom === 'Dupont') {
          db.run(`INSERT INTO donations (donneur_id, numero_poche, date_don, observations) VALUES (?, ?, ?, ?)`,
            [donorId, 'P-2026-0001', '2026-01-15', 'RAS']);
          db.run(`INSERT INTO donations (donneur_id, numero_poche, date_don, observations) VALUES (?, ?, ?, ?)`,
            [donorId, 'P-2026-0004', '2026-05-10', 'RAS']);
        } else if (d.nom === 'Martin') {
          db.run(`INSERT INTO donations (donneur_id, numero_poche, date_don, observations) VALUES (?, ?, ?, ?)`,
            [donorId, 'P-2026-0002', '2026-02-20', 'Tension OK']);
        } else if (d.nom === 'Benali') {
          db.run(`INSERT INTO donations (donneur_id, numero_poche, date_don, observations) VALUES (?, ?, ?, ?)`,
            [donorId, 'P-2026-0003', '2026-04-02', 'Se reposer 15min']);
        } else if (d.nom === 'Aloui') {
          db.run(`INSERT INTO donations (donneur_id, numero_poche, date_don, observations) VALUES (?, ?, ?, ?)`,
            [donorId, 'P-2026-0005', '2026-06-01', 'Très bon don']);
        }
      }
    );
  });
  console.log('Données d\'exemple insérées avec succès.');
}

export { db };
