
import React, { useState, useRef, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  ChevronDown, 
  X, 
  Upload,
  Image as ImageIcon,
  PackagePlus,
  ArrowUpCircle,
  History,
  Download,
  Edit2,
  Trash2,
  LayoutGrid,
  List,
  AlertTriangle,
  CheckCircle2,
  MinusCircle,
  RefreshCw,
  PlusCircle
} from 'lucide-react';
import { Product, StockEntry } from '../types';

interface InventoryProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  categories: string[];
  setCategories: React.Dispatch<React.SetStateAction<string[]>>;
  stockEntries: StockEntry[];
  setStockEntries: React.Dispatch<React.SetStateAction<StockEntry[]>>;
  userRole: 'admin' | 'ventas';
}

const Inventory: React.FC<InventoryProps> = ({ 
  products, 
  setProducts, 
  categories, 
  setCategories,
  stockEntries,
  setStockEntries,
  userRole
}) => {
  const [activeTab, setActiveTab] = useState<'lista' | 'historial'>('lista');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | 'all'>('all');
  const [stockStatusFilter, setStockStatusFilter] = useState<'all' | 'critical' | 'low' | 'out'>('all');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [selectedProductForStock, setSelectedProductForStock] = useState<Product | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    category: categories[0] || 'Otros',
    sku: '',
    quantity: 0,
    unit: 'unidades',
    price: 0,
    imageUrl: ''
  });

  const [adjustmentMode, setAdjustmentMode] = useState<'add' | 'set'>('add');
  const [stockValue, setStockValue] = useState<number>(0);
  const [stockNote, setStockNote] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const generateSKU = (category: string) => {
    const prefix = category.substring(0, 3).toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const random = Math.random().toString(36).substring(2, 7).toUpperCase();
    return `${prefix}-${new Date().getTime().toString().slice(-4)}-${random}`;
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || p.category === categoryFilter;
    
    let matchesStatus = true;
    if (stockStatusFilter === 'critical') matchesStatus = p.quantity > 0 && p.quantity < 10;
    if (stockStatusFilter === 'low') matchesStatus = p.quantity >= 10 && p.quantity < 25;
    if (stockStatusFilter === 'out') matchesStatus = p.quantity <= 0;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setFormData(prev => ({ ...prev, imageUrl: reader.result as string }));
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingProduct) {
      if (formData.quantity !== editingProduct.quantity) {
        setStockEntries(prev => [{
          id: 'adj-' + Date.now(),
          productId: editingProduct.id,
          productName: formData.name,
          quantity: formData.quantity - editingProduct.quantity,
          date: new Date().toISOString().split('T')[0],
          note: 'Ajuste manual desde edición directa'
        }, ...prev]);
      }
      setProducts(prev => prev.map(p => p.id === editingProduct.id ? { ...formData, id: p.id, lastUpdated: new Date().toISOString().split('T')[0] } : p));
    } else {
      const newProduct: Product = { ...formData, id: Date.now().toString(), lastUpdated: new Date().toISOString().split('T')[0] };
      setProducts(prev => [newProduct, ...prev]);
      if (formData.quantity > 0) {
        setStockEntries(prev => [{ id: 'ent-' + Date.now(), productId: newProduct.id, productName: newProduct.name, quantity: formData.quantity, date: new Date().toISOString().split('T')[0], note: 'Stock inicial' }, ...prev]);
      }
    }
    closeModal();
  };

  const handleStockAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductForStock) return;

    let finalQuantity = selectedProductForStock.quantity;
    let entryQuantity = 0;

    if (adjustmentMode === 'add') {
      finalQuantity += stockValue;
      entryQuantity = stockValue;
    } else {
      entryQuantity = stockValue - selectedProductForStock.quantity;
      finalQuantity = stockValue;
    }

    setProducts(prev => prev.map(p => p.id === selectedProductForStock.id ? { 
      ...p, 
      quantity: finalQuantity, 
      lastUpdated: new Date().toISOString().split('T')[0] 
    } : p));

    setStockEntries(prev => [{ 
      id: 'ent-' + Date.now(), 
      productId: selectedProductForStock.id, 
      productName: selectedProductForStock.name, 
      quantity: entryQuantity, 
      date: new Date().toISOString().split('T')[0], 
      note: stockNote || (adjustmentMode === 'set' ? 'Ajuste manual de stock' : 'Entrada rápida')
    }, ...prev]);

    setIsStockModalOpen(false);
    setSelectedProductForStock(null);
    setStockValue(0);
    setStockNote('');
  };

  const deleteProduct = (id: string) => {
    const p = products.find(prod => prod.id === id);
    if (!p) return;
    if (confirm(`¿Estás seguro de eliminar "${p.name}"?`)) {
      setProducts(prev => prev.filter(prod => prod.id !== id));
      setStockEntries(prev => prev.filter(entry => entry.productId !== id));
    }
  };

  const openModal = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setFormData({ name: product.name, category: product.category, sku: product.sku, quantity: product.quantity, unit: product.unit, price: product.price, imageUrl: product.imageUrl || '' });
    } else {
      setEditingProduct(null);
      setFormData({ name: '', category: categories[0] || 'Otros', sku: generateSKU(categories[0] || 'Otros'), quantity: 0, unit: 'unidades', price: 0, imageUrl: '' });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => { setIsModalOpen(false); setEditingProduct(null); };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-gray-800 tracking-tight">Inventario de Almacén</h2>
          <p className="text-gray-500 font-medium">Gestiona existencias y edita stock directamente</p>
        </div>
        <div className="flex bg-gray-200 p-1 rounded-2xl border border-gray-300">
          <button onClick={() => setActiveTab('lista')} className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black transition-all ${activeTab === 'lista' ? 'bg-white text-green-700 shadow-sm' : 'text-gray-600'}`}>
            <PackagePlus size={18} /> Mercancía
          </button>
          <button onClick={() => setActiveTab('historial')} className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black transition-all ${activeTab === 'historial' ? 'bg-white text-green-700 shadow-sm' : 'text-gray-600'}`}>
            <History size={18} /> Movimientos
          </button>
        </div>
      </header>

      {activeTab === 'lista' && (
        <>
          <div className="flex flex-col lg:flex-row gap-4 items-center">
            <div className="flex-1 w-full relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input 
                type="text" 
                placeholder="Buscar por nombre o SKU..." 
                className="w-full pl-12 pr-4 py-4 bg-white border border-gray-200 rounded-3xl focus:ring-4 focus:ring-green-500/10 focus:outline-none transition-all text-gray-700 font-bold shadow-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-2 w-full lg:w-auto">
              <select 
                className="flex-1 lg:min-w-[180px] bg-white border border-gray-200 rounded-2xl px-4 py-3 font-black text-xs uppercase tracking-widest text-gray-700 outline-none"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="all">TODAS LAS CATEGORÍAS</option>
                {categories.map(cat => <option key={cat} value={cat}>{cat.toUpperCase()}</option>)}
              </select>
              {userRole === 'admin' && (
                <button onClick={() => openModal()} className="bg-green-600 text-white p-4 rounded-2xl shadow-xl hover:bg-green-700 transition-all">
                  <Plus size={20} />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map(p => (
              <div key={p.id} className="bg-white rounded-[2.5rem] p-6 shadow-sm border border-gray-100 hover:shadow-xl transition-all group overflow-hidden flex flex-col relative">
                {userRole === 'admin' && (
                  <div className="absolute top-4 right-4 z-10 opacity-0 group-hover:opacity-100 transition-all flex gap-2">
                    <button onClick={() => { setSelectedProductForStock(p); setIsStockModalOpen(true); }} className="bg-white/90 p-2 rounded-xl shadow-lg text-green-600 hover:bg-green-600 hover:text-white transition-all"><PackagePlus size={16}/></button>
                    <button onClick={() => openModal(p)} className="bg-white/90 p-2 rounded-xl shadow-lg text-indigo-600 hover:bg-indigo-600 hover:text-white transition-all"><Edit2 size={16}/></button>
                    <button onClick={() => deleteProduct(p.id)} className="bg-white/90 p-2 rounded-xl shadow-lg text-red-600 hover:bg-red-600 hover:text-white transition-all"><Trash2 size={16}/></button>
                  </div>
                )}

                <div className="aspect-square bg-gray-50 rounded-[2rem] mb-5 overflow-hidden flex items-center justify-center">
                  {p.imageUrl ? (
                    <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="text-gray-200" size={48} />
                  )}
                </div>

                <h4 className="font-black text-gray-800 leading-tight mb-4 truncate">{p.name}</h4>
                <div className="flex items-end justify-between mt-auto">
                  <div>
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Stock</p>
                    <p className={`text-xl font-black ${p.quantity < 10 ? 'text-red-600' : 'text-green-600'}`}>{p.quantity} <span className="text-xs uppercase opacity-60">{p.unit}</span></p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Precio</p>
                    <p className="text-xl font-black text-gray-800">${p.price.toFixed(2)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {activeTab === 'historial' && (
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden text-gray-700">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b">
              <tr>
                <th className="px-8 py-5">Fecha</th>
                <th className="px-8 py-5">Producto</th>
                <th className="px-8 py-5">Movimiento</th>
                <th className="px-8 py-5">Nota</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {stockEntries.map(e => (
                <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-8 py-4 text-xs font-bold text-gray-400">{e.date}</td>
                  <td className="px-8 py-4 font-black text-gray-800">{e.productName}</td>
                  <td className="px-8 py-4">
                    <span className={`font-black ${e.quantity >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {e.quantity >= 0 ? '+' : ''}{e.quantity}
                    </span>
                  </td>
                  <td className="px-8 py-4 text-xs text-gray-500 font-medium italic">{e.note || '---'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL: NUEVO / EDITAR PRODUCTO */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[200] p-4 text-gray-700">
          <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-8 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-2xl font-black text-gray-800 tracking-tight">{editingProduct ? 'Editar Producto' : 'Nuevo Producto'}</h3>
              <button onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-full text-gray-400"><X size={24} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="flex flex-col md:flex-row gap-8">
                <div className="w-full md:w-48 space-y-4">
                  <div onClick={() => fileInputRef.current?.click()} className="aspect-square rounded-[2rem] border-4 border-dashed border-gray-100 hover:border-green-500 hover:bg-green-50 transition-all cursor-pointer flex flex-col items-center justify-center bg-gray-50 group overflow-hidden">
                    {formData.imageUrl ? <img src={formData.imageUrl} className="w-full h-full object-cover" /> : <Upload className="text-gray-300 group-hover:text-green-500" size={32} />}
                  </div>
                  <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />
                  <p className="text-[10px] font-black text-center text-gray-400 uppercase tracking-widest">Foto del Producto</p>
                </div>
                <div className="flex-1 space-y-4">
                  <input required className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-6 py-4 font-black text-lg outline-none" placeholder="Nombre del Producto" value={formData.name} onChange={e => setFormData(p => ({...p, name: e.target.value}))} />
                  <div className="grid grid-cols-2 gap-4">
                    <select className="bg-gray-50 border border-gray-200 rounded-2xl px-5 py-3 font-bold text-gray-700" value={formData.category} onChange={e => setFormData(p => ({...p, category: e.target.value}))}>
                      {categories.map(cat => <option key={cat} value={cat}>{cat.toUpperCase()}</option>)}
                    </select>
                    <input className="bg-gray-100 border border-gray-200 rounded-2xl px-5 py-3 font-mono text-sm text-gray-500" placeholder="SKU" value={formData.sku} onChange={e => setFormData(p => ({...p, sku: e.target.value}))} />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block ml-2">Stock</label>
                      <input required type="number" className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-5 py-3 font-black text-center" value={formData.quantity} onChange={e => setFormData(p => ({...p, quantity: Number(e.target.value)}))} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block ml-2">Unidad</label>
                      <input required className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-5 py-3 font-black text-center" value={formData.unit} onChange={e => setFormData(p => ({...p, unit: e.target.value}))} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block ml-2">Precio $</label>
                      <input required type="number" step="0.01" className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-5 py-3 font-black text-center" value={formData.price} onChange={e => setFormData(p => ({...p, price: Number(e.target.value)}))} />
                    </div>
                  </div>
                </div>
              </div>
              <button className="w-full py-5 bg-green-600 text-white rounded-[2rem] font-black text-lg hover:bg-green-700 shadow-xl shadow-green-100 uppercase transition-all">
                {editingProduct ? 'Guardar Cambios' : 'Crear Producto'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: AJUSTE RÁPIDO */}
      {isStockModalOpen && selectedProductForStock && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[250] p-4 text-gray-700">
          <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-md animate-in zoom-in-95">
            <div className="p-8 border-b bg-green-50 rounded-t-[3rem] flex justify-between items-center">
              <h3 className="text-xl font-black text-green-900">Ajustar Stock Rápido</h3>
              <button onClick={() => setIsStockModalOpen(false)} className="p-2 hover:bg-green-100 rounded-full text-green-700"><X /></button>
            </div>
            <form onSubmit={handleStockAdjustment} className="p-8 space-y-6">
              <div className="flex bg-gray-100 p-1 rounded-2xl">
                 <button type="button" onClick={() => setAdjustmentMode('add')} className={`flex-1 py-3 rounded-xl font-black text-xs uppercase ${adjustmentMode === 'add' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-400'}`}>Añadir / Quitar</button>
                 <button type="button" onClick={() => setAdjustmentMode('set')} className={`flex-1 py-3 rounded-xl font-black text-xs uppercase ${adjustmentMode === 'set' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-400'}`}>Fijar Total</button>
              </div>
              <div className="space-y-4">
                <p className="text-center font-bold text-gray-500">Producto: {selectedProductForStock.name}</p>
                <input required autoFocus type="number" className="w-full border-4 border-gray-100 rounded-3xl px-6 py-5 text-4xl font-black text-center outline-none focus:border-green-500" value={stockValue || ''} onChange={e => setStockValue(Number(e.target.value))} placeholder="0" />
                <textarea className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-5 py-4 text-sm font-bold h-24 resize-none" placeholder="Nota del ajuste (ej: Devolución, Conteo físico)..." value={stockNote} onChange={e => setStockNote(e.target.value)} />
              </div>
              <button className="w-full py-5 bg-green-600 text-white rounded-[2rem] font-black text-lg hover:bg-green-700 shadow-xl transition-all uppercase">
                Aplicar Ajuste
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
