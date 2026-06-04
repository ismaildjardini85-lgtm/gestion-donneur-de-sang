import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import ConfirmationModal from '../components/ConfirmationModal';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  Download, 
  User, 
  Calendar, 
  MapPin, 
  Phone, 
  Droplet, 
  FileText,
  X,
  History,
  AlertCircle,
  FileSpreadsheet,
  FileCheck
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export default function DonorsPage() {
  const { apiFetch, isAdmin } = useAuth();
  
  // États de données
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // États de sélection / Drawer / Modals
  const [selectedDonor, setSelectedDonor] = useState(null); // Donneur sélectionné pour l'historique
  const [selectedDonorDonations, setSelectedDonorDonations] = useState([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isNewDonationModalOpen, setIsNewDonationModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [donorToDelete, setDonorToDelete] = useState(null);

  // États des formulaires
  const [donorForm, setDonorForm] = useState({
    nom: '',
    prenom: '',
    date_naissance: '',
    lieu_naissance: '',
    telephone: '',
    groupe_sanguin: 'O+',
    observations: '',
    // Champs pour le don initial (création donneur uniquement)
    numero_poche: '',
    date_don: new Date().toISOString().split('T')[0],
    donation_observations: ''
  });

  const [donationForm, setDonationForm] = useState({
    numero_poche: '',
    date_don: new Date().toISOString().split('T')[0],
    observations: ''
  });

  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Charger les donneurs
  const fetchDonors = async (searchVal = '') => {
    setLoading(true);
    try {
      const res = await apiFetch(`/donors?search=${searchVal}`);
      if (res.ok) {
        const data = await res.json();
        setDonors(data);
      }
    } catch (err) {
      console.error('Erreur chargement donneurs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonors(search);
    setCurrentPage(1);
  }, [search]);

  // Charger l'historique d'un donneur
  const fetchDonorHistory = async (donorId) => {
    try {
      const res = await apiFetch(`/donors/${donorId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedDonor(data.donor);
        setSelectedDonorDonations(data.donations);
      }
    } catch (err) {
      console.error('Erreur chargement historique:', err);
    }
  };

  // Ouvrir l'historique
  const handleOpenHistory = (donor) => {
    fetchDonorHistory(donor.id);
    setIsHistoryOpen(true);
  };

  // Soumettre l'ajout d'un donneur
  const handleAddDonor = async (e) => {
    e.preventDefault();
    setFormError('');
    
    // Validation
    if (!donorForm.nom || !donorForm.prenom || !donorForm.date_naissance || !donorForm.lieu_naissance || !donorForm.telephone) {
      setFormError('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    try {
      const res = await apiFetch('/donors', {
        method: 'POST',
        body: JSON.stringify(donorForm)
      });
      const data = await res.json();

      if (res.ok) {
        setFormSuccess('Donneur enregistré avec succès.');
        setTimeout(() => {
          setIsAddModalOpen(false);
          setFormSuccess('');
          // Réinitialiser le formulaire
          setDonorForm({
            nom: '',
            prenom: '',
            date_naissance: '',
            lieu_naissance: '',
            telephone: '',
            groupe_sanguin: 'O+',
            observations: '',
            numero_poche: '',
            date_don: new Date().toISOString().split('T')[0],
            donation_observations: ''
          });
          fetchDonors();
        }, 1500);
      } else {
        setFormError(data.message || 'Erreur lors de l\'enregistrement.');
      }
    } catch (err) {
      setFormError('Erreur de communication avec le serveur.');
    }
  };

  // Préparer et ouvrir la modification
  const handleOpenEdit = (donor, e) => {
    e.stopPropagation(); // Éviter d'ouvrir le tiroir d'historique
    setDonorForm({
      id: donor.id,
      nom: donor.nom,
      prenom: donor.prenom,
      date_naissance: donor.date_naissance,
      lieu_naissance: donor.lieu_naissance,
      telephone: donor.telephone,
      groupe_sanguin: donor.groupe_sanguin,
      observations: donor.observations || ''
    });
    setFormError('');
    setIsEditModalOpen(true);
  };

  // Soumettre la modification
  const handleEditDonor = async (e) => {
    e.preventDefault();
    setFormError('');

    try {
      const res = await apiFetch(`/donors/${donorForm.id}`, {
        method: 'PUT',
        body: JSON.stringify(donorForm)
      });
      const data = await res.json();

      if (res.ok) {
        setFormSuccess('Modifications enregistrées.');
        setTimeout(() => {
          setIsEditModalOpen(false);
          setFormSuccess('');
          fetchDonors();
          // Mettre à jour l'historique si ce donneur était ouvert
          if (selectedDonor && selectedDonor.id === donorForm.id) {
            fetchDonorHistory(donorForm.id);
          }
        }, 1500);
      } else {
        setFormError(data.message || 'Erreur lors de la modification.');
      }
    } catch (err) {
      setFormError('Erreur serveur.');
    }
  };

  // Préparer la suppression
  const handleOpenDelete = (donor, e) => {
    e.stopPropagation();
    setDonorToDelete(donor);
    setIsDeleteModalOpen(true);
  };

  // Confirmer la suppression
  const handleConfirmDelete = async () => {
    if (!donorToDelete) return;

    try {
      const res = await apiFetch(`/donors/${donorToDelete.id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        fetchDonors();
        if (selectedDonor && selectedDonor.id === donorToDelete.id) {
          setIsHistoryOpen(false);
          setSelectedDonor(null);
        }
      }
    } catch (err) {
      console.error('Erreur suppression:', err);
    }
  };

  // Ajouter un nouveau don
  const handleAddDonation = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!donationForm.numero_poche || !donationForm.date_don) {
      setFormError('Veuillez remplir le numéro de poche et la date.');
      return;
    }

    try {
      const res = await apiFetch(`/donors/${selectedDonor.id}/donations`, {
        method: 'POST',
        body: JSON.stringify(donationForm)
      });
      const data = await res.json();

      if (res.ok) {
        setFormSuccess('Nouveau don enregistré.');
        setTimeout(() => {
          setIsNewDonationModalOpen(false);
          setFormSuccess('');
          setDonationForm({
            numero_poche: '',
            date_don: new Date().toISOString().split('T')[0],
            observations: ''
          });
          // Rafraîchir l'historique
          fetchDonorHistory(selectedDonor.id);
        }, 1500);
      } else {
        setFormError(data.message || 'Erreur lors de l\'enregistrement.');
      }
    } catch (err) {
      setFormError('Erreur serveur.');
    }
  };

  // --- LOGIQUE EXPORTS ---

  // Export CSV
  const handleExportCSV = () => {
    if (donors.length === 0) return;
    
    let csvContent = "data:text/csv;charset=utf-8,\uFEFF";
    csvContent += "Nom,Prenom,Date de Naissance,Lieu de Naissance,Telephone,Groupe Sanguin,Observations\n";
    
    donors.forEach(d => {
      csvContent += `"${d.nom}","${d.prenom}","${d.date_naissance}","${d.lieu_naissance}","${d.telephone}","${d.groupe_sanguin}","${d.observations || ''}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `donneurs_de_sang_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export Excel
  const handleExportExcel = () => {
    if (donors.length === 0) return;

    const dataToExport = donors.map(d => ({
      'Nom': d.nom,
      'Prénom': d.prenom,
      'Date de Naissance': d.date_naissance,
      'Lieu de Naissance': d.lieu_naissance,
      'Téléphone': d.telephone,
      'Groupe Sanguin': d.groupe_sanguin,
      'Observations': d.observations || ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Donneurs');
    XLSX.writeFile(workbook, `donneurs_de_sang_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // Export PDF
  const handleExportPDF = () => {
    if (donors.length === 0) return;

    const doc = new jsPDF();
    doc.text('Liste des Donneurs de Sang - Centre de Transfusion', 14, 15);
    doc.setFontSize(10);
    doc.text(`Généré le : ${new Date().toLocaleString('fr-FR')}`, 14, 22);

    const columns = ['Nom', 'Prénom', 'Téléphone', 'Groupe', 'Né(e) le', 'Lieu de naissance'];
    const rows = donors.map(d => [
      d.nom,
      d.prenom,
      d.telephone,
      d.groupe_sanguin,
      d.date_naissance,
      d.lieu_naissance
    ]);

    autoTable(doc, {
      head: [columns],
      body: rows,
      startY: 28,
      theme: 'striped',
      headStyles: { fillColor: [220, 38, 38] } // Couleur rouge primaire de notre thème
    });

    doc.save(`donneurs_de_sang_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  // Pagination logic
  const totalPages = Math.ceil(donors.length / itemsPerPage);
  const currentDonors = donors.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="p-6 lg:p-8 space-y-8 flex-1 flex flex-col">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 m-0">Gestion des Donneurs</h2>
          <p className="text-sm text-slate-500 font-medium">Recherchez, ajoutez et gérez l'historique médical des donneurs</p>
        </div>
        
        {/* Actions panel */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Bouton Ajouter */}
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-red-600/10 hover:bg-red-700 hover:shadow-red-700/25 transition-all cursor-pointer active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            Nouveau Donneur
          </button>

          {/* Export dropdown */}
          <div className="relative group">
            <button className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm transition-all cursor-pointer">
              <Download className="h-4 w-4 text-slate-400" />
              Exporter
            </button>
            <div className="absolute right-0 top-full mt-1.5 hidden group-hover:flex flex-col w-48 rounded-xl border border-slate-100 bg-white p-1.5 shadow-lg z-30">
              <button 
                onClick={handleExportPDF}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-red-50 hover:text-red-600 transition-all cursor-pointer text-left w-full"
              >
                <FileCheck className="h-4 w-4 text-red-500" />
                Format PDF (.pdf)
              </button>
              <button 
                onClick={handleExportExcel}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-600 transition-all cursor-pointer text-left w-full"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
                Format Excel (.xlsx)
              </button>
              <button 
                onClick={handleExportCSV}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition-all cursor-pointer text-left w-full"
              >
                <FileText className="h-4 w-4 text-blue-500" />
                Format CSV (.csv)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Barre de recherche rapide */}
      <div className="relative w-full">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
          <Search className="h-5 w-5 text-slate-400" />
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Recherche rapide (Nom, Prénom, Téléphone, Groupe Sanguin...)"
          className="block w-full rounded-2xl border border-slate-200 bg-white py-4 pl-12 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:border-red-500 focus:ring-1 focus:ring-red-500 focus:outline-none transition-all shadow-sm"
        />
      </div>

      {/* Tableau des donneurs */}
      <div className="flex-1 rounded-3xl border border-slate-100 bg-white shadow-sm overflow-hidden flex flex-col justify-between">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-xs font-bold uppercase tracking-wider text-slate-500">
                <th className="py-4.5 px-6">Donneur</th>
                <th className="py-4.5 px-6">Téléphone</th>
                <th className="py-4.5 px-6 text-center">Groupe Sanguin</th>
                <th className="py-4.5 px-6">Naissance</th>
                <th className="py-4.5 px-6">Observations</th>
                <th className="py-4.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700 font-medium">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-400">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-red-600 border-t-transparent mx-auto mb-2" />
                    Chargement des donneurs...
                  </td>
                </tr>
              ) : currentDonors.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-400">
                    Aucun donneur trouvé
                  </td>
                </tr>
              ) : (
                currentDonors.map((donor) => (
                  <tr 
                    key={donor.id}
                    onClick={() => handleOpenHistory(donor)}
                    className="hover:bg-slate-50/70 transition-all cursor-pointer group"
                  >
                    {/* Nom Complet */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 group-hover:bg-red-50 text-slate-600 group-hover:text-red-600 transition-colors">
                          <User className="h-5 w-5" />
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 block">{donor.nom} {donor.prenom}</span>
                          <span className="text-xs text-slate-400">ID: #{donor.id}</span>
                        </div>
                      </div>
                    </td>

                    {/* Téléphone */}
                    <td className="py-4 px-6 text-slate-600">{donor.telephone}</td>

                    {/* Groupe Sanguin */}
                    <td className="py-4 px-6 text-center">
                      <span className={`inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-extrabold shadow-sm border ${
                        donor.groupe_sanguin.includes('+') 
                          ? 'bg-red-50 text-red-700 border-red-100' 
                          : 'bg-rose-50 text-rose-700 border-rose-100'
                      }`}>
                        {donor.groupe_sanguin}
                      </span>
                    </td>

                    {/* Naissance */}
                    <td className="py-4 px-6">
                      <span className="block font-semibold text-slate-800">{donor.date_naissance}</span>
                      <span className="text-[11px] text-slate-400 uppercase tracking-wide">à {donor.lieu_naissance}</span>
                    </td>

                    {/* Observations */}
                    <td className="py-4 px-6 max-w-xs truncate text-xs text-slate-400 font-medium">
                      {donor.observations || '—'}
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={(e) => handleOpenEdit(donor, e)}
                          title="Modifier"
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-900 hover:border-slate-300 transition-colors cursor-pointer"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={(e) => handleOpenDelete(donor, e)}
                          disabled={!isAdmin}
                          title={isAdmin ? "Supprimer" : "Suppression réservée à l'administrateur"}
                          className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                            isAdmin 
                              ? 'border-red-150 bg-red-50/30 text-red-500 hover:bg-red-50 hover:text-red-700' 
                              : 'border-slate-100 bg-slate-50 text-slate-300 cursor-not-allowed'
                          }`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4.5 bg-slate-50/50">
            <span className="text-xs text-slate-500 font-semibold">
              Page {currentPage} sur {totalPages} ({donors.length} donneurs au total)
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                Précédent
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                Suivant
              </button>
            </div>
          </div>
        )}
      </div>

      {/* --- DRAWERS ET MODALS --- */}

      {/* Tiroir d'historique (Sidebar Drawer) */}
      {isHistoryOpen && selectedDonor && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsHistoryOpen(false)}
          />
          
          <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10">
            <div className="pointer-events-auto w-screen max-w-md transform bg-white p-6 shadow-2xl transition-all duration-300 ease-in-out border-l border-slate-100 flex flex-col justify-between">
              
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2 text-slate-800">
                  <History className="h-5 w-5 text-red-500" />
                  <h3 className="text-base font-bold">Fiche & Historique de Dons</h3>
                </div>
                <button 
                  onClick={() => setIsHistoryOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Drawer Content */}
              <div className="flex-1 overflow-y-auto py-6 space-y-6">
                
                {/* Profil Donneur */}
                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4.5 space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-extrabold bg-red-600 text-white shadow-sm">
                      {selectedDonor.groupe_sanguin}
                    </span>
                    <div>
                      <h4 className="text-md font-bold text-slate-900">{selectedDonor.nom} {selectedDonor.prenom}</h4>
                      <p className="text-xs text-slate-400">Enregistré le : {new Date(selectedDonor.created_at).toLocaleDateString('fr-FR')}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-2 text-xs border-t border-slate-200/50">
                    <div className="space-y-1">
                      <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">Date de naissance</span>
                      <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {selectedDonor.date_naissance}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">Lieu de naissance</span>
                      <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {selectedDonor.lieu_naissance}
                      </div>
                    </div>
                    <div className="space-y-1 col-span-2">
                      <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">Téléphone</span>
                      <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        {selectedDonor.telephone}
                      </div>
                    </div>
                    {selectedDonor.observations && (
                      <div className="space-y-1 col-span-2">
                        <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">Observations médicales</span>
                        <p className="text-slate-600 bg-white p-2.5 rounded-xl border border-slate-250 text-xs italic font-medium leading-relaxed">
                          {selectedDonor.observations}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Historique des Dons */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Historique de dons</h4>
                    <span className="text-xs bg-slate-100 text-slate-600 font-extrabold px-2.5 py-1 rounded-full">
                      {selectedDonorDonations.length} {selectedDonorDonations.length > 1 ? 'dons' : 'don'}
                    </span>
                  </div>

                  {selectedDonorDonations.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4 bg-slate-50 rounded-xl italic">
                      Aucun don enregistré pour ce donneur.
                    </p>
                  ) : (
                    <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                      {selectedDonorDonations.map((donation, idx) => (
                        <div key={donation.id} className="relative pl-5 border-l-2 border-slate-100 pb-2">
                          <div className="absolute left-[-5px] top-1 h-2.5 w-2.5 rounded-full bg-red-500 ring-4 ring-white" />
                          <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-sm hover:border-slate-200 transition-colors">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span className="text-red-600">{donation.numero_poche}</span>
                              <span className="text-slate-400">{donation.date_don}</span>
                            </div>
                            {donation.observations && (
                              <p className="text-[11px] text-slate-400 font-medium italic mt-1.5">Obs: {donation.observations}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Action: Nouveau Don */}
              <div className="border-t border-slate-100 pt-4">
                <button
                  onClick={() => setIsNewDonationModalOpen(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3.5 text-sm font-semibold text-white shadow-md shadow-red-600/10 hover:bg-red-700 transition-all cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Ajouter un Nouveau Don
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* MODAL: Ajouter Donneur */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsAddModalOpen(false)} />
          
          <div className="relative w-full max-w-2xl transform overflow-hidden rounded-3xl bg-white p-6 md:p-8 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button 
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 rounded-lg p-1 hover:bg-slate-50 transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-xl font-bold text-slate-900">Enregistrer un Nouveau Donneur</h3>
            <p className="text-xs text-slate-400 mt-1 mb-6">Ajout du dossier et de la première poche prélevée</p>

            <form onSubmit={handleAddDonor} className="space-y-6">
              {formError && (
                <div className="flex items-center gap-3 rounded-xl bg-red-50 border border-red-100 p-4 text-sm text-red-600 font-medium">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
              {formSuccess && (
                <div className="flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-100 p-4 text-sm text-emerald-600 font-medium">
                  <AlertCircle className="h-5 w-5 shrink-0 text-emerald-500" />
                  <span>{formSuccess}</span>
                </div>
              )}

              {/* SECTION: Infos Personnelles */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1.5">Informations Personnelles</h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">Nom *</label>
                    <input
                      type="text"
                      required
                      value={donorForm.nom}
                      onChange={(e) => setDonorForm({...donorForm, nom: e.target.value})}
                      placeholder="Ex: Dupont"
                      className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">Prénom *</label>
                    <input
                      type="text"
                      required
                      value={donorForm.prenom}
                      onChange={(e) => setDonorForm({...donorForm, prenom: e.target.value})}
                      placeholder="Ex: Jean"
                      className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">Date de Naissance *</label>
                    <input
                      type="date"
                      required
                      value={donorForm.date_naissance}
                      onChange={(e) => setDonorForm({...donorForm, date_naissance: e.target.value})}
                      className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">Lieu de Naissance *</label>
                    <input
                      type="text"
                      required
                      value={donorForm.lieu_naissance}
                      onChange={(e) => setDonorForm({...donorForm, lieu_naissance: e.target.value})}
                      placeholder="Ex: Marseille"
                      className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">Numéro de Téléphone *</label>
                    <input
                      type="tel"
                      required
                      value={donorForm.telephone}
                      onChange={(e) => setDonorForm({...donorForm, telephone: e.target.value})}
                      placeholder="Ex: 0612345678"
                      className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">Groupe Sanguin *</label>
                    <select
                      value={donorForm.groupe_sanguin}
                      onChange={(e) => setDonorForm({...donorForm, groupe_sanguin: e.target.value})}
                      className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                    >
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(g => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-bold text-slate-500">Observations Donneur (optionnel)</label>
                    <textarea
                      value={donorForm.observations}
                      onChange={(e) => setDonorForm({...donorForm, observations: e.target.value})}
                      placeholder="Ex: Allergies, antecedents..."
                      className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all h-20 resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION: Premier Don */}
              <div className="space-y-4 pt-2">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1.5">Premier Don (optionnel)</h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">Numéro de poche de sang</label>
                    <input
                      type="text"
                      value={donorForm.numero_poche}
                      onChange={(e) => setDonorForm({...donorForm, numero_poche: e.target.value})}
                      placeholder="Ex: P-2026-0099"
                      className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">Date du don</label>
                    <input
                      type="date"
                      value={donorForm.date_don}
                      onChange={(e) => setDonorForm({...donorForm, date_don: e.target.value})}
                      className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-bold text-slate-500">Observations Don (optionnel)</label>
                    <input
                      type="text"
                      value={donorForm.donation_observations}
                      onChange={(e) => setDonorForm({...donorForm, donation_observations: e.target.value})}
                      placeholder="Ex: Tension 12/8, RAS"
                      className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Boutons formulaire */}
              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 shadow-md shadow-red-600/10 transition-all cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Modifier Donneur */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsEditModalOpen(false)} />
          
          <div className="relative w-full max-w-2xl transform overflow-hidden rounded-3xl bg-white p-6 md:p-8 shadow-2xl border border-slate-100">
            <button 
              onClick={() => setIsEditModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 rounded-lg p-1 hover:bg-slate-50 transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-xl font-bold text-slate-900">Modifier le dossier Donneur</h3>
            <p className="text-xs text-slate-400 mt-1 mb-6">Mise à jour des coordonnées personnelles</p>

            <form onSubmit={handleEditDonor} className="space-y-6">
              {formError && (
                <div className="flex items-center gap-3 rounded-xl bg-red-50 border border-red-100 p-4 text-sm text-red-600 font-medium">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
              {formSuccess && (
                <div className="flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-100 p-4 text-sm text-emerald-600 font-medium">
                  <AlertCircle className="h-5 w-5 shrink-0 text-emerald-500" />
                  <span>{formSuccess}</span>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500">Nom *</label>
                  <input
                    type="text"
                    required
                    value={donorForm.nom}
                    onChange={(e) => setDonorForm({...donorForm, nom: e.target.value})}
                    className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500">Prénom *</label>
                  <input
                    type="text"
                    required
                    value={donorForm.prenom}
                    onChange={(e) => setDonorForm({...donorForm, prenom: e.target.value})}
                    className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500">Date de Naissance *</label>
                  <input
                    type="date"
                    required
                    value={donorForm.date_naissance}
                    onChange={(e) => setDonorForm({...donorForm, date_naissance: e.target.value})}
                    className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500">Lieu de Naissance *</label>
                  <input
                    type="text"
                    required
                    value={donorForm.lieu_naissance}
                    onChange={(e) => setDonorForm({...donorForm, lieu_naissance: e.target.value})}
                    className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500">Numéro de Téléphone *</label>
                  <input
                    type="tel"
                    required
                    value={donorForm.telephone}
                    onChange={(e) => setDonorForm({...donorForm, telephone: e.target.value})}
                    className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500">Groupe Sanguin *</label>
                  <select
                    value={donorForm.groupe_sanguin}
                    onChange={(e) => setDonorForm({...donorForm, groupe_sanguin: e.target.value})}
                    className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-500">Observations Donneur</label>
                  <textarea
                    value={donorForm.observations}
                    onChange={(e) => setDonorForm({...donorForm, observations: e.target.value})}
                    className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all h-24 resize-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 shadow-md shadow-red-600/10 transition-all cursor-pointer"
                >
                  Sauvegarder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Ajouter Nouveau Don */}
      {isNewDonationModalOpen && selectedDonor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsNewDonationModalOpen(false)} />
          
          <div className="relative w-full max-w-md transform overflow-hidden rounded-3xl bg-white p-6 shadow-2xl border border-slate-100">
            <button 
              onClick={() => setIsNewDonationModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 rounded-lg p-1 hover:bg-slate-50 transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-xl font-bold text-slate-900">Enregistrer un Nouveau Don</h3>
            <p className="text-xs text-slate-450 mt-1 mb-6">Donneur: <span className="font-bold text-slate-800">{selectedDonor.nom} {selectedDonor.prenom}</span> (Groupe: {selectedDonor.groupe_sanguin})</p>

            <form onSubmit={handleAddDonation} className="space-y-5">
              {formError && (
                <div className="flex items-center gap-3 rounded-xl bg-red-50 border border-red-100 p-4 text-sm text-red-600 font-medium">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
              {formSuccess && (
                <div className="flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-100 p-4 text-sm text-emerald-600 font-medium">
                  <AlertCircle className="h-5 w-5 shrink-0 text-emerald-500" />
                  <span>{formSuccess}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Numéro de poche de sang *</label>
                <input
                  type="text"
                  required
                  value={donationForm.numero_poche}
                  onChange={(e) => setDonationForm({...donationForm, numero_poche: e.target.value})}
                  placeholder="Ex: P-2026-0100"
                  className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Date du don *</label>
                <input
                  type="date"
                  required
                  value={donationForm.date_don}
                  onChange={(e) => setDonationForm({...donationForm, date_don: e.target.value})}
                  className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Observations (optionnel)</label>
                <input
                  type="text"
                  value={donationForm.observations}
                  onChange={(e) => setDonationForm({...donationForm, observations: e.target.value})}
                  placeholder="Ex: Tension 13/8, RAS"
                  className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-red-500 focus:bg-white focus:outline-none transition-all"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setIsNewDonationModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 shadow-md shadow-red-600/10 transition-all cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRMATION DE SUPPRESSION */}
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Confirmer la suppression"
        message={`Êtes-vous sûr de vouloir supprimer le donneur "${donorToDelete?.nom} ${donorToDelete?.prenom}" ? Tous ses dons associés seront définitivement effacés.`}
      />

    </div>
  );
}
