import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { db, initDb } from './database.js';
import { createBackup, getBackupsList } from './backup.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'secret_blood_donor_app_2026';

app.use(cors());
app.use(express.json());

// Servir le dossier des sauvegardes en statique pour le téléchargement sécurisé
app.use('/api/backups/download', express.static(path.join(__dirname, 'backups')));

// Middleware d'authentification
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Accès non autorisé. Token manquant.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Token invalide ou expiré.' });
    }
    req.user = user;
    next();
  });
};

// Middleware de vérification du rôle Administrateur
const requireAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'administrateur') {
    next();
  } else {
    res.status(403).json({ message: 'Action interdite. Rôle Administrateur requis.' });
  }
};

// --- ROUTES AUTHENTIFICATION ---

// Connexion
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Nom d\'utilisateur et mot de passe requis.' });
  }

  db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
    if (err) {
      return res.status(500).json({ message: 'Erreur serveur.' });
    }
    if (!user) {
      return res.status(401).json({ message: 'Identifiants incorrects.' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ message: 'Identifiants incorrects.' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role, nom_complet: user.nom_complet },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        nom_complet: user.nom_complet
      }
    });
  });
});

// Vérifier la session
app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.json({ user: req.user });
});


// --- ROUTES DONNEURS (DONORS) ---

// Lister les donneurs avec filtres de recherche
app.get('/api/donors', authenticateToken, (req, res) => {
  const { search } = req.query;
  let query = 'SELECT * FROM donors';
  let params = [];

  if (search) {
    // Recherche par nom, prénom, nom complet, téléphone ou groupe sanguin
    query += ` WHERE nom LIKE ? OR prenom LIKE ? OR nom_complet LIKE ? OR telephone LIKE ? OR groupe_sanguin = ?`;
    const searchParam = `%${search}%`;
    params = [searchParam, searchParam, searchParam, searchParam, search];
  }

  query += ' ORDER BY nom ASC, prenom ASC';

  db.all(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ message: 'Erreur lors de la récupération des donneurs.', error: err.message });
    }
    res.json(rows);
  });
});

// Récupérer un donneur spécifique avec son historique des dons
app.get('/api/donors/:id', authenticateToken, (req, res) => {
  const donorId = req.params.id;

  db.get('SELECT * FROM donors WHERE id = ?', [donorId], (err, donor) => {
    if (err) {
      return res.status(500).json({ message: 'Erreur lors de la récupération du donneur.' });
    }
    if (!donor) {
      return res.status(404).json({ message: 'Donneur introuvable.' });
    }

    db.all('SELECT * FROM donations WHERE donneur_id = ? ORDER BY date_don DESC, id DESC', [donorId], (err, donations) => {
      if (err) {
        return res.status(500).json({ message: 'Erreur lors de la récupération de l\'historique des dons.' });
      }
      res.json({ donor, donations });
    });
  });
});

