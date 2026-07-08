
import React, { useState } from 'react';
import { 
  Gift, 
  History, 
  Trash2, 
  PlusCircle, 
  AlertCircle,
  FileText,
  Coffee,
  XCircle
} from 'lucide-react';
import { Product, ConsumptionEntry } from '../types';

interface ConsumptionProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  consumptionEntries: ConsumptionEntry[];
  setConsumptionEntries: React.Dispatch<React.SetStateAction<ConsumptionEntry[]>>;
}

const Consumption: React.FC<ConsumptionProps> = ({ 
  products, 
  setProducts, 
  consumptionEntries, 
  setConsumptionEntries 
}) => {
  const [activeTab, setActiveTab] = useState<'lista' | 'nuevo'>('lista');
  const [formData, setFormData] = useState({
    productId: '',
    quantity: 0,
    type: 'Regalo' as ConsumptionEntry['type'],
    note: '',
    date: new Date().toISOString().split('T')[0]
  });

  const selectedProduct = products.find(p => p.id === formData.productId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    if (formData.quantity <= 0 || formData.quantity > selectedProduct.quantity) {
      alert('Cantidad no válida o stock insuficiente.');
      return;
    }

    const newEntry: ConsumptionEntry = {
      id: 'cons-' + Date.now(),
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      quantity: formData.quantity,
      type: formData.type,
      date: formData.date,
      note: formData.note
    };

    setProducts(prev => prev.map(p => 
      p.id === selectedProduct.id ? { ...p, quantity: p.quantity - formData.quantity } : p
    ));

    setConsumptionEntries(prev => [newEntry, ...prev]);
    
    setFormData({
      productId: '',
      quantity: 0,
      type: 'Regalo',
      note: '',
      date: new Date().toISOString().split('T')[0]
    });
    setActiveTab('lista'); // Retornar a la actividad anterior
  };

  const handleDelete = (entry: ConsumptionEntry) => {
    if (!confirm(`¿Deseas eliminar este registro? Se devolverán ${entry.quantity} unidades de "${entry.productName}" al stock.`)) return;

    setProducts(prev => prev.map(p => 
      p.id === entry.productId ? { ...p, quantity: p.quantity + entry.quantity } : p
    ));

    setConsumptionEntries(prev => prev.filter(e => e.id !== entry.id));
    setActiveTab('lista'); // Retornar a la actividad anterior (asegurado)
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Consumos y Regalos</h2>
          <p className="text-gray-500 text-sm">Control de salidas de almacén no comerciales</p>
        </div>
        <div className="flex bg-gray-200 p-1 rounded-xl border border-gray-300">
          <button 
            onClick={() => setActiveTab('lista')} 
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'lista' ? 'bg-white text-orange-700 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}
          >
            <History size={16} /> Historial
          </button>
          <button 
            onClick={() => setActiveTab('nuevo')} 
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'nuevo' ? 'bg-white text-orange-700 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}
          >
            <PlusCircle size={16} /> Registrar Salida
          </button>
        </div>
      </header>

      {activeTab === 'nuevo' ? (
        <div className="max-w-2xl mx-auto bg-white p-8 rounded-3xl shadow-xl border border-gray-100 animate-in zoom-in-95 duration-300">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 bg-orange-100 text-orange-600 rounded-2xl">
              <Gift size={24} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-800">Nueva Salida Especial</h3>
              <p className="text-sm text-gray-400 font-medium tracking-tight">Clasifica el motivo de retiro de mercancía</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Producto a Retirar</label>
              <select 
                required 
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-orange-500 outline-none font-bold text-gray-700"
                value={formData.productId}
                onChange={e => setFormData(p => ({...p, productId: e.target.value}))}
              >
                <option value="">Seleccione un producto...</option>
                {products.filter(p => p.quantity > 0).map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.quantity} disponibles)</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Motivo de Salida</label>
                <select 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-orange-500 outline-none font-bold text-gray-700"
                  value={formData.type}
                  onChange={e => setFormData(p => ({...p, type: e.target.value as any}))}
                >
                  <option value="Regalo">🎁 Regalo / Obsequio</option>
                  <option value="Consumo Personal">☕ Consumo Personal</option>
                  <option value="Merma">📉 Merma / Daño</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Cantidad</label>
                <input 
                  required 
                  type="number" 
                  min="1" 
                  max={selectedProduct?.quantity}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-orange-500 outline-none font-bold text-gray-700"
                  value={formData.quantity || ''}
                  onChange={e => setFormData(p => ({...p, quantity: Number(e.target.value)}))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1">
                <FileText size={10} /> Nota / Detalle
              </label>
              <textarea 
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-orange-500 outline-none h-24 resize-none text-gray-700"
                placeholder="Ej: Se regaló al cliente VIP Juan por su cumpleaños..."
                value={formData.note}
                onChange={e => setFormData(p => ({...p, note: e.target.value}))}
              />
            </div>

            {selectedProduct && (
              <div className="p-4 bg-orange-50 rounded-2xl border border-orange-100 flex items-center gap-3">
                <AlertCircle size={20} className="text-orange-500" />
                <p className="text-xs font-bold text-orange-700 leading-tight">
                  Se descontarán <span className="underline">{formData.quantity} {selectedProduct.unit}</span> de "{selectedProduct.name}".
                  Stock restante tras operación: {selectedProduct.quantity - formData.quantity}.
                </p>
              </div>
            )}

            <button className="w-full py-5 bg-orange-600 text-white rounded-2xl font-black text-lg hover:bg-orange-700 shadow-xl shadow-orange-100 transition-all flex items-center justify-center gap-3 uppercase tracking-widest">
              Confirmar Salida
            </button>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4">
          {consumptionEntries.length === 0 ? (
            <div className="col-span-full py-20 text-center text-gray-400 italic bg-white rounded-3xl border border-dashed border-gray-300">
              No se han registrado consumos o regalos todavía.
            </div>
          ) : (
            consumptionEntries.map(entry => (
              <div key={entry.id} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-lg transition-all group overflow-hidden relative">
                <div className="flex justify-between items-start mb-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                    entry.type === 'Regalo' ? 'bg-pink-50 text-pink-600' : 
                    entry.type === 'Consumo Personal' ? 'bg-blue-50 text-blue-600' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {entry.type === 'Regalo' ? <Gift size={24} /> : 
                     entry.type === 'Consumo Personal' ? <Coffee size={24} /> : <XCircle size={24} />}
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] text-gray-400 font-mono">{entry.date}</span>
                    <span className={`mt-1 px-2 py-1 rounded-full text-[9px] font-black uppercase tracking-tighter ${
                      entry.type === 'Regalo' ? 'bg-pink-100 text-pink-600' : 
                      entry.type === 'Consumo Personal' ? 'bg-blue-100 text-blue-600' : 'bg-gray-200 text-gray-600'
                    }`}>
                      {entry.type}
                    </span>
                  </div>
                </div>
                
                <h4 className="text-lg font-bold text-gray-800 truncate">{entry.productName}</h4>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-2xl font-black text-orange-600">{entry.quantity}</span>
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Unidades</span>
                </div>

                <div className="mt-4 p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <p className="text-xs text-gray-500 italic">"{entry.note || 'Sin detalles registrados'}"</p>
                </div>

                <div className="mt-6 pt-4 border-t border-gray-50 flex justify-end">
                  <button 
                    onClick={() => handleDelete(entry)}
                    className="p-2 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    title="Eliminar y devolver stock"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default Consumption;
