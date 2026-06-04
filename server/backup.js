import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, 'database.db');
const backupsDir = path.resolve(__dirname, 'backups');

// S'assurer que le dossier backups existe
if (!fs.existsSync(backupsDir)) {
  fs.mkdirSync(backupsDir, { recursive: true });
}

/**
 * Effectue une sauvegarde de la base de données
 * @returns {Promise<string>} Le chemin du fichier de sauvegarde créé
 */
export function createBackup() {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(dbPath)) {
      return reject(new Error('La base de données n\'existe pas encore.'));
    }

    const date = new Date();
    const timestamp = date.toISOString()
      .replace(/T/, '_')
      .replace(/\..+/, '')
      .replace(/:/g, '-');
    const backupFileName = `database_backup_${timestamp}.db`;
    const destPath = path.join(backupsDir, backupFileName);

    fs.copyFile(dbPath, destPath, (err) => {
      if (err) {
        console.error('Erreur lors de la sauvegarde :', err.message);
        return reject(err);
      }
      console.log(`Sauvegarde automatique créée : ${backupFileName}`);
      
      // Nettoyer les anciennes sauvegardes (garder les 10 dernières)
      cleanOldBackups();
      
      resolve(backupFileName);
    });
  });
}

/**
 * Conserve uniquement les 10 sauvegardes les plus récentes
 */
function cleanOldBackups() {
  fs.readdir(backupsDir, (err, files) => {
    if (err) return;
    
    // Filtrer les fichiers de sauvegarde valides
    const backupFiles = files
      .filter(f => f.startsWith('database_backup_') && f.endsWith('.db'))
      .map(f => ({
        name: f,
        time: fs.statSync(path.join(backupsDir, f)).mtime.getTime()
      }))
      .sort((a, b) => b.time - a.time); // Trier par date décroissante (plus récent d'abord)
      
    if (backupFiles.length > 10) {
      const filesToDelete = backupFiles.slice(10);
      filesToDelete.forEach(f => {
        fs.unlink(path.join(backupsDir, f.name), (err) => {
          if (err) console.error(`Erreur suppression ancienne sauvegarde ${f.name}:`, err.message);
        });
      });
      console.log(`${filesToDelete.length} anciennes sauvegardes supprimées.`);
    }
  });
}

/**
 * Retourne la liste des sauvegardes disponibles
 */
export function getBackupsList() {
  return new Promise((resolve) => {
    fs.readdir(backupsDir, (err, files) => {
      if (err) return resolve([]);
      const list = files
        .filter(f => f.startsWith('database_backup_') && f.endsWith('.db'))
        .map(f => {
          const stats = fs.statSync(path.join(backupsDir, f));
          return {
            filename: f,
            createdAt: stats.mtime,
            size: stats.size
          };
        })
        .sort((a, b) => b.createdAt - a.createdAt);
      resolve(list);
    });
  });
}