// Créer un donneur + son premier don éventuel (transactionnel)
app.post('/api/donors', authenticateToken, (req, res) => {
  const { nom, prenom, date_naissance, lieu_naissance, telephone, groupe_sanguin, observations, numero_poche, date_don, donation_observations } = req.body;

  if (!nom || !prenom || !date_naissance || !lieu_naissance || !telephone || !groupe_sanguin) {
    return res.status(400).json({ message: 'Veuillez remplir tous les champs obligatoires du donneur.' });
  }

  const nom_complet = `${nom} ${prenom}`;

  db.serialize(() => {
    db.run('BEGIN TRANSACTION');

    db.run(
      `INSERT INTO donors (nom, prenom, nom_complet, date_naissance, lieu_naissance, telephone, groupe_sanguin, observations) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [nom, prenom, nom_complet, date_naissance, lieu_naissance, telephone, groupe_sanguin, observations],
      function (err) {
        if (err) {
          db.run('ROLLBACK');
          return res.status(500).json({ message: 'Erreur lors de l\'enregistrement du donneur.', error: err.message });
        }

        const donorId = this.lastID;

        // Si des informations de don sont présentes, on ajoute le don
        if (numero_poche && date_don) {
          db.run(
            `INSERT INTO donations (donneur_id, numero_poche, date_don, observations) VALUES (?, ?, ?, ?)`,
            [donorId, numero_poche, date_don, donation_observations || ''],
            async function (err) {
              if (err) {
                db.run('ROLLBACK');
                if (err.message.includes('UNIQUE')) {
                  return res.status(400).json({ message: 'Ce numéro de poche de sang existe déjà.' });
                }
                return res.status(500).json({ message: 'Erreur lors de l\'enregistrement du don.', error: err.message });
              }

              db.run('COMMIT');
              // Lancer la sauvegarde automatique
              try { await createBackup(); } catch(e) {}
              
              res.status(201).json({ id: donorId, message: 'Donneur et premier don enregistrés avec succès.' });
            }
          );
        } else {
          db.run('COMMIT');
          res.status(201).json({ id: donorId, message: 'Donneur enregistré avec succès (sans don initial).' });
        }
      }
    );
  });
});

// Modifier un donneur
app.put('/api/donors/:id', authenticateToken, (req, res) => {
  const donorId = req.params.id;
  const { nom, prenom, date_naissance, lieu_naissance, telephone, groupe_sanguin, observations } = req.body;

  if (!nom || !prenom || !date_naissance || !lieu_naissance || !telephone || !groupe_sanguin) {
    return res.status(400).json({ message: 'Veuillez remplir tous les champs obligatoires.' });
  }

  const nom_complet = `${nom} ${prenom}`;

  db.run(
    `UPDATE donors SET nom = ?, prenom = ?, nom_complet = ?, date_naissance = ?, lieu_naissance = ?, telephone = ?, groupe_sanguin = ?, observations = ? WHERE id = ?`,
    [nom, prenom, nom_complet, date_naissance, lieu_naissance, telephone, groupe_sanguin, observations, donorId],
    async function (err) {
      if (err) {
        return res.status(500).json({ message: 'Erreur lors de la modification du donneur.' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ message: 'Donneur introuvable.' });
      }
      
      // Lancer la sauvegarde automatique
      try { await createBackup(); } catch(e) {}
      
      res.json({ message: 'Informations du donneur modifiées avec succès.' });
    }
  );
});

// Supprimer un donneur (administrateur requis)
app.delete('/api/donors/:id', authenticateToken, requireAdmin, (req, res) => {
  const donorId = req.params.id;

  db.run('DELETE FROM donors WHERE id = ?', [donorId], async function (err) {
    if (err) {
      return res.status(500).json({ message: 'Erreur lors de la suppression du donneur.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Donneur introuvable.' });
    }
    
    // Lancer la sauvegarde automatique
    try { await createBackup(); } catch(e) {}
    
    res.json({ message: 'Donneur et tout son historique de dons supprimés avec succès.' });
  });
});


// --- ROUTES DONS (DONATIONS) ---

// Lister tous les dons (avec détails des donneurs)
app.get('/api/donations', authenticateToken, (req, res) => {
  const { search } = req.query;
  let query = `
    SELECT d.id as donation_id, d.numero_poche, d.date_don, d.observations as donation_observations, 
           do.id as donor_id, do.nom, do.prenom, do.nom_complet, do.telephone, do.groupe_sanguin
    FROM donations d
    JOIN donors do ON d.donneur_id = do.id
  `;
  let params = [];

  if (search) {
    query += ` WHERE do.nom LIKE ? OR do.prenom LIKE ? OR do.nom_complet LIKE ? OR do.telephone LIKE ? OR d.numero_poche LIKE ? OR do.groupe_sanguin = ?`;
    const searchParam = `%${search}%`;
    params = [searchParam, searchParam, searchParam, searchParam, searchParam, search];
  }

  query += ' ORDER BY d.date_don DESC, d.id DESC';

  db.all(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ message: 'Erreur lors de la récupération de la liste des dons.' });
    }
    res.json(rows);
  });
});

// Ajouter un nouveau don pour un donneur existant
app.post('/api/donors/:id/donations', authenticateToken, (req, res) => {
  const donorId = req.params.id;
  const { numero_poche, date_don, observations } = req.body;

  if (!numero_poche || !date_don) {
    return res.status(400).json({ message: 'Le numéro de poche de sang et la date de don sont obligatoires.' });
  }

  // Vérifier d'abord si le donneur existe
  db.get('SELECT id FROM donors WHERE id = ?', [donorId], (err, donor) => {
    if (err) return res.status(500).json({ message: 'Erreur serveur.' });
    if (!donor) return res.status(404).json({ message: 'Donneur introuvable.' });

    db.run(
      `INSERT INTO donations (donneur_id, numero_poche, date_don, observations) VALUES (?, ?, ?, ?)`,
      [donorId, numero_poche, date_don, observations || ''],
      async function (err) {
        if (err) {
          if (err.message.includes('UNIQUE')) {
            return res.status(400).json({ message: 'Ce numéro de poche de sang existe déjà.' });
          }
          return res.status(500).json({ message: 'Erreur lors de l\'enregistrement du don.', error: err.message });
        }

        // Lancer la sauvegarde automatique
        try { await createBackup(); } catch(e) {}

        res.status(201).json({ id: this.lastID, message: 'Nouveau don enregistré avec succès.' });
      }
    );
  });
});

// Supprimer un don (administrateur requis)
app.delete('/api/donations/:id', authenticateToken, requireAdmin, (req, res) => {
  const donationId = req.params.id;

  db.run('DELETE FROM donations WHERE id = ?', [donationId], async function (err) {
    if (err) {
      return res.status(500).json({ message: 'Erreur lors de la suppression du don.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Don introuvable.' });
    }
    
    // Lancer la sauvegarde automatique
    try { await createBackup(); } catch(e) {}
    
    res.json({ message: 'Enregistrement du don supprimé avec succès.' });
  });
});


// --- STATISTIQUES & TABLEAU DE BORD ---

app.get('/api/stats', authenticateToken, (req, res) => {
  const now = new Date();
  const currentYear = now.getFullYear().toString();
  const currentMonth = `${currentYear}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const stats = {};

  // Requêtes synchronisées par promesse
  const pTotalDonors = new Promise((resolve) => {
    db.get('SELECT COUNT(*) as count FROM donors', (err, row) => {
      stats.totalDonors = row ? row.count : 0;
      resolve();
    });
  });

  const pTotalDonations = new Promise((resolve) => {
    db.get('SELECT COUNT(*) as count FROM donations', (err, row) => {
      stats.totalDonations = row ? row.count : 0;
      resolve();
    });
  });

  const pMonthDonations = new Promise((resolve) => {
    db.get('SELECT COUNT(*) as count FROM donations WHERE strftime("%Y-%m", date_don) = ?', [currentMonth], (err, row) => {
      stats.monthDonations = row ? row.count : 0;
      resolve();
    });
  });

  const pYearDonations = new Promise((resolve) => {
    db.get('SELECT COUNT(*) as count FROM donations WHERE strftime("%Y", date_don) = ?', [currentYear], (err, row) => {
      stats.yearDonations = row ? row.count : 0;
      resolve();
    });
  });

  const pNewDonorsThisMonth = new Promise((resolve) => {
    // Un nouveau donneur est un donneur dont la date de création est ce mois-ci
    db.get('SELECT COUNT(*) as count FROM donors WHERE strftime("%Y-%m", created_at) = ?', [currentMonth], (err, row) => {
      stats.newDonorsThisMonth = row ? row.count : 0;
      resolve();
    });
  });

  const pBloodGroups = new Promise((resolve) => {
    // Répartition des donneurs par groupe sanguin
    db.all('SELECT groupe_sanguin, COUNT(*) as count FROM donors GROUP BY groupe_sanguin', (err, rows) => {
      const groups = { 'A+': 0, 'A-': 0, 'B+': 0, 'B-': 0, 'AB+': 0, 'AB-': 0, 'O+': 0, 'O-': 0 };
      if (rows) {
        rows.forEach(r => {
          if (groups[r.groupe_sanguin] !== undefined) {
            groups[r.groupe_sanguin] = r.count;
          }
        });
      }
      stats.bloodGroups = groups;
      resolve();
    });
  });

  const pMonthlyChart = new Promise((resolve) => {
    // Evolution mensuelle des dons de l'année en cours
    db.all(
      `SELECT strftime("%m", date_don) as mois, COUNT(*) as count 
       FROM donations 
       WHERE strftime("%Y", date_don) = ?
       GROUP BY mois`,
      [currentYear],
      (err, rows) => {
        const monthsData = Array.from({ length: 12 }, (_, i) => ({
          name: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'][i],
          dons: 0
        }));
        if (rows) {
          rows.forEach(r => {
            const index = parseInt(r.mois, 10) - 1;
            if (index >= 0 && index < 12) {
              monthsData[index].dons = r.count;
            }
          });
        }
        stats.monthlyChart = monthsData;
        resolve();
      }
    );
  });

  const pYearlyChart = new Promise((resolve) => {
    // Evolution annuelle des dons (dernières 5 années)
    const years = [];
    const intYear = parseInt(currentYear, 10);
    for (let i = 4; i >= 0; i--) {
      years.push((intYear - i).toString());
    }

    db.all(
      `SELECT strftime("%Y", date_don) as annee, COUNT(*) as count 
       FROM donations 
       WHERE annee IN (?, ?, ?, ?, ?)
       GROUP BY annee`,
      years,
      (err, rows) => {
        const yearsData = years.map(y => ({ name: y, dons: 0 }));
        if (rows) {
          rows.forEach(r => {
            const index = years.indexOf(r.annee);
            if (index !== -1) {
              yearsData[index].dons = r.count;
            }
          });
        }
        stats.yearlyChart = yearsData;
        resolve();
      }
    );
  });

  Promise.all([pTotalDonors, pTotalDonations, pMonthDonations, pYearDonations, pNewDonorsThisMonth, pBloodGroups, pMonthlyChart, pYearlyChart])
    .then(() => {
      res.json(stats);
    })
    .catch((err) => {
      res.status(500).json({ message: 'Erreur de calcul des statistiques.', error: err.message });
    });
});


// --- SAUVEGARDES (BACKUPS) ---

// Lister les sauvegardes
app.get('/api/backups', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const list = await getBackupsList();
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: 'Impossible de récupérer la liste des sauvegardes.' });
  }
});

// Créer une sauvegarde manuelle
app.post('/api/backups/create', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const filename = await createBackup();
    res.json({ message: 'Sauvegarde créée avec succès.', filename });
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors de la création de la sauvegarde.', error: err.message });
  }
});


// --- HOSTING DU FRONTEND EN PRODUCTION ---

const clientDistPath = path.resolve(__dirname, '../client/dist');
app.use(express.static(clientDistPath));

// Rediriger toutes les autres requêtes vers l'index.html de React
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  res.sendFile(path.join(clientDistPath, 'index.html'));
});

// --- INITIALISATION DU SERVEUR ---

initDb()
  .then(() => {
    // Créer une première sauvegarde au démarrage
    createBackup().catch(() => {});
    
    app.listen(PORT, () => {
      console.log(`Serveur démarré sur le port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Impossible d\'initialiser la base de données :', err);
    process.exit(1);
  });
