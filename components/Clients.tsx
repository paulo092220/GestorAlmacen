
import React, { useState } from 'react';
import { 
  Users, 
  Search, 
  X, 
  IdCard, 
  MapPin, 
  Phone, 
  Mail, 
  FileText, 
  AlertCircle,
  TrendingDown,
  UserPlus,
  Edit2,
  Trash2,
  CreditCard,
  History,
  DollarSign,
  Plus
} from 'lucide-react';
import { Client, Transaction } from '../types';

interface ClientsProps {
  clients: Client[];
  setClients: React.Dispatch<React.SetStateAction<Client[]>>;
}

const Clients: React.FC<ClientsProps> = ({ clients, setClients }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isDebtModalOpen, setIsDebtModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [selectedClientForHistory, setSelectedClientForHistory] = useState<Client | null>(null);
  const [selectedClientForDebt, setSelectedClientForDebt] = useState<Client | null>(null);

  const [debtAmount, setDebtAmount] = useState<number>(0);
  const [debtDescription, setDebtDescription] = useState<string>('');

  const [formData, setFormData] = useState({
    name: '',
    ci: '',
    address: '',
    contact: '',
    email: '',
    initialDebt: 0,
    footerNote: ''
  });

  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.ci.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    totalClients: clients.length,
    totalDebt: clients.reduce((acc, c) => acc + c.balance, 0),
    activeDebtors: clients.filter(c => c.balance > 0).length
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingClient) {
      setClients(prev => prev.map(c => 
        c.id === editingClient.id 
          ? { 
              ...c, 
              name: formData.name,
              ci: formData.ci,
              address: formData.address,
              contact: formData.contact,
              email: formData.email,
              footerNote: formData.footerNote
            } 
          : c
      ));
    } else {
      const newHistory: Transaction[] = [];
      if (formData.initialDebt > 0) {
        newHistory.push({
          id: 't-init-' + Date.now(),
          type: 'Cargo',
          amount: formData.initialDebt,
          description: 'Saldo inicial (Deuda Antigua)',
          date: new Date().toISOString().split('T')[0],
          resultingBalance: formData.initialDebt
        });
      }

      const newClient: Client = {
        id: 'c-' + Date.now(),
        name: formData.name,
        ci: formData.ci,
        address: formData.address,
        contact: formData.contact,
        email: formData.email,
        balance: formData.initialDebt,
        history: newHistory,
        footerNote: formData.footerNote
      };
      setClients(prev => [...prev, newClient]);
    }

    closeModal();
  };

  const handleAddManualDebt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientForDebt || debtAmount <= 0) return;
    const newBalance = selectedClientForDebt.balance + debtAmount;
    const newTransaction: Transaction = {
      id: 't-debt-' + Date.now(),
      type: 'Cargo',
      amount: debtAmount,
      description: debtDescription || 'Cargo manual de deuda',
      date: new Date().toISOString().split('T')[0],
      resultingBalance: newBalance
    };
    setClients(prev => prev.map(c => c.id === selectedClientForDebt.id ? { ...c, balance: newBalance, history: [newTransaction, ...c.history] } : c));
    setIsDebtModalOpen(false);
    setSelectedClientForDebt(null);
    setDebtAmount(0);
    setDebtDescription('');
  };

  const handleDeleteTransaction = (client: Client, transactionId: string) => {
    if (!confirm('¿Seguro que deseas eliminar esta transacción? El saldo se actualizará automáticamente.')) return;

    setClients(prevClients => prevClients.map(c => {
      if (c.id === client.id) {
        const trans = c.history.find(t => t.id === transactionId);
        if (!trans) return c;
        const newHistory = c.history.filter(t => t.id !== transactionId);
        const adjustment = trans.type === 'Cargo' ? -trans.amount : trans.amount;
        return {
          ...c,
          balance: Math.max(0, c.balance + adjustment),
          history: newHistory
        };
      }
      return c;
    }));

    setSelectedClientForHistory(prev => {
      if (!prev) return null;
      const trans = prev.history.find(t => t.id === transactionId);
      if (!trans) return prev;
      const adj = trans.type === 'Cargo' ? -trans.amount : trans.amount;
      return {
        ...prev,
        balance: Math.max(0, prev.balance + adj),
        history: prev.history.filter(t => t.id !== transactionId)
      };
    });
  };

  const openHistory = (client: Client) => {
    setSelectedClientForHistory(client);
    setIsHistoryModalOpen(true);
  };

  const openModal = (client?: Client) => {
    if (client) {
      setEditingClient(client);
      setFormData({
        name: client.name,
        ci: client.ci,
        address: client.address,
        contact: client.contact,
        email: client.email,
        initialDebt: 0, 
        footerNote: client.footerNote || ''
      });
    } else {
      setEditingClient(null);
      setFormData({
        name: '',
        ci: '',
        address: '',
        contact: '',
        email: '',
        initialDebt: 0,
        footerNote: ''
      });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingClient(null);
  };

  const deleteClient = (id: string) => {
    const client = clients.find(c => c.id === id);
    if (!client) return;
    
    if (client.balance > 0) {
      alert('No se puede eliminar un cliente con saldo pendiente. Debe saldar su cuenta primero.');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar a "${client.name}" permanentemente?`)) {
      setClients(prev => prev.filter(c => c.id !== id));
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-800 tracking-tight">Directorio de Clientes</h2>
          <p className="text-gray-500 font-medium">Gestión de cartera, saldos y notas personalizadas</p>
        </div>
        <button 
          onClick={() => openModal()}
          className="flex items-center gap-2 bg-green-600 px-6 py-3 rounded-2xl text-white font-black hover:bg-green-700 shadow-xl shadow-green-100 transition-all uppercase tracking-widest text-sm"
        >
          <UserPlus size={18} />
          Nuevo Cliente
        </button>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-4 bg-green-50 text-green-600 rounded-2xl">
            <Users size={24} />
          </div>
          <div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total Clientes</p>
            <h4 className="text-2xl font-black text-gray-800">{stats.totalClients}</h4>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-4 bg-red-50 text-red-600 rounded-2xl">
            <TrendingDown size={24} />
          </div>
          <div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Cuentas por Cobrar</p>
            <h4 className="text-2xl font-black text-red-600">${stats.totalDebt.toFixed(2)}</h4>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-4 bg-orange-50 text-orange-600 rounded-2xl">
            <CreditCard size={24} />
          </div>
          <div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Deudores Activos</p>
            <h4 className="text-2xl font-black text-gray-800">{stats.activeDebtors}</h4>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder="Buscar por nombre, CI o NIT..." 
            className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-green-500 outline-none transition-all font-medium text-gray-700"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-gray-700">
        {filteredClients.map(client => (
          <div key={client.id} className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 hover:shadow-xl transition-all group overflow-hidden flex flex-col">
            <div className="p-8">
              <div className="flex justify-between items-start mb-6">
                <div className="w-14 h-14 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center font-black text-xl">
                  {client.name.charAt(0)}
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Saldo</p>
                  <p className={`text-xl font-black ${client.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    ${client.balance.toFixed(2)}
                  </p>
                </div>
              </div>

              <h3 className="text-xl font-black text-gray-800 mb-2 truncate" title={client.name}>{client.name}</h3>
              
              <div className="space-y-2 mb-6">
                <div className="flex items-center gap-2 text-sm text-gray-500 font-medium">
                  <IdCard size={14} className="text-gray-400" />
                  <span>{client.ci || 'Sin CI/NIT'}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500 font-medium">
                  <Phone size={14} className="text-gray-400" />
                  <span>{client.contact || 'Sin teléfono'}</span>
                </div>
              </div>

              {client.footerNote && (
                <div className="p-4 bg-green-50 rounded-2xl border border-green-100 mb-6">
                  <p className="text-[10px] font-black text-green-400 uppercase tracking-widest mb-1 flex items-center gap-1">
                    <FileText size={10} /> Pie de Ticket
                  </p>
                  <p className="text-xs text-green-700 font-bold line-clamp-2 italic">"{client.footerNote}"</p>
                </div>
              )}
            </div>

            <div className="mt-auto px-8 pb-8 flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => openHistory(client)}
                  className="py-3 bg-gray-100 text-gray-600 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-green-50 hover:text-green-600 transition-all"
                >
                  <History size={14} /> Libro
                </button>
                <button 
                  onClick={() => { setSelectedClientForDebt(client); setIsDebtModalOpen(true); }}
                  className="py-3 bg-red-50 text-red-600 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-red-100 transition-all"
                >
                  <Plus size={14} /> Deuda
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => openModal(client)}
                  className="py-3 bg-gray-50 text-gray-600 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-indigo-50 hover:text-indigo-600 transition-all"
                >
                  <Edit2 size={14} /> Editar
                </button>
                <button 
                  onClick={() => deleteClient(client.id)}
                  className="py-3 bg-rose-50 text-rose-400 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-rose-600 hover:text-white transition-all opacity-40 group-hover:opacity-100"
                >
                  <Trash2 size={14} /> Eliminar
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* MODAL: CARGAR DEUDA MANUAL */}
      {isDebtModalOpen && selectedClientForDebt && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[220] p-4 text-gray-700">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md p-8 animate-in zoom-in-95">
            <h3 className="text-xl font-black mb-6 flex items-center gap-2"><Plus className="text-red-600"/> Cargar Deuda Manual</h3>
            <div className="bg-red-50 p-4 rounded-2xl mb-6 border border-red-100">
              <p className="text-xs text-red-400 font-bold uppercase mb-1">Cliente</p>
              <p className="font-black text-red-900">{selectedClientForDebt.name}</p>
              <p className="text-sm font-bold text-red-700 mt-1">Saldo Actual: ${selectedClientForDebt.balance.toFixed(2)}</p>
            </div>
            <form onSubmit={handleAddManualDebt} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">Monto de la Deuda</label>
                <input required autoFocus type="number" step="0.01" className="w-full bg-gray-50 border-2 border-red-100 rounded-2xl px-5 py-3 font-black text-red-700 text-2xl outline-none focus:border-red-500 transition-all" placeholder="0.00" value={debtAmount || ''} onChange={e => setDebtAmount(Number(e.target.value))} />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">Concepto / Descripción</label>
                <input required className="w-full bg-gray-50 border rounded-2xl px-5 py-4 font-bold text-gray-700 outline-none" placeholder="Ej: Préstamo, Flete, Ajuste..." value={debtDescription} onChange={e => setDebtDescription(e.target.value)} />
              </div>
              <button className="w-full py-5 bg-red-600 text-white rounded-[2rem] font-black uppercase shadow-xl hover:bg-red-700 transition-all">Confirmar Cargo</button>
              <button type="button" onClick={() => setIsDebtModalOpen(false)} className="w-full text-gray-400 font-bold text-xs uppercase mt-2">Cancelar</button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: LIBRO DE CUENTAS */}
      {isHistoryModalOpen && selectedClientForHistory && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[220] p-4 text-gray-700">
          <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col animate-in slide-in-from-bottom-8">
            <div className="p-8 border-b bg-gray-50 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-black text-gray-800">Historial de Cuentas</h3>
                <p className="text-sm text-gray-400 font-bold">{selectedClientForHistory.name}</p>
              </div>
              <button onClick={() => setIsHistoryModalOpen(false)} className="p-2 hover:bg-gray-200 rounded-full transition-all text-gray-400"><X /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-8 space-y-4">
              {selectedClientForHistory.history.length === 0 ? <div className="text-center py-20 text-gray-300 italic font-medium">No hay movimientos.</div> : 
                selectedClientForHistory.history.map(t => (
                  <div key={t.id} className="p-5 bg-gray-50 rounded-2xl border border-gray-100 flex justify-between items-center group/item hover:border-indigo-200 transition-all">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${t.type === 'Cargo' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                         {t.type === 'Cargo' ? <Plus size={20} /> : <DollarSign size={20} />}
                      </div>
                      <div>
                        <p className="font-bold text-gray-800 text-sm">{t.description}</p>
                        <p className="text-[10px] text-gray-400 font-bold uppercase">{t.date}</p>
                        {t.note && (
                          <p className="text-[11px] text-gray-500 font-bold italic mt-1 bg-white/50 p-2 rounded-lg border border-gray-100 leading-tight">
                            {t.note}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right shrink-0">
                        <p className={`font-black text-lg ${t.type === 'Cargo' ? 'text-red-600' : 'text-green-600'}`}>{t.type === 'Cargo' ? '+' : '-'}${t.amount.toFixed(2)}</p>
                        <p className="text-[9px] text-gray-400 font-black">Saldo: ${t.resultingBalance.toFixed(2)}</p>
                      </div>
                      <button 
                        onClick={() => handleDeleteTransaction(selectedClientForHistory, t.id)}
                        className="p-2 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover/item:opacity-100"
                        title="Eliminar movimiento"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))
              }
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREAR / EDITAR CLIENTE */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[210] p-4 text-gray-700 overflow-y-auto">
          <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-2xl p-8 animate-in zoom-in-95 my-auto">
            <div className="flex justify-between items-center mb-8">
               <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2">
                 {editingClient ? <Edit2 className="text-green-600" /> : <UserPlus className="text-green-600" />}
                 {editingClient ? 'Actualizar Cliente' : 'Nuevo Registro de Cliente'}
               </h3>
               <button onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors"><X/></button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-6">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="space-y-1">
                   <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Nombre Completo / Razón Social</label>
                   <input required className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 font-bold text-gray-700 outline-none focus:ring-2 focus:ring-green-500" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Ej: Tienda Maria" />
                 </div>
                 <div className="space-y-1">
                   <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">CI / NIT</label>
                   <input className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 font-bold text-gray-700 outline-none focus:ring-2 focus:ring-green-500" value={formData.ci} onChange={e => setFormData({...formData, ci: e.target.value})} placeholder="Ej: 1234567 LP" />
                 </div>
                 <div className="space-y-1">
                   <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Teléfono / Contacto</label>
                   <input className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 font-bold text-gray-700 outline-none focus:ring-2 focus:ring-green-500" value={formData.contact} onChange={e => setFormData({...formData, contact: e.target.value})} placeholder="+591 700000" />
                 </div>
                 <div className="space-y-1">
                   <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Email (Opcional)</label>
                   <input type="email" className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 font-bold text-gray-700 outline-none focus:ring-2 focus:ring-green-500" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} placeholder="ejemplo@correo.com" />
                 </div>
               </div>

               <div className="space-y-1">
                 <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Dirección de Entrega</label>
                 <textarea className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 font-bold text-gray-700 outline-none focus:ring-2 focus:ring-green-500 h-20 resize-none" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} placeholder="Calle... Nro..." />
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {!editingClient && (
                   <div className="space-y-1">
                     <label className="text-[10px] font-black text-red-400 uppercase tracking-widest flex items-center gap-1">
                       <AlertCircle size={10}/> Saldo Inicial (Deuda Antigua)
                     </label>
                     <input type="number" step="0.01" className="w-full bg-red-50 border border-red-100 rounded-xl p-4 font-black text-red-600 outline-none focus:ring-2 focus:ring-red-500" value={formData.initialDebt || ''} onChange={e => setFormData({...formData, initialDebt: Number(e.target.value)})} placeholder="0.00" />
                   </div>
                 )}
                 <div className={`space-y-1 ${editingClient ? 'md:col-span-2' : ''}`}>
                   <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1"><FileText size={10}/> Pie de Nota para Comprobantes</label>
                   <input className="w-full bg-green-50 border border-green-100 rounded-xl p-4 font-bold text-green-700 outline-none focus:ring-2 focus:ring-green-500" value={formData.footerNote} onChange={e => setFormData({...formData, footerNote: e.target.value})} placeholder="Ej: Pago contra entrega..." />
                 </div>
               </div>

               <div className="flex gap-4 mt-8">
                 <button type="button" onClick={closeModal} className="flex-1 py-4 border-2 rounded-2xl font-black text-xs text-gray-400 hover:bg-gray-100 uppercase tracking-widest">Cancelar</button>
                 <button type="submit" className="flex-1 py-4 bg-green-600 text-white rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-lg hover:bg-green-700 uppercase tracking-widest transition-all">
                   {editingClient ? 'Actualizar Cliente' : 'Registrar Cliente'}
                 </button>
               </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Clients;
