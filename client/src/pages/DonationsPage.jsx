import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import ConfirmationModal from '../components/ConfirmationModal';
import { 
  Search, 
  Trash2, 
  Download, 
  Calendar, 
  Droplet, 
  User,
  FileSpreadsheet,
  FileCheck,
  FileText
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export default function DonationsPage() {
  const { apiFetch, isAdmin } = useAuth();
  
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // États de suppression
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [donationToDelete, setDonationToDelete] = useState(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fetchDonations = async (searchVal = '') => {
    setLoading(true);
    try {
      const res = await apiFetch(`/donations?search=${searchVal}`);
      if (res.ok) {
        const data = await res.json();
        setDonations(data);
      }
    } catch (err) {
      console.error('Erreur chargement dons:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonations(search);
    setCurrentPage(1);
  }, [search]);

  // Préparer suppression
  const handleOpenDelete = (donation) => {
    setDonationToDelete(donation);
    setIsDeleteModalOpen(true);
  };

  // Confirmer suppression
  const handleConfirmDelete = async () => {
    if (!donationToDelete) return;

    try {
      const res = await apiFetch(`/donations/${donationToDelete.donation_id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        fetchDonations();
      }
    } catch (err) {
      console.error('Erreur suppression don:', err);
    }
  };

  // --- LOGIQUE EXPORTS ---
  
  // Export CSV
  const handleExportCSV = () => {
    if (donations.length === 0) return;
    
    let csvContent = "data:text/csv;charset=utf-8,\uFEFF";
    csvContent += "Numero de Poche,Date de Don,Donneur,Telephone,Groupe Sanguin,Observations\n";
    
    donations.forEach(d => {
      csvContent += `"${d.numero_poche}","${d.date_don}","${d.nom} ${d.prenom}","${d.telephone}","${d.groupe_sanguin}","${d.donation_observations || ''}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `poches_de_sang_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export Excel
  const handleExportExcel = () => {
    if (donations.length === 0) return;

    const dataToExport = donations.map(d => ({
      'Numéro de Poche': d.numero_poche,
      'Date du Don': d.date_don,
      'Donneur': `${d.nom} ${d.prenom}`,
      'Téléphone': d.telephone,
      'Groupe Sanguin': d.groupe_sanguin,
      'Observations': d.donation_observations || ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Dons');
    XLSX.writeFile(workbook, `poches_de_sang_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // Export PDF
  const handleExportPDF = () => {
    if (donations.length === 0) return;

    const doc = new jsPDF();
    doc.text('Registre des Poches de Sang Prélevées', 14, 15);
    doc.setFontSize(10);
    doc.text(`Généré le : ${new Date().toLocaleString('fr-FR')}`, 14, 22);

    const columns = ['Poche No', 'Date de Don', 'Donneur', 'Groupe', 'Téléphone', 'Observations'];
    const rows = donations.map(d => [
      d.numero_poche,
      d.date_don,
      `${d.nom} ${d.prenom}`,
      d.groupe_sanguin,
      d.telephone,
      d.donation_observations || ''
    ]);

    autoTable(doc, {
      head: [columns],
      body: rows,
      startY: 28,
      theme: 'striped',
      headStyles: { fillColor: [220, 38, 38] }
    });

    doc.save(`poches_de_sang_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  // Pagination
  const totalPages = Math.ceil(donations.length / itemsPerPage);
  const currentDonations = donations.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="p-6 lg:p-8 space-y-8 flex-1 flex flex-col">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 m-0">Historique Général des Dons</h2>
          <p className="text-sm text-slate-500 font-medium">Consultez et exportez le registre complet des prélèvements sanguins</p>
        </div>

        {/* Export panel */}
        <div className="relative group self-start md:self-auto">
          <button className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm transition-all cursor-pointer">
            <Download className="h-4 w-4 text-slate-400" />
            Exporter le Registre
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

      {/* Barre de recherche */}
      <div className="relative w-full">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
          <Search className="h-5 w-5 text-slate-400" />
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par Numéro de poche, Nom, Prénom ou Téléphone..."
          className="block w-full rounded-2xl border border-slate-200 bg-white py-4 pl-12 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:border-red-500 focus:ring-1 focus:ring-red-500 focus:outline-none transition-all shadow-sm"
        />
      </div>

      {/* Tableau des Dons */}
      <div className="flex-1 rounded-3xl border border-slate-100 bg-white shadow-sm overflow-hidden flex flex-col justify-between">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-xs font-bold uppercase tracking-wider text-slate-500">
                <th className="py-4.5 px-6">Numéro de Poche</th>
                <th className="py-4.5 px-6">Date du Prélèvement</th>
                <th className="py-4.5 px-6">Donneur</th>
                <th className="py-4.5 px-6 text-center">Groupe Sanguin</th>
                <th className="py-4.5 px-6">Observations prélèvement</th>
                {isAdmin && <th className="py-4.5 px-6 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="py-12 text-center text-slate-400">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-red-600 border-t-transparent mx-auto mb-2" />
                    Chargement des prélèvements...
                  </td>
                </tr>
              ) : currentDonations.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="py-12 text-center text-slate-400">
                    Aucun don trouvé dans le registre
                  </td>
                </tr>
              ) : (
                currentDonations.map((donation) => (
                  <tr 
                    key={donation.donation_id}
                    className="hover:bg-slate-50/50 transition-colors"
                  >
                    {/* Numéro de poche */}
                    <td className="py-4.5 px-6 font-bold text-red-600">
                      <div className="flex items-center gap-2">
                        <Droplet className="h-4 w-4 text-red-500" />
                        {donation.numero_poche}
                      </div>
                    </td>

                    {/* Date de don */}
                    <td className="py-4.5 px-6">
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        {donation.date_don}
                      </div>
                    </td>

                    {/* Donneur */}
                    <td className="py-4.5 px-6">
                      <div className="flex items-center gap-1.5 text-slate-900 font-bold">
                        <User className="h-4 w-4 text-slate-400" />
                        {donation.nom_complet}
                      </div>
                    </td>

                    {/* Groupe Sanguin */}
                    <td className="py-4.5 px-6 text-center">
                      <span className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold shadow-sm border ${
                        donation.groupe_sanguin.includes('+') 
                          ? 'bg-red-50 text-red-700 border-red-100' 
                          : 'bg-rose-50 text-rose-700 border-rose-100'
                      }`}>
                        {donation.groupe_sanguin}
                      </span>
                    </td>

                    {/* Observations */}
                    <td className="py-4.5 px-6 text-xs text-slate-500 italic max-w-xs truncate">
                      {donation.donation_observations || 'Aucune observation'}
                    </td>

                    {/* Action supprimer pour Admin */}
                    {isAdmin && (
                      <td className="py-4.5 px-6 text-right">
                        <button
                          onClick={() => handleOpenDelete(donation)}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-red-100 bg-red-50/30 text-red-500 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
                          title="Supprimer la poche"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4.5 bg-slate-50/50">
            <span className="text-xs text-slate-500 font-semibold">
              Page {currentPage} sur {totalPages} ({donations.length} poches au total)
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

      {/* CONFIRMATION DE SUPPRESSION */}
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Confirmer la suppression du prélèvement"
        message={`Êtes-vous sûr de vouloir supprimer la poche de sang n° "${donationToDelete?.numero_poche}" ? Cette action effacera ce don de l'historique.`}
      />
    </div>
  );
}
