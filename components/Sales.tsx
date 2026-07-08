
import React, { useState, useEffect } from 'react';
import { 
  ShoppingCart, 
  History, 
  Trash2, 
  PlusCircle, 
  X, 
  Printer, 
  Receipt,
  Plus,
  ArrowRight,
  User,
  IdCard,
  MapPin,
  Calendar
} from 'lucide-react';
import { Product, Client, Sale, TransactionItem, AppConfig, VoidRecord } from '../types';
import { getRealDateString } from '../services/timeService';

interface SalesProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  clients: Client[];
  setClients?: React.Dispatch<React.SetStateAction<Client[]>>; 
  sales: Sale[];
  setSales: React.Dispatch<React.SetStateAction<Sale[]>>;
  config: AppConfig;
  userRole: 'admin' | 'ventas';
  setVoidRecords: React.Dispatch<React.SetStateAction<VoidRecord[]>>;
}

const Sales: React.FC<SalesProps> = ({ 
  products, 
  setProducts, 
  clients, 
  setClients,
  sales, 
  setSales,
  config,
  userRole,
  setVoidRecords
}) => {
  const [activeTab, setActiveTab] = useState<'lista' | 'nuevo'>('lista');
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [lastSale, setLastSale] = useState<Sale | null>(null);
  const [isPending, setIsPending] = useState(false);
  
  const [cart, setCart] = useState<TransactionItem[]>([]);
  const [formData, setFormData] = useState({
    productId: '',
    quantity: 1,
    pricePerUnit: 0,
    clientId: 'general',
    paymentMethod: 'Efectivo' as Sale['paymentMethod'],
    date: getRealDateString()
  });

  // Mantener la fecha actualizada al abrir la pestaña, si es vendedor no podrá cambiarla
  useEffect(() => {
    if (activeTab === 'nuevo') {
      setFormData(prev => ({ ...prev, date: getRealDateString() }));
    }
  }, [activeTab]);

  const selectedProduct = products.find(p => p.id === formData.productId);

  useEffect(() => {
    if (selectedProduct) {
      setFormData(prev => ({ ...prev, pricePerUnit: selectedProduct.price }));
    }
  }, [formData.productId]);

  const addToCart = () => {
    if (!selectedProduct) return;
    const existingInCart = cart.find(item => item.productId === selectedProduct.id);
    if (formData.quantity <= 0 || (existingInCart ? existingInCart.quantity + formData.quantity : formData.quantity) > selectedProduct.quantity) {
      alert('Stock insuficiente.');
      return;
    }
    if (existingInCart) {
      setCart(cart.map(item => item.productId === selectedProduct.id 
        ? { ...item, quantity: item.quantity + formData.quantity, subtotal: (item.quantity + formData.quantity) * item.pricePerUnit } 
        : item
      ));
    } else {
      setCart([...cart, {
        productId: selectedProduct.id,
        productName: selectedProduct.name,
        quantity: formData.quantity,
        pricePerUnit: formData.pricePerUnit,
        subtotal: formData.quantity * formData.pricePerUnit
      }]);
    }
    setFormData(prev => ({ ...prev, productId: '', quantity: 1 }));
  };

  const updatePriceInCart = (index: number, newPrice: number) => {
    setCart(cart.map((item, i) => i === index 
      ? { ...item, pricePerUnit: newPrice, subtotal: item.quantity * newPrice } 
      : item
    ));
  };

  const removeFromCart = (index: number) => {
    setCart(cart.filter((_, i) => i !== index));
  };

  const totalCart = cart.reduce((acc, item) => acc + item.subtotal, 0);

  const prepareSale = () => {
    if (cart.length === 0) return;
    const client = clients.find(c => c.id === formData.clientId);
    const pendingSale: Sale = {
      id: 'v-' + Date.now(),
      items: cart,
      clientId: formData.clientId,
      clientName: client?.name || 'VENTA GENERAL',
      clientCI: client?.ci || '',
      clientAddress: client?.address || '',
      total: totalCart,
      paymentMethod: formData.paymentMethod,
      date: formData.date
    };
    setLastSale(pendingSale);
    setIsPending(true);
    setIsReceiptOpen(true);
  };

  const finalizeSale = () => {
    if (!lastSale) return;
    
    // Si la venta aún no se ha guardado en el sistema
    if (isPending) {
      // 1. Descontar Stock Real
      setProducts(prev => prev.map(p => {
        const cartItem = lastSale.items.find(item => item.productId === p.id);
        return cartItem ? { ...p, quantity: p.quantity - cartItem.quantity } : p;
      }));

      // 2. Registrar Venta (Mantenemos los datos del cliente original por ID)
      setSales(prev => [lastSale, ...prev]);
      setIsPending(false);
      setCart([]);
    }
    
    // 3. Imprimir
    window.print();
    setTimeout(() => { setIsReceiptOpen(false); setActiveTab('lista'); }, 500);
  };

  const deleteSale = (id: string) => {
    const saleToDelete = sales.find(s => s.id === id);
    if (!saleToDelete) return;
    const reason = prompt('¿Deseas anular esta venta? Ingresa el motivo (o deja en blanco para cancelar la anulación):');
    if (reason === null) return; // User pressed cancel

    setProducts(prev => prev.map(p => {
      const item = saleToDelete.items.find(i => i.productId === p.id);
      return item ? { ...p, quantity: p.quantity + item.quantity } : p;
    }));

    const newVoidRecord: VoidRecord = {
      id: crypto.randomUUID(),
      type: 'Venta',
      originalId: saleToDelete.id,
      clientName: saleToDelete.clientName,
      total: saleToDelete.total,
      date: saleToDelete.date,
      deletedAt: getRealDateString(),
      reason: reason || 'Sin motivo',
      items: saleToDelete.items
    };

    setVoidRecords?.(prev => [newVoidRecord, ...prev]);
    setSales(prev => prev.filter(s => s.id !== id));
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

  return (
    <div className="space-y-6">
      {/* TICKET DE IMPRESIÓN */}
      <div className="hidden print:block w-[58mm] bg-white text-black p-0 mx-auto leading-tight print:mono" style={{ color: '#000000', fontFamily: "'Courier Prime', 'Courier New', Courier, monospace" }}>
        <TicketLogo />
        <div className="text-center font-bold text-[20px] mb-1 uppercase tracking-tight">{config.ticketTitle.toUpperCase()}</div>
        <div className="text-center font-bold text-[16px] mb-4 uppercase tracking-tighter border-b border-black border-dashed pb-2">TICKET DE VENTA</div>
        <div className="text-[14px] font-bold space-y-1 mb-3 uppercase text-left">
          <div className="flex gap-2"><span>CLIENTE:</span><span className="flex-1">{lastSale?.clientName.toUpperCase()}</span></div>
          <div className="flex gap-2"><span>CI/NIT:</span><span>{lastSale?.clientCI || '----------'}</span></div>
          <div className="flex gap-2"><span>FECHA:</span><span>{lastSale?.date}</span></div>
        </div>
        <div className="border-t border-black border-dashed pt-1 mb-1 text-[13px] font-bold flex justify-between uppercase">
          <span className="w-12 text-left">CANT.</span><span className="flex-1 text-left px-1">PRODUCTO</span><span className="w-16 text-right">TOTAL</span>
        </div>
        <div className="pb-1 mb-2 font-bold text-[13px] border-b border-black border-dashed">
          {lastSale?.items.map((item, i) => (
             <div key={i} className="flex justify-between items-start mb-1.5 uppercase leading-none">
                <span className="w-12 text-left">{item.quantity} X</span>
                <span className="flex-1 text-left px-1 leading-tight">{item.productName}</span>
                <span className="w-16 text-right">{item.subtotal.toFixed(2)}</span>
             </div>
          ))}
        </div>
        <div className="text-left space-y-4 font-bold uppercase mt-6">
          <div className="text-[18px] border-t border-black pt-2">TOTAL A PAGAR: ${lastSale?.total.toFixed(2)}</div>
          <div className="text-[12px] pt-4">FIRMA DEL CLIENTE: -------------------</div>
        </div>
        <TicketBarcode />
      </div>

      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Ventas Directas</h2>
          <p className="text-gray-500 text-sm">Registro rápido de ventas al contado</p>
        </div>
        <div className="flex bg-gray-200 p-1 rounded-xl border border-gray-300">
          <button onClick={() => setActiveTab('lista')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'lista' ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-600'}`}><History size={16} /> Historial</button>
          <button onClick={() => setActiveTab('nuevo')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'nuevo' ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-600'}`}><PlusCircle size={16} /> Nueva Venta</button>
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
                  <th className="px-6 py-4">Total</th>
                  <th className="px-6 py-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sales.map(s => (
                  <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-500">{s.date}</td>
                    <td className="px-6 py-4 font-bold text-gray-800">{s.clientName}</td>
                    <td className="px-6 py-4 text-sm">{s.items.length} productos</td>
                    <td className="px-6 py-4 font-black text-indigo-600">${s.total.toFixed(2)}</td>
                    <td className="px-6 py-4 text-center space-x-2">
                      <button onClick={() => { setLastSale(s); setIsReceiptOpen(true); setIsPending(false); }} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg" title="Re-imprimir Ticket"><Receipt size={18}/></button>
                      <button onClick={() => deleteSale(s.id)} className="p-2 text-red-300 hover:text-red-600" title="Anular Venta"><Trash2 size={18}/></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'nuevo' && (
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8 text-gray-700">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-gray-100">
                <h3 className="text-xl font-bold text-gray-800 mb-8 flex items-center gap-2"><ShoppingCart className="text-indigo-600" /> Carrito de Venta</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="md:col-span-1">
                     <select className="w-full bg-gray-50 border rounded-xl px-4 py-3 font-bold text-gray-700 outline-none focus:ring-2 focus:ring-indigo-500" value={formData.productId} onChange={e => setFormData(p => ({...p, productId: e.target.value}))}>
                       <option value="">Seleccionar producto...</option>
                       {products.filter(p => p.quantity > 0).map(p => <option key={p.id} value={p.id}>{p.name} ({p.quantity} disp.)</option>)}
                     </select>
                  </div>
                  <input type="number" min="1" className="w-full bg-gray-50 border rounded-xl px-4 py-3 font-bold text-gray-700 text-center outline-none focus:ring-2 focus:ring-indigo-500" value={formData.quantity} onChange={e => setFormData(p => ({...p, quantity: Number(e.target.value)}))} />
                  <button onClick={addToCart} disabled={!formData.productId} className="bg-indigo-100 text-indigo-700 rounded-xl font-black hover:bg-indigo-200 py-3 flex items-center justify-center gap-2 transition-colors"><Plus size={18} /> Añadir</button>
                </div>
                <table className="w-full text-left">
                  <thead className="bg-gray-50 text-[10px] font-black uppercase text-gray-400 border-b">
                    <tr>
                      <th className="px-4 py-3">Ítem</th>
                      <th className="px-4 py-3 text-center">Cant.</th>
                      <th className="px-4 py-3 text-center">Precio Unit.</th>
                      <th className="px-4 py-3 text-right">Subtotal</th>
                      <th className="px-4 py-3 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {cart.map((item, i) => (
                      <tr key={i} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 font-bold text-gray-800">{item.productName}</td>
                        <td className="px-4 py-3 text-center font-bold text-gray-600">{item.quantity}</td>
                        <td className="px-4 py-3 text-center">
                          <input 
                            type="number" 
                            step="0.01" 
                            className="w-24 bg-gray-50 border border-gray-200 rounded-lg px-2 py-1 text-center font-black text-indigo-600 focus:ring-2 focus:ring-indigo-500 outline-none" 
                            value={item.pricePerUnit} 
                            onChange={(e) => updatePriceInCart(i, Number(e.target.value))}
                          />
                        </td>
                        <td className="px-4 py-3 text-right font-black text-indigo-600">${item.subtotal.toFixed(2)}</td>
                        <td className="px-4 py-3 text-center"><button onClick={() => removeFromCart(i)} className="p-2 text-gray-300 hover:text-red-500 transition-colors"><X size={16} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="space-y-6">
              <div className="bg-indigo-600 p-8 rounded-[2.5rem] shadow-2xl text-white text-center">
                <p className="text-indigo-200 text-[10px] font-black uppercase mb-2">Total Recibo</p>
                <h4 className="text-5xl font-black tracking-tighter">${totalCart.toFixed(2)}</h4>
              </div>
              <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-gray-100 space-y-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Cliente</label>
                  <select className="w-full bg-gray-50 border rounded-2xl p-4 font-bold text-gray-700 outline-none" value={formData.clientId} onChange={e => setFormData(prev => ({ ...prev, clientId: e.target.value }))}>
                    <option value="general">VENTA GENERAL (S/N)</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Fecha de Venta</label>
                  <input 
                    type="date" 
                    className={`w-full bg-gray-50 border rounded-2xl p-4 font-bold text-gray-700 outline-none ${userRole !== 'admin' ? 'opacity-70 cursor-not-allowed' : ''}`} 
                    value={formData.date} 
                    onChange={e => setFormData(prev => ({ ...prev, date: e.target.value }))} 
                    readOnly={userRole !== 'admin'}
                  />
                </div>
                <button onClick={prepareSale} disabled={cart.length === 0} className="w-full py-5 bg-indigo-600 text-white rounded-[2rem] font-black text-lg hover:bg-indigo-700 shadow-xl flex items-center justify-center gap-3 transition-all uppercase tracking-widest">Emitir Ticket <ArrowRight size={20} /></button>
              </div>
            </div>
          </div>
        )}
      </div>

      {isReceiptOpen && lastSale && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[200] p-4 print:hidden overflow-y-auto text-gray-700">
          <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-5xl flex flex-col md:flex-row overflow-hidden animate-in zoom-in-95 my-auto">
            <div className="flex-1 p-8 bg-gray-50 border-r text-gray-700">
              <h3 className="text-xl font-black text-gray-800 mb-8">Confirmación de Ticket</h3>
              <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 text-[10px] font-bold text-orange-700 uppercase leading-tight mb-4">
                * Los cambios aquí solo afectan a esta impresión. Los datos maestros del cliente no serán modificados.
              </div>
              <div className="space-y-4">
                 <div className="space-y-1">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">Nombre Cliente en Ticket</label>
                    <input className="w-full bg-white border border-gray-200 rounded-xl p-3 font-bold outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Nombre Cliente" value={lastSale.clientName} onChange={e => setLastSale({...lastSale, clientName: e.target.value})} />
                 </div>
                 <div className="space-y-1">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">CI / NIT en Ticket</label>
                    <input className="w-full bg-white border border-gray-200 rounded-xl p-3 font-bold outline-none focus:ring-2 focus:ring-indigo-500" placeholder="CI o NIT del cliente" value={lastSale.clientCI} onChange={e => setLastSale({...lastSale, clientCI: e.target.value})} />
                 </div>
                 <div className="space-y-1">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">Fecha en Ticket</label>
                    <input 
                      type="date" 
                      className={`w-full bg-white border border-gray-200 rounded-xl p-3 font-bold outline-none focus:ring-2 focus:ring-indigo-500 ${userRole !== 'admin' ? 'opacity-70 cursor-not-allowed' : ''}`} 
                      value={lastSale.date} 
                      onChange={e => setLastSale({...lastSale, date: e.target.value})} 
                      readOnly={userRole !== 'admin'}
                    />
                 </div>
                 <div className="bg-indigo-50 p-6 rounded-2xl text-center">
                    <p className="text-4xl font-black text-indigo-700">${lastSale.total.toFixed(2)}</p>
                 </div>
              </div>
              <div className="mt-8 flex gap-4">
                <button onClick={() => setIsReceiptOpen(false)} className="flex-1 py-4 border-2 rounded-2xl font-black text-xs text-gray-400 hover:bg-gray-100 uppercase tracking-widest transition-colors">Cerrar</button>
                <button onClick={finalizeSale} className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-lg hover:bg-indigo-700 uppercase transition-all"><Printer size={16} /> Confirmar e Imprimir</button>
              </div>
            </div>
            <div className="w-full md:w-[350px] bg-gray-200 p-8 flex items-center justify-center">
               <div className="receipt-edge w-[260px] p-5 pt-8 pb-8 shadow-2xl text-black leading-tight print:mono" style={{ fontFamily: "'Courier Prime', 'Courier New', Courier, monospace", color: '#000' }}>
                  <TicketLogo />
                  <p className="text-center font-bold uppercase text-[18px] mb-1 border-black">{config.ticketTitle.toUpperCase()}</p>
                  <p className="text-center font-bold text-[14px] mb-5 uppercase tracking-tighter border-b border-black border-dashed pb-2">TICKET DE VENTA</p>
                  <div className="font-bold text-[12px] space-y-1 mb-4 uppercase text-left">
                    <div className="flex gap-1"><span>CLIENTE:</span><span className="truncate flex-1">{lastSale.clientName.toUpperCase()}</span></div>
                    <div className="flex gap-1"><span>CI:</span><span>{lastSale.clientCI || '----------'}</span></div>
                    <div className="flex gap-1"><span>FECHA:</span><span>{lastSale.date}</span></div>
                  </div>
                  <div className="border-t border-black border-dashed mt-2 mb-2 py-2 font-bold text-[11px] flex justify-between uppercase"><span className="w-10 text-left">CANT.</span><span className="flex-1 px-1 text-left">PRODUCTO</span><span className="w-14 text-right">TOTAL</span></div>
                  <div className="font-bold text-[11px] border-b border-black border-dashed pb-2 mb-4">
                    {lastSale.items.map((item, i) => (
                      <div key={i} className="flex justify-between py-1 uppercase items-start leading-none"><span className="w-10 text-left">{item.quantity} X</span><span className="flex-1 px-1 text-left">{item.productName}</span><span className="w-14 text-right">{item.subtotal.toFixed(2)}</span></div>
                    ))}
                  </div>
                  <div className="text-left font-bold uppercase space-y-4 mt-6">
                    <p className="text-[16px] border-t border-black pt-2">TOTAL: ${lastSale.total.toFixed(2)}</p>
                    <p className="text-[11px] pt-4">FIRMA DEL CLIENTE: ...............</p>
                  </div>
                  <TicketBarcode />
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sales;
