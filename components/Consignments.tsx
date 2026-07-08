
import React, { useState, useEffect } from 'react';
import { 
  PlusCircle,
  X,
  Printer,
  History,
  Wallet,
  Receipt,
  Trash2,
  DollarSign,
  Plus,
  ArrowRight,
  CheckCircle2,
  User,
  IdCard,
  MapPin,
  UserPlus,
  FileText,
  Phone,
  Mail,
  AlertCircle,
  Calendar,
  AlertTriangle,
  Search,
  Edit2,
  TrendingDown,
  ChevronRight,
  LayoutGrid,
  List,
  Layers,
  PhoneCall,
  ExternalLink
} from 'lucide-react';
import { Product, Client, Consignment, Transaction, TransactionItem, AppConfig, VoidRecord } from '../types';
import { getRealDateString } from '../services/timeService';

interface ConsignmentsProps {
  products: Product[];
  clients: Client[];
  setClients: React.Dispatch<React.SetStateAction<Client[]>>;
  consignments: Consignment[];
  setConsignments: React.Dispatch<React.SetStateAction<Consignment[]>>;
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  config: AppConfig;
  userRole: 'admin' | 'ventas';
  setVoidRecords: React.Dispatch<React.SetStateAction<VoidRecord[]>>;
}

const Consignments: React.FC<ConsignmentsProps> = ({ 
  products, 
  clients, 
  setClients, 
  consignments, 
  setConsignments, 
  setProducts,
  config,
  userRole,
  setVoidRecords
}) => {
  const [activeTab, setActiveTab] = useState<'lista' | 'nuevo' | 'saldos'>('lista');
  const [saldosViewMode, setSaldosViewMode] = useState<'lista' | 'postales' | 'detalles'>('lista');
  
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isDebtModalOpen, setIsDebtModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  
  const [searchTermSaldos, setSearchTermSaldos] = useState('');
  const [selectedClientForPayment, setSelectedClientForPayment] = useState<Client | null>(null);
  const [selectedClientForDebt, setSelectedClientForDebt] = useState<Client | null>(null);
  const [selectedClientForHistory, setSelectedClientForHistory] = useState<Client | null>(null);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentNote, setPaymentNote] = useState<string>('');
  
  const [debtAmount, setDebtAmount] = useState<number>(0);
  const [debtDescription, setDebtDescription] = useState<string>('');

  const [clientForm, setClientForm] = useState({
    name: '',
    ci: '',
    address: '',
    contact: '',
    email: '',
    initialDebt: 0,
    footerNote: ''
  });

  const [cart, setCart] = useState<TransactionItem[]>([]);
  const [deliveryForm, setDeliveryForm] = useState({
    clientId: '',
    productId: '',
    quantity: 1,
    pricePerUnit: 0,
    date: getRealDateString()
  });

  useEffect(() => {
    if (activeTab === 'nuevo') {
      setDeliveryForm(prev => ({ ...prev, date: getRealDateString() }));
    }
  }, [activeTab]);

  const [lastTicket, setLastTicket] = useState<{
    consignment: Consignment;
    client: Client;
    previousBalance: number;
    newTotal: number;
    isExisting?: boolean;
    customName?: string;
    customCI?: string;
    customAddress?: string;
    customDate?: string;
  } | null>(null);

  useEffect(() => {
    const product = products.find(p => p.id === deliveryForm.productId);
    if (product) {
      setDeliveryForm(prev => ({ ...prev, pricePerUnit: product.price }));
    }
  }, [deliveryForm.productId]);

  const addToCart = () => {
    const product = products.find(p => p.id === deliveryForm.productId);
    if (!product) return;
    
    const existing = cart.find(item => item.productId === product.id);
    if (deliveryForm.quantity <= 0 || (existing ? existing.quantity + deliveryForm.quantity : deliveryForm.quantity) > product.quantity) {
      alert('Stock insuficiente.');
      return;
    }

    if (existing) {
      setCart(cart.map(item => item.productId === product.id 
        ? { ...item, quantity: item.quantity + deliveryForm.quantity, subtotal: (item.quantity + deliveryForm.quantity) * item.pricePerUnit } 
        : item
      ));
    } else {
      setCart([...cart, {
        productId: product.id,
        productName: product.name,
        quantity: deliveryForm.quantity,
        pricePerUnit: deliveryForm.pricePerUnit,
        subtotal: deliveryForm.quantity * deliveryForm.pricePerUnit
      }]);
    }
    setDeliveryForm(prev => ({ ...prev, productId: '', quantity: 1 }));
  };

  const updatePriceInCart = (index: number, newPrice: number) => {
    setCart(cart.map((item, i) => i === index 
      ? { ...item, pricePerUnit: newPrice, subtotal: item.quantity * newPrice } 
      : item
    ));
  };

  const totalCart = cart.reduce((acc, item) => acc + item.subtotal, 0);

  const handleOpenPreview = () => {
    const client = clients.find(c => c.id === deliveryForm.clientId);
    if (!client || cart.length === 0) return;

    setLastTicket({
      consignment: {
        id: 'ticket-' + Date.now(),
        clientId: client.id,
        items: cart,
        totalPrice: totalCart,
        date: deliveryForm.date,
        status: 'Activo'
      },
      client: client,
      previousBalance: client.balance,
      newTotal: client.balance + totalCart,
      isExisting: false,
      customName: client.name,
      customCI: client.ci,
      customAddress: client.address,
      customDate: deliveryForm.date
    });

    setIsPreviewOpen(true);
  };

  const handleFinalizeAndPrint = () => {
    if (!lastTicket) return;

    if (lastTicket.isExisting) {
      setIsPreviewOpen(false);
      setTimeout(() => window.print(), 100);
      return;
    }

    const { consignment, client, newTotal, customDate } = lastTicket;
    const realDate = customDate || consignment.date;
    const realConsignment: Consignment = { ...consignment, id: 'tkt-' + Date.now(), date: realDate };

    // Generamos un resumen de los productos para la nota del historial
    const itemsSummary = consignment.items.map(i => `${i.quantity}x ${i.productName}`).join(', ');

    const newTransaction: Transaction = {
      id: 't-' + Date.now(),
      type: 'Cargo',
      amount: consignment.totalPrice,
      description: `Consignación registrada`,
      note: `Detalle: ${itemsSummary}`, // Detalle explícito de productos en el historial del cliente
      date: realDate,
      resultingBalance: newTotal,
      relatedId: realConsignment.id
    };

    // 1. Descontar Stock
    setProducts(prev => prev.map(p => {
      const item = consignment.items.find(i => i.productId === p.id);
      return item ? { ...p, quantity: p.quantity - item.quantity } : p;
    }));

    // 2. Actualizar Cliente (Saldo e Historial)
    setClients(prev => prev.map(c => c.id === client.id ? { 
      ...c, 
      balance: newTotal, 
      history: [newTransaction, ...c.history] 
    } : c));

    // 3. Registrar Consignación
    setConsignments(prev => [realConsignment, ...prev]);
    
    setIsPreviewOpen(false);
    setTimeout(() => {
      window.print();
      setLastTicket(null);
      setCart([]);
      setDeliveryForm({ clientId: '', productId: '', quantity: 1, pricePerUnit: 0, date: new Date().toISOString().split('T')[0] });
      setActiveTab('lista');
    }, 200);
  };

  const handleSaveClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingClient) {
      setClients(prev => prev.map(c => c.id === editingClient.id ? {
        ...c,
        name: clientForm.name,
        ci: clientForm.ci,
        address: clientForm.address,
        contact: clientForm.contact,
        email: clientForm.email,
        footerNote: clientForm.footerNote
      } : c));
      setEditingClient(null);
    } else {
      const newHistory: Transaction[] = [];
      if (clientForm.initialDebt > 0) {
        newHistory.push({
          id: 't-init-' + Date.now(),
          type: 'Cargo',
          amount: clientForm.initialDebt,
          description: 'Saldo inicial (Deuda Antigua)',
          date: new Date().toISOString().split('T')[0],
          resultingBalance: clientForm.initialDebt
        });
      }

      const newClient: Client = {
        id: 'c-' + Date.now(),
        name: clientForm.name,
        ci: clientForm.ci,
        address: clientForm.address,
        contact: clientForm.contact,
        email: clientForm.email,
        balance: clientForm.initialDebt,
        history: newHistory,
        footerNote: clientForm.footerNote
      };
      setClients(prev => [...prev, newClient]);
    }
    setIsClientModalOpen(false);
    setClientForm({ name: '', ci: '', address: '', contact: '', email: '', initialDebt: 0, footerNote: '' });
  };

  const openEditClient = (client: Client) => {
    setEditingClient(client);
    setClientForm({
      name: client.name,
      ci: client.ci,
      address: client.address,
      contact: client.contact,
      email: client.email,
      initialDebt: 0,
      footerNote: client.footerNote || ''
    });
    setIsClientModalOpen(true);
  };

  const handleDeleteConsignment = (cons: Consignment) => {
    const reason = prompt(`¿Anular consignación? Se devolverá el stock al inventario. Ingresa el motivo (o deja en blanco para cancelar):`);
    if (reason === null) return;
    
    setProducts(prev => prev.map(p => {
      const item = cons.items.find(i => i.productId === p.id);
      return item ? { ...p, quantity: p.quantity + item.quantity } : p;
    }));
    
    const client = clients.find(c => c.id === cons.clientId);
    const clientName = client ? client.name : 'Cliente Desconocido';
    
    setClients(prev => prev.map(c => {
      if (c.id === cons.clientId) {
        const newHistory = c.history.filter(t => t.relatedId !== cons.id);
        return { ...c, balance: c.balance - cons.totalPrice, history: newHistory };
      }
      return c;
    }));

    const newVoidRecord: VoidRecord = {
      id: crypto.randomUUID(),
      type: 'Consignacion',
      originalId: cons.id,
      clientName: clientName,
      total: cons.totalPrice,
      date: cons.date,
      deletedAt: getRealDateString(),
      reason: reason || 'Sin motivo',
      items: cons.items
    };

    setVoidRecords?.(prev => [newVoidRecord, ...prev]);
    setConsignments(prev => prev.filter(c => c.id !== cons.id));
  };

  const handleRegisterPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientForPayment || paymentAmount <= 0) return;
    const newBalance = Math.max(0, selectedClientForPayment.balance - paymentAmount);
    const newTransaction: Transaction = {
      id: 't-' + Date.now(),
      type: 'Abono',
      amount: paymentAmount,
      description: 'Pago recibido',
      note: paymentNote,
      date: new Date().toISOString().split('T')[0],
      resultingBalance: newBalance
    };
    setClients(prev => prev.map(c => c.id === selectedClientForPayment.id ? { ...c, balance: newBalance, history: [newTransaction, ...c.history] } : c));
    setIsPaymentModalOpen(false);
    setSelectedClientForPayment(null);
    setPaymentAmount(0);
    setPaymentNote('');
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

  const openHistory = (client: Client) => {
    setSelectedClientForHistory(client);
    setIsHistoryModalOpen(true);
  };

  const TicketLogo = () => (
    <div className="flex justify-center mb-4">
      <svg width="180" height="80" viewBox="0 0 200 100" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="100" cy="50" rx="90" ry="45" fill="none" stroke="black" strokeWidth="3"/>
        <ellipse cx="100" cy="50" rx="84" ry="39" fill="none" stroke="black" strokeWidth="1"/>
        <text x="50%" y="45%" dominantBaseline="middle" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize="22" fill="black">THE BROTHER'S</text>
        <text x="50%" y="65%" dominantBaseline="middle" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize="14" fill="black">CASH</text>
        <text x="50%" y="82%" dominantBaseline="middle" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="8" fill="black">- EST. 1990 -</text>
      </svg>
    </div>
  );

  const TicketBarcode = () => (
    <div className="flex flex-col items-center mt-6">
      <svg width="150" height="40" viewBox="0 0 150 40" xmlns="http://www.w3.org/2000/svg">
        <rect x="10" y="5" width="2" height="30" fill="black" />
        <rect x="15" y="5" width="4" height="30" fill="black" />
        <rect x="22" y="5" width="1" height="30" fill="black" />
        <rect x="25" y="5" width="3" height="30" fill="black" />
        <rect x="32" y="5" width="2" height="30" fill="black" />
        <rect x="38" y="5" width="5" height="30" fill="black" />
        <rect x="46" y="5" width="2" height="30" fill="black" />
        <rect x="52" y="5" width="1" height="30" fill="black" />
        <rect x="55" y="5" width="4" height="30" fill="black" />
        <rect x="62" y="5" width="2" height="30" fill="black" />
        <rect x="68" y="5" width="3" height="30" fill="black" />
        <rect x="74" y="5" width="5" height="30" fill="black" />
        <rect x="82" y="5" width="1" height="30" fill="black" />
        <rect x="85" y="5" width="4" height="30" fill="black" />
        <rect x="92" y="5" width="2" height="30" fill="black" />
        <rect x="98" y="5" width="3" height="30" fill="black" />
        <rect x="104" y="5" width="2" height="30" fill="black" />
        <rect x="110" y="5" width="5" height="30" fill="black" />
        <rect x="118" y="5" width="1" height="30" fill="black" />
        <rect x="122" y="5" width="4" height="30" fill="black" />
        <rect x="130" y="5" width="2" height="30" fill="black" />
        <rect x="136" y="5" width="3" height="30" fill="black" />
      </svg>
      <span className="text-[9px] font-bold mt-1">THE BROTHER'S</span>
    </div>
  );

  const filteredClientsSaldos = clients.filter(c => 
    c.name.toLowerCase().includes(searchTermSaldos.toLowerCase()) || 
    c.ci.toLowerCase().includes(searchTermSaldos.toLowerCase())
  );

  const totalPorCobrar = clients.reduce((acc, c) => acc + c.balance, 0);

  return (
    <div className="space-y-6">
      {/* TICKET DE IMPRESIÓN */}
      <div className="hidden print:block w-[58mm] bg-white text-black p-0 mx-auto leading-tight print:mono" style={{ color: '#000000', fontFamily: "'Courier Prime', 'Courier New', Courier, monospace" }}>
        <TicketLogo />
        <div className="text-center font-bold text-[20px] mb-1 uppercase tracking-tight">{config.ticketTitle.toUpperCase()}</div>
        <div className="text-center font-bold text-[16px] mb-4 uppercase tracking-tighter border-b border-black border-dashed pb-2">CONSIGNACIÓN</div>
        <div className="text-[14px] font-bold space-y-1 mb-3 uppercase text-left">
          <div className="flex gap-2"><span>CLIENTE:</span><span className="flex-1">{lastTicket?.customName?.toUpperCase() || lastTicket?.client.name.toUpperCase()}</span></div>
          <div className="flex gap-2"><span>CI/NIT:</span><span>{lastTicket?.customCI || lastTicket?.client.ci || '----------'}</span></div>
          <div className="flex gap-2"><span>FECHA:</span><span>{lastTicket?.customDate || lastTicket?.consignment.date}</span></div>
        </div>
        <div className="border-t border-black border-dashed pt-1 mb-1 text-[13px] font-bold flex justify-between uppercase">
          <span className="w-12 text-left">CANT.</span>
          <span className="flex-1 text-left px-1">PRODUCTO</span>
          <span className="w-16 text-right">TOTAL</span>
        </div>
        <div className="pb-1 mb-2 font-bold text-[13px] border-b border-black border-dashed">
          {lastTicket?.consignment.items.map((item, i) => (
             <div key={i} className="flex justify-between items-start mb-1.5 uppercase leading-none">
                <span className="w-12 text-left">{item.quantity} X</span>
                <span className="flex-1 text-left px-1 leading-tight">{item.productName}</span>
                <span className="w-16 text-right">{item.subtotal.toFixed(2)}</span>
             </div>
          ))}
        </div>
        <div className="text-left space-y-4 font-bold uppercase mt-6">
          <div className="text-[18px] border-t border-black pt-2">CARGO A CUENTA: ${lastTicket?.consignment.totalPrice.toFixed(2)}</div>
          <div className="text-[12px] pt-4">FIRMA RECIBIDO: -------------------</div>
        </div>
        <TicketBarcode />
      </div>

      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Control de Entregas</h2>
          <p className="text-gray-500 text-sm">Registro de mercancía y deudas de clientes</p>
        </div>
        <div className="flex bg-gray-200 p-1 rounded-xl border border-gray-300">
          <button onClick={() => setActiveTab('lista')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold ${activeTab === 'lista' ? 'bg-white text-green-700 shadow-sm' : 'text-gray-600'}`}><History size={16} /> Historial</button>
          <button onClick={() => setActiveTab('nuevo')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold ${activeTab === 'nuevo' ? 'bg-white text-green-700 shadow-sm' : 'text-gray-600'}`}><PlusCircle size={16} /> Nueva Entrega</button>
          <button onClick={() => setActiveTab('saldos')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold ${activeTab === 'saldos' ? 'bg-white text-green-700 shadow-sm' : 'text-gray-600'}`}><Wallet size={16} /> Saldos Clientes</button>
        </div>
      </header>

      <div className="print:hidden text-gray-700">
        {activeTab === 'lista' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-400 uppercase text-[10px] font-black border-b">
                <tr>
                  <th className="px-6 py-4">Fecha</th>
                  <th className="px-6 py-4">Cliente</th>
                  <th className="px-6 py-4">Ítems</th>
                  <th className="px-6 py-4">Importe</th>
                  <th className="px-6 py-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {consignments.map(c => {
                  const client = clients.find(cl => cl.id === c.clientId);
                  return (
                    <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-500">{c.date}</td>
                      <td className="px-6 py-4 font-bold text-gray-800">{client?.name || '---'}</td>
                      <td className="px-6 py-4 text-sm">{c.items.length} productos</td>
                      <td className="px-6 py-4 font-black text-red-600">${c.totalPrice.toFixed(2)}</td>
                      <td className="px-6 py-4 text-center flex justify-center gap-2">
                        <button onClick={() => {
                          if (client) {
                            setLastTicket({ consignment: c, client, previousBalance: client.balance - c.totalPrice, newTotal: client.balance, isExisting: true, customName: client.name, customCI: client.ci, customAddress: client.address, customDate: c.date });
                            setIsPreviewOpen(true);
                          }
                        }} className="p-2 text-gray-400 hover:text-green-600 transition-colors"><Receipt size={18} /></button>
                        <button onClick={() => handleDeleteConsignment(c)} className="p-2 text-gray-300 hover:text-red-600 transition-colors"><Trash2 size={18} /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'nuevo' && (
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-gray-100">
                <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2"><PlusCircle className="text-green-600" /> Detalle de Entrega</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="md:col-span-1">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">Producto</label>
                    <select className="w-full bg-gray-50 border rounded-xl px-4 py-3 font-bold text-gray-700 outline-none" value={deliveryForm.productId} onChange={e => setDeliveryForm(prev => ({ ...prev, productId: e.target.value }))}>
                      <option value="">Seleccionar...</option>
                      {products.filter(p => p.quantity > 0).map(p => <option key={p.id} value={p.id}>{p.name} ({p.quantity} disp.)</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">Cantidad</label>
                    <input type="number" min="1" className="w-full bg-gray-50 border rounded-xl px-4 py-3 font-bold text-gray-700 text-center" value={deliveryForm.quantity} onChange={e => setDeliveryForm(prev => ({ ...prev, quantity: Number(e.target.value) }))} />
                  </div>
                  <div className="flex items-end">
                    <button onClick={addToCart} disabled={!deliveryForm.productId} className="w-full py-3 bg-green-100 text-green-700 rounded-xl font-black hover:bg-green-200 flex items-center justify-center gap-2 transition-all"><Plus size={18} /> Añadir</button>
                  </div>
                </div>
                <table className="w-full text-left">
                  <thead className="bg-gray-50 text-[10px] font-black uppercase text-gray-400 border-b">
                    <tr><th className="px-4 py-3">Ítem</th><th className="px-4 py-3 text-center">Cant.</th><th className="px-4 py-3 text-center">Precio Unit.</th><th className="px-4 py-3 text-right">Subtotal</th><th></th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {cart.map((item, i) => (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-bold">{item.productName}</td>
                        <td className="px-4 py-3 text-center font-bold text-gray-500">{item.quantity}</td>
                        <td className="px-4 py-3 text-center"><input type="number" step="0.01" className="w-20 bg-gray-100 border border-gray-200 rounded-lg px-2 py-1 text-center font-bold text-green-700" value={item.pricePerUnit} onChange={(e) => updatePriceInCart(i, Number(e.target.value))}/></td>
                        <td className="px-4 py-3 text-right font-black text-green-600">${item.subtotal.toFixed(2)}</td>
                        <td className="px-4 py-3 text-center"><button onClick={() => setCart(cart.filter((_, idx) => idx !== i))} className="p-2 text-gray-300 hover:text-red-500"><X size={16} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="space-y-6">
              <div className="bg-green-600 p-8 rounded-[2.5rem] shadow-2xl text-white text-center">
                <p className="text-green-200 text-[10px] font-black uppercase mb-2">Total Entrega</p>
                <h4 className="text-5xl font-black tracking-tighter">${totalCart.toFixed(2)}</h4>
              </div>
              <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-gray-100 space-y-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Cliente</label>
                  <select required className="w-full bg-gray-50 border rounded-2xl p-4 font-bold text-gray-700 outline-none" value={deliveryForm.clientId} onChange={e => setDeliveryForm(prev => ({ ...prev, clientId: e.target.value }))}>
                    <option value="">Seleccionar cliente...</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name} (Saldo: ${c.balance.toFixed(2)})</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Fecha</label>
                  <input 
                    type="date" 
                    className={`w-full bg-gray-50 border rounded-2xl p-4 font-bold text-gray-700 outline-none ${userRole !== 'admin' ? 'opacity-70 cursor-not-allowed' : ''}`} 
                    value={deliveryForm.date} 
                    onChange={e => setDeliveryForm(prev => ({ ...prev, date: e.target.value }))} 
                    readOnly={userRole !== 'admin'}
                  />
                </div>
                <button onClick={handleOpenPreview} disabled={cart.length === 0 || !deliveryForm.clientId} className="w-full py-5 bg-green-600 text-white rounded-[2rem] font-black text-lg hover:bg-green-700 shadow-xl flex items-center justify-center gap-3 transition-all uppercase tracking-widest">Vista Previa Ticket <ArrowRight size={20} /></button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'saldos' && (
          <div className="space-y-6 animate-in fade-in duration-500">
            {/* Cabecera de Resumen Financiero */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 flex items-center gap-4">
                <div className="p-4 bg-red-50 text-red-600 rounded-2xl">
                  <TrendingDown size={28} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total por Cobrar</p>
                  <h3 className="text-3xl font-black text-red-600">${totalPorCobrar.toFixed(2)}</h3>
                </div>
              </div>
              <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 flex items-center gap-4">
                <div className="p-4 bg-green-50 text-green-600 rounded-2xl">
                  <User size={28} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Clientes Activos</p>
                  <h3 className="text-3xl font-black text-gray-800">{clients.length}</h3>
                </div>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1 bg-white p-3 rounded-[2rem] shadow-sm border border-gray-100 flex items-center">
                <Search className="ml-3 text-gray-400" size={20} />
                <input 
                  type="text" 
                  placeholder="Buscar cliente por nombre o CI..." 
                  className="w-full pl-3 pr-4 py-2 outline-none font-bold text-gray-700 text-sm"
                  value={searchTermSaldos}
                  onChange={(e) => setSearchTermSaldos(e.target.value)}
                />
              </div>
              <div className="bg-gray-200 p-1 rounded-2xl border border-gray-300 flex items-center shrink-0">
                <button onClick={() => setSaldosViewMode('lista')} className={`p-2.5 rounded-xl transition-all ${saldosViewMode === 'lista' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-500'}`}><List size={20} /></button>
                <button onClick={() => setSaldosViewMode('postales')} className={`p-2.5 rounded-xl transition-all ${saldosViewMode === 'postales' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-500'}`}><LayoutGrid size={20} /></button>
                <button onClick={() => setSaldosViewMode('detalles')} className={`p-2.5 rounded-xl transition-all ${saldosViewMode === 'detalles' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-500'}`}><Layers size={20} /></button>
              </div>
            </div>

            {/* VISTAS DINÁMICAS */}
            {saldosViewMode === 'lista' && (
              <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-gray-50 text-gray-400 uppercase text-[10px] font-black border-b">
                    <tr>
                      <th className="px-8 py-5">Cliente</th>
                      <th className="px-8 py-5">Saldo</th>
                      <th className="px-8 py-5">Última Actividad</th>
                      <th className="px-8 py-5 text-center">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredClientsSaldos.map(c => (
                      <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-8 py-4">
                          <p className="font-black text-gray-800">{c.name}</p>
                          <p className="text-[10px] text-gray-400 font-bold uppercase">{c.ci || 'Sin CI'}</p>
                        </td>
                        <td className="px-8 py-4">
                          <span className={`font-black text-lg ${c.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>${c.balance.toFixed(2)}</span>
                        </td>
                        <td className="px-8 py-4 text-[11px] font-bold text-gray-500">
                          {c.history.length > 0 ? `${c.history[0].type}: $${c.history[0].amount.toFixed(2)}` : 'Sin movimientos'}
                        </td>
                        <td className="px-8 py-4 text-center">
                          <div className="flex justify-center gap-1">
                            <button onClick={() => { setSelectedClientForPayment(c); setIsPaymentModalOpen(true); }} className="p-2 text-green-600 hover:bg-green-100 rounded-lg"><DollarSign size={18}/></button>
                            <button onClick={() => { setSelectedClientForDebt(c); setIsDebtModalOpen(true); }} className="p-2 text-red-600 hover:bg-red-100 rounded-lg"><Plus size={18}/></button>
                            <button onClick={() => openHistory(c)} className="p-2 text-indigo-600 hover:bg-indigo-100 rounded-lg"><History size={18}/></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {saldosViewMode === 'postales' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredClientsSaldos.map(c => (
                  <div key={c.id} className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden group hover:shadow-xl transition-all relative">
                    <div className={`h-2 ${c.balance > 200 ? 'bg-red-600' : c.balance > 0 ? 'bg-orange-500' : 'bg-green-500'}`}></div>
                    <div className="p-6">
                      <div className="flex justify-between items-start mb-4">
                        <div className="w-12 h-12 rounded-2xl bg-gray-50 text-gray-300 flex items-center justify-center font-black text-xl group-hover:bg-green-50 group-hover:text-green-400 transition-colors">{c.name.charAt(0)}</div>
                        <div className="text-right">
                           <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Saldo Deudor</p>
                           <h4 className={`text-2xl font-black tracking-tighter ${c.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>${c.balance.toFixed(2)}</h4>
                        </div>
                      </div>
                      <h3 className="font-black text-gray-800 text-lg mb-1 truncate">{c.name}</h3>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-tighter mb-6 flex items-center gap-1"><IdCard size={12}/> {c.ci || 'Sin Documento'}</p>
                      <div className="grid grid-cols-3 gap-2">
                        <button onClick={() => { setSelectedClientForPayment(c); setIsPaymentModalOpen(true); }} className="flex flex-col items-center gap-1 py-3 rounded-2xl bg-green-50 text-green-700 hover:bg-green-600 hover:text-white transition-all"><DollarSign size={20}/><span className="text-[8px] font-black uppercase">Cobrar</span></button>
                        <button onClick={() => { setSelectedClientForDebt(c); setIsDebtModalOpen(true); }} className="flex flex-col items-center gap-1 py-3 rounded-2xl bg-red-50 text-red-700 hover:bg-red-600 hover:text-white transition-all"><Plus size={20}/><span className="text-[8px] font-black uppercase">Cargo</span></button>
                        <button onClick={() => openHistory(c)} className="flex flex-col items-center gap-1 py-3 rounded-2xl bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white transition-all"><History size={20}/><span className="text-[8px] font-black uppercase">Libro</span></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {saldosViewMode === 'detalles' && (
              <div className="space-y-4">
                {filteredClientsSaldos.map(c => (
                  <div key={c.id} className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 p-8 hover:shadow-lg transition-all flex flex-col lg:flex-row gap-8">
                    <div className="flex items-center gap-6 flex-1 min-w-[250px]">
                       <div className="w-20 h-20 rounded-[2rem] bg-indigo-50 text-indigo-600 flex items-center justify-center text-3xl font-black">{c.name.charAt(0)}</div>
                       <div>
                         <h3 className="text-2xl font-black text-gray-800 leading-tight">{c.name}</h3>
                         <div className="flex flex-wrap gap-4 mt-2">
                           <span className="flex items-center gap-1 text-xs font-bold text-gray-400 uppercase tracking-tight"><IdCard size={14}/> {c.ci || '---'}</span>
                           <span className="flex items-center gap-1 text-xs font-bold text-gray-400 uppercase tracking-tight"><PhoneCall size={14}/> {c.contact || '---'}</span>
                         </div>
                       </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1 bg-gray-50/50 p-6 rounded-3xl border border-gray-100">
                      <div>
                         <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Última Transacción</p>
                         {c.history.length > 0 ? (
                           <div className="space-y-1">
                             <p className="font-black text-gray-700 text-sm truncate">{c.history[0].description}</p>
                             <p className="text-xs font-bold text-gray-400">{c.history[0].date}</p>
                           </div>
                         ) : <p className="text-xs font-bold text-gray-300 italic">Sin registros</p>}
                      </div>
                      <div className="text-right">
                         <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Total Adeudado</p>
                         <p className={`text-3xl font-black tracking-tighter ${c.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>${c.balance.toFixed(2)}</p>
                      </div>
                    </div>
                    <div className="flex lg:flex-col justify-center gap-2 shrink-0">
                       <button onClick={() => { setSelectedClientForPayment(c); setIsPaymentModalOpen(true); }} className="bg-green-600 text-white px-6 py-3 rounded-2xl font-black uppercase text-[10px] flex items-center justify-center gap-2 hover:bg-green-700 shadow-md transition-all"><DollarSign size={16}/> Cobro</button>
                       <button onClick={() => openHistory(c)} className="bg-white border-2 border-indigo-100 text-indigo-600 px-6 py-3 rounded-2xl font-black uppercase text-[10px] flex items-center justify-center gap-2 hover:bg-indigo-50 transition-all"><History size={16}/> Libro Cuentas</button>
                       <button onClick={() => openEditClient(c)} className="bg-gray-100 text-gray-400 p-3 rounded-2xl hover:bg-gray-800 hover:text-white transition-all flex items-center justify-center"><Edit2 size={16}/></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODALES */}
      {isPaymentModalOpen && selectedClientForPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[220] p-4 text-gray-700">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md p-8 animate-in zoom-in-95">
            <h3 className="text-xl font-black mb-6 flex items-center gap-2 text-green-700"><DollarSign/> Registrar Pago / Abono</h3>
            <div className="bg-green-50 p-4 rounded-2xl mb-6 border border-green-100">
              <p className="text-xs text-green-400 font-bold uppercase mb-1">Cliente</p>
              <p className="font-black text-green-900">{selectedClientForPayment.name}</p>
              <p className="text-sm font-bold text-green-700 mt-1">Saldo Pendiente: ${selectedClientForPayment.balance.toFixed(2)}</p>
            </div>
            <form onSubmit={handleRegisterPayment} className="space-y-4">
              <input required autoFocus type="number" step="0.01" className="w-full bg-gray-50 border-2 border-green-100 rounded-2xl px-5 py-3 font-black text-green-700 text-2xl outline-none" placeholder="0.00" value={paymentAmount || ''} onChange={e => setPaymentAmount(Number(e.target.value))} />
              <input className="w-full bg-gray-50 border rounded-2xl px-5 py-4 font-bold text-gray-700 outline-none" placeholder="Observación..." value={paymentNote} onChange={e => setPaymentNote(e.target.value)} />
              <button className="w-full py-5 bg-green-600 text-white rounded-[2rem] font-black uppercase shadow-xl">Confirmar Cobro</button>
              <button type="button" onClick={() => setIsPaymentModalOpen(false)} className="w-full text-gray-400 font-bold text-xs uppercase mt-2 text-center">Cancelar</button>
            </form>
          </div>
        </div>
      )}

      {isDebtModalOpen && selectedClientForDebt && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[220] p-4 text-gray-700">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md p-8 animate-in zoom-in-95">
            <h3 className="text-xl font-black mb-6 flex items-center gap-2 text-red-700"><PlusCircle/> Cargar Deuda Manual</h3>
            <div className="bg-red-50 p-4 rounded-2xl mb-6 border border-red-100">
              <p className="text-xs text-red-400 font-bold uppercase mb-1">Cliente</p>
              <p className="font-black text-red-900">{selectedClientForDebt.name}</p>
            </div>
            <form onSubmit={handleAddManualDebt} className="space-y-4">
              <input required autoFocus type="number" step="0.01" className="w-full bg-gray-50 border-2 border-red-100 rounded-2xl px-5 py-3 font-black text-red-700 text-2xl outline-none" placeholder="0.00" value={debtAmount || ''} onChange={e => setDebtAmount(Number(e.target.value))} />
              <input required className="w-full bg-gray-50 border rounded-2xl px-5 py-4 font-bold text-gray-700 outline-none" placeholder="Concepto..." value={debtDescription} onChange={e => setDebtDescription(e.target.value)} />
              <button className="w-full py-5 bg-red-600 text-white rounded-[2rem] font-black uppercase shadow-xl">Confirmar Cargo</button>
              <button type="button" onClick={() => setIsDebtModalOpen(false)} className="w-full text-gray-400 font-bold text-xs uppercase mt-2 text-center">Cancelar</button>
            </form>
          </div>
        </div>
      )}

      {isHistoryModalOpen && selectedClientForHistory && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[220] p-4 text-gray-700">
          <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col animate-in slide-in-from-bottom-8">
            <div className="p-8 border-b bg-gray-50 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-black text-gray-800">Historial de Cuentas</h3>
                <p className="text-sm text-gray-400 font-bold">{selectedClientForHistory.name}</p>
              </div>
              <button onClick={() => setIsHistoryModalOpen(false)} className="p-2 hover:bg-gray-200 rounded-full text-gray-400 transition-colors"><X /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-8 space-y-4">
              {selectedClientForHistory.history.length === 0 ? (
                <div className="text-center py-20 text-gray-300 italic font-medium">No hay movimientos registrados.</div>
              ) : (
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
                    <div className="text-right shrink-0">
                      <p className={`font-black text-lg ${t.type === 'Cargo' ? 'text-red-600' : 'text-green-600'}`}>
                        {t.type === 'Cargo' ? '+' : '-'}${t.amount.toFixed(2)}
                      </p>
                      <p className="text-[9px] text-gray-400 font-black">Saldo: ${t.resultingBalance.toFixed(2)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {isClientModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[210] p-4 text-gray-700 overflow-y-auto">
          <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-2xl p-8 animate-in zoom-in-95 my-auto">
            <div className="flex justify-between items-center mb-8">
               <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2">
                 {editingClient ? <Edit2 className="text-green-600" /> : <UserPlus className="text-green-600" />}
                 {editingClient ? 'Actualizar Cliente' : 'Nuevo Registro de Cliente'}
               </h3>
               <button onClick={() => setIsClientModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full text-gray-400"><X/></button>
            </div>
            <form onSubmit={handleSaveClient} className="space-y-6">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <input required className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 font-bold text-gray-700" placeholder="Nombre" value={clientForm.name} onChange={e => setClientForm({...clientForm, name: e.target.value})} />
                 <input className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 font-bold text-gray-700" placeholder="CI / NIT" value={clientForm.ci} onChange={e => setClientForm({...clientForm, ci: e.target.value})} />
               </div>
               <textarea className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 font-bold text-gray-700 h-20" placeholder="Dirección" value={clientForm.address} onChange={e => setClientForm({...clientForm, address: e.target.value})} />
               {!editingClient && (
                 <input type="number" className="w-full bg-red-50 border border-red-100 rounded-xl p-4 font-black text-red-600" placeholder="Saldo Inicial" value={clientForm.initialDebt || ''} onChange={e => setClientForm({...clientForm, initialDebt: Number(e.target.value)})} />
               )}
               <button type="submit" className="w-full py-4 bg-green-600 text-white rounded-2xl font-black shadow-lg">Guardar Cliente</button>
            </form>
          </div>
        </div>
      )}

      {isPreviewOpen && lastTicket && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[200] p-4 print:hidden overflow-y-auto text-gray-700">
          <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-5xl flex flex-col md:flex-row overflow-hidden animate-in zoom-in-95 my-auto">
            <div className="flex-1 p-8 bg-gray-50 border-r border-gray-100 overflow-y-auto">
              <h3 className="text-xl font-black text-gray-800 mb-8">Personalizar Ticket (Impresión)</h3>
              <div className="space-y-6">
                <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 text-[10px] font-bold text-orange-700 uppercase leading-tight mb-4">
                  * Los cambios aquí solo afectan a esta impresión. Los datos maestros del cliente no serán modificados.
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Nombre en Ticket</label>
                    <input className="w-full bg-white border border-gray-200 rounded-xl p-3 font-bold text-sm text-gray-700" value={lastTicket.customName} onChange={e => setLastTicket({...lastTicket, customName: e.target.value})} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">CI/NIT en Ticket</label>
                    <input className="w-full bg-white border border-gray-200 rounded-xl p-3 font-bold text-sm text-gray-700" value={lastTicket.customCI} onChange={e => setLastTicket({...lastTicket, customCI: e.target.value})} />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Fecha en Ticket</label>
                    <input 
                      type="date" 
                      className={`w-full bg-white border border-gray-200 rounded-xl p-3 font-bold text-sm text-gray-700 ${userRole !== 'admin' ? 'opacity-70 cursor-not-allowed' : ''}`} 
                      value={lastTicket.customDate} 
                      onChange={e => setLastTicket({...lastTicket, customDate: e.target.value})} 
                      readOnly={userRole !== 'admin'}
                    />
                  </div>
                </div>
              </div>
              <div className="flex gap-4 mt-8">
                <button onClick={() => setIsPreviewOpen(false)} className="flex-1 py-4 border-2 rounded-2xl font-black text-xs text-gray-400 hover:bg-gray-100 uppercase tracking-widest transition-colors">Regresar</button>
                <button onClick={handleFinalizeAndPrint} className="flex-1 py-4 bg-green-600 text-white rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-lg hover:bg-green-700 uppercase transition-all"><Printer size={16} /> Finalizar e Imprimir</button>
              </div>
            </div>
            <div className="w-full md:w-[350px] bg-gray-200 p-8 flex items-center justify-center">
               <div className="receipt-edge w-[260px] p-5 pt-8 pb-8 shadow-2xl text-black leading-tight print:mono" style={{ fontFamily: "'Courier Prime', 'Courier New', Courier, monospace", color: '#000' }}>
                  <TicketLogo />
                  <p className="text-center font-bold uppercase text-[18px] mb-1">{config.ticketTitle.toUpperCase()}</p>
                  <p className="text-center text-[14px] mb-5 font-bold uppercase tracking-tighter border-b border-black border-dashed pb-2">CONSIGNACIÓN</p>
                  <div className="text-[12px] font-bold space-y-1 mb-4 uppercase text-left">
                    <div className="flex gap-1"><span>CLIENTE:</span><span className="truncate flex-1">{lastTicket.customName?.toUpperCase()}</span></div>
                    <div className="flex gap-1"><span>CI:</span><span>{lastTicket.customCI || '----------'}</span></div>
                    <div className="flex gap-1"><span>FECHA:</span><span>{lastTicket.customDate || lastTicket.consignment.date}</span></div>
                  </div>
                  <div className="border-t border-black border-dashed pt-2 mt-2 mb-2 font-bold text-[11px] flex justify-between uppercase"><span className="w-10 text-left">CANT.</span><span className="flex-1 text-left px-1">PRODUCTO</span><span className="w-14 text-right">TOTAL</span></div>
                  <div className="font-bold text-[11px] border-b border-black border-dashed pb-2 mb-4">
                    {lastTicket.consignment.items.map((item, i) => (
                      <div key={i} className="flex justify-between items-start mb-1.5 uppercase leading-none"><span className="w-10 text-left">{item.quantity} X</span><span className="flex-1 text-left px-1 leading-tight">{item.productName}</span><span className="w-14 text-right">{item.subtotal.toFixed(2)}</span></div>
                    ))}
                  </div>
                  <div className="text-left font-bold uppercase space-y-4 mt-6">
                    <p className="text-[16px] border-t border-black pt-2">CARGO A CUENTA: ${lastTicket.consignment.totalPrice.toFixed(2)}</p>
                    <p className="text-[11px] pt-4">FIRMA RECIBIDO: ...............</p>
                  </div>
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Consignments;
