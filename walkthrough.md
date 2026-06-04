# Guide d'Utilisation et Description de l'Application

L'application **DonneurVie** est désormais opérationnelle. Ce document récapitule l'implémentation et fournit les instructions pour tester et valider l'ensemble des fonctionnalités demandées.

---

## 🛠️ Technologies Utilisées
* **Frontend** : React.js (via Vite) + Tailwind CSS v4.
* **Graphiques** : Recharts (tracés interactifs et réactifs).
* **Exports** : 
  * PDF : `jspdf` et `jspdf-autotable`.
  * Excel : `xlsx` (SheetJS).
  * CSV : Génération native en Javascript.
* **Backend** : Node.js + Express (API REST sécurisée).
* **Base de données** : SQLite (`sqlite3` localisé dans `server/database.db`).
* **Sécurité** : JWT (JSON Web Tokens) pour la session et `bcryptjs` pour le hashage des mots de passe.

---

## 👥 Comptes de Test (Authentification)

Lors de la première initialisation de la base de données, deux comptes avec des rôles distincts ont été créés automatiquement pour vous permettre de tester les contrôles d'accès :

| Nom d'utilisateur | Mot de passe | Rôle | Droits d'accès |
| :--- | :--- | :--- | :--- |
| **`admin`** | **`admin123`** | Administrateur | Accès complet (lecture, écriture, modification, suppression, exports et sauvegardes de base de données). |
| **`user`** | **`user123`** | Utilisateur (Simple) | Accès opérationnel (création de donneurs, ajout de dons, recherche et historique). La suppression de donneurs/dons et la gestion des sauvegardes SQLite lui sont interdites. |

---

## 📝 Parcours de Vérification des Fonctionnalités

### 1. Authentification
1. Connectez-vous avec le compte `user` pour tester le mode standard, puis déconnectez-vous.
2. Connectez-vous avec le compte `admin` pour accéder à toutes les fonctionnalités d'administration.

### 2. Tableau de bord & Statistiques
* Des données d'exemple ont été pré-configurées pour remplir directement le tableau de bord au premier démarrage.
* Vous y trouverez 5 cartes indicateurs (KPI) et 2 sections de graphiques interactifs :
  * **Groupes Sanguins** : Un graphique en anneau (donut chart) montrant la répartition des donneurs par groupe sanguin (avec infobulle réactive au survol).
  * **Évolution des Dons** : Un graphique dynamique vous permettant de basculer en un clic entre la vue **Mensuelle** (évolution sur l'année en cours) et la vue **Annuelle** (évolution sur les 5 dernières années).

### 3. Gestion des Donneurs
* Accédez à l'onglet **Gestion Donneurs** pour afficher la liste des donneurs sous forme de tableau paginé.
* **Recherche instantanée** : Saisissez un nom, prénom, numéro de téléphone ou groupe sanguin dans la barre de recherche. La table se met à jour en temps réel à chaque touche pressée.
* **Nouveau Donneur (Formulaire)** : Cliquez sur le bouton "Nouveau Donneur" pour ouvrir le formulaire. Remplissez les données du donneur ainsi que sa première poche de sang prélevée.
* **Modification** : Cliquez sur l'icône de crayon d'une ligne pour modifier les informations personnelles.
* **Suppression** : Cliquez sur la poubelle rouge (disponible uniquement pour l'Administrateur) pour supprimer un donneur. Une boîte de dialogue de confirmation sécurisée s'affiche pour éviter toute suppression accidentelle.

### 4. Historique des Dons & Ajout de Nouveaux Dons
* Dans le tableau des donneurs, **cliquez sur n'importe quelle ligne** pour ouvrir le panneau latéral (tiroir) de la fiche du donneur.
* Ce tiroir affiche :
  * Les informations personnelles et médicales complètes du donneur.
  * L'historique chronologique complet de ses dons précédents (dates, numéros de poche, observations).
  * Un bouton **"Ajouter un Nouveau Don"**.
* Cliquez sur ce bouton pour ouvrir le formulaire de prélèvement. Il vous suffit d'indiquer le numéro de la nouvelle poche de sang et sa date (pré-remplie à aujourd'hui) sans avoir à ressaisir ses coordonnées.

### 5. Registre Global des Dons (Poches de Sang)
* L'onglet **Historique des Dons** répertorie l'ensemble des poches de sang prélevées dans le centre, avec le nom du donneur et son groupe sanguin associés.
* Vous pouvez y effectuer des recherches spécifiques (ex: chercher le numéro exact d'une poche de sang pour retrouver son donneur).

### 6. Exportations
* Depuis l'onglet **Gestion Donneurs** ou **Historique des Dons**, survolez le bouton **Exporter** pour télécharger les données instantanément au format :
  * **PDF** : Génère un document imprimable propre avec entête de la banque de sang.
  * **Excel** : Génère une feuille de calcul structurée (.xlsx).
  * **CSV** : Génère un fichier texte séparé par des virgules (.csv).

### 7. Sauvegardes Automatiques et Manuelles
* Connecté en tant qu'**administrateur**, l'onglet **Sauvegardes DB** s'affiche dans la barre latérale.
* Une copie de sauvegarde SQLite de la base de données est enregistrée automatiquement dans `server/backups/` après chaque création/modification ou lors du démarrage du serveur.
* Sur cette page, vous pouvez :
  * Visualiser la liste des sauvegardes (noms de fichiers horodatés, dates de création et tailles).
  * Cliquer sur **"Créer une Sauvegarde"** pour forcer une sauvegarde manuelle instantanée.
  * Cliquer sur **"Télécharger (.db)"** pour télécharger physiquement le fichier SQLite sur votre poste de travail.
