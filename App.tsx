
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { HashRouter, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  Handshake, 
  BarChart3, 
  ChevronRight,
  LogOut,
  Gift,
  ShoppingCart,
  Users,
  Save,
  Settings as SettingsIcon,
  Clock
} from 'lucide-react';
import { Product, Client, Consignment, InventoryStats, StockEntry, ConsumptionEntry, Sale, AppConfig } from './types';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import Consignments from './components/Consignments';
import Statistics from './components/Statistics';
import Consumption from './components/Consumption';
import Sales from './components/Sales';
import Clients from './components/Clients';
import Settings from './components/Settings';
import Login from './components/Login';
import { syncRealTime } from './services/timeService';

const DEFAULT_CATEGORIES = [
  'Frutas y Verduras',
  'Lácteos',
  'Carnes y Embutidos',
  'Abarrotes/Secos',
  'Bebidas',
  'Congelados',
  'Otros'
];

const INITIAL_PRODUCTS: Product[] = [
  { id: '1', name: 'Leche Entera 1L', category: 'Lácteos', sku: 'LAC-2024-X1', quantity: 150, unit: 'unidades', price: 1.2, lastUpdated: '2024-03-20' },
  { id: '2', name: 'Manzana Fuji', category: 'Frutas y Verduras', sku: 'FRU-2024-Y2', quantity: 45, unit: 'kg', price: 2.5, lastUpdated: '2024-03-22' },
  { id: '3', name: 'Arroz Integral 5kg', category: 'Abarrotes/Secos', sku: 'ABA-2024-Z3', quantity: 80, unit: 'sacos', price: 15.0, lastUpdated: '2024-03-10' },
  { id: '4', name: 'Pechuga de Pollo', category: 'Carnes y Embutidos', sku: 'CAR-2024-W4', quantity: 12, unit: 'kg', price: 8.5, lastUpdated: '2024-03-24' },
];

const STORAGE_KEYS = {
  PRODUCTS: 'at_products',
  CLIENTS: 'at_clients',
  CONSIGNMENTS: 'at_consignments',
  CATEGORIES: 'at_categories',
  STOCK_ENTRIES: 'at_stock_entries',
  CONSUMPTION: 'at_consumption',
  SALES: 'at_sales',
  CONFIG: 'at_config'
};

// Utilidad para IndexedDB (Persistencia de Directorio)
const idb = {
  dbName: 'AlimenTrackDB',
  storeName: 'Handles',
  async getDB() {
    return new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(this.dbName, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(this.storeName);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },
  async saveHandle(handle: FileSystemDirectoryHandle) {
    const db = await this.getDB();
    const tx = db.transaction(this.storeName, 'readwrite');
    tx.objectStore(this.storeName).put(handle, 'backupDir');
    return new Promise((resolve) => tx.oncomplete = resolve);
  },
  async getHandle(): Promise<FileSystemDirectoryHandle | null> {
    const db = await this.getDB();
    const tx = db.transaction(this.storeName, 'readonly');
    const request = tx.objectStore(this.storeName).get('backupDir');
    return new Promise((resolve) => request.onsuccess = () => resolve(request.result));
  }
};

const App: React.FC = () => {
  const [userRole, setUserRole] = useState<'admin' | 'ventas' | null>(() => {
    return (localStorage.getItem('at_user_role') as 'admin' | 'ventas' | null) || null;
  });

  const [products, setProducts] = useState<Product[]>(() => JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || JSON.stringify(INITIAL_PRODUCTS)));
  const [clients, setClients] = useState<Client[]>(() => JSON.parse(localStorage.getItem(STORAGE_KEYS.CLIENTS) || '[]'));
  const [consignments, setConsignments] = useState<Consignment[]>(() => JSON.parse(localStorage.getItem(STORAGE_KEYS.CONSIGNMENTS) || '[]'));
  const [categories, setCategories] = useState<string[]>(() => JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES) || JSON.stringify(DEFAULT_CATEGORIES)));
  const [stockEntries, setStockEntries] = useState<StockEntry[]>(() => JSON.parse(localStorage.getItem(STORAGE_KEYS.STOCK_ENTRIES) || '[]'));
  const [consumptionEntries, setConsumptionEntries] = useState<ConsumptionEntry[]>(() => JSON.parse(localStorage.getItem(STORAGE_KEYS.CONSUMPTION) || '[]'));
  const [sales, setSales] = useState<Sale[]>(() => JSON.parse(localStorage.getItem(STORAGE_KEYS.SALES) || '[]'));
  const [voidRecords, setVoidRecords] = useState<any[]>(() => JSON.parse(localStorage.getItem('at_void_records') || '[]'));
  
  const [config, setConfig] = useState<AppConfig>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CONFIG);
    if (saved) return JSON.parse(saved);
    return { autoBackupOnStart: false, backupDirectoryName: null, ticketTitle: 'THE BROTHER\'S', adminPassword: 'admin', ventasPassword: 'ventas' };
  });

  const [dirHandle, setDirHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [lastBackupTime, setLastBackupTime] = useState<string | null>(null);
  const [isBackupActive, setIsBackupActive] = useState(false);

  // Intentar recuperar el dirHandle de IndexedDB al montar
  useEffect(() => {
    idb.getHandle().then(handle => {
      if (handle) setDirHandle(handle);
    });
    
    // Sincronizar hora real para prevenir artimañas con el reloj local
    syncRealTime();
  }, []);

  const performAutoBackup = useCallback(async (manualHandle?: FileSystemDirectoryHandle) => {
    const targetHandle = manualHandle || dirHandle;
    if (!targetHandle) return;

    try {
      // Verificar permisos
      const permission = await targetHandle.queryPermission({ mode: 'readwrite' });
      if (permission !== 'granted') {
        setIsBackupActive(false);
        return;
      }

      const fileHandle = await targetHandle.getFileHandle('AlimenTrack_AutoBackup.json', { create: true });
      const writable = await fileHandle.createWritable();
      
      const backupData = {
        products, clients, consignments, categories, stockEntries, consumptionEntries, sales, config,
        timestamp: new Date().toISOString()
      };

      await writable.write(JSON.stringify(backupData, null, 2));
      await writable.close();
      setLastBackupTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setIsBackupActive(true);
      console.log('Autoguardado completado.');
    } catch (error) {
      console.error('Error en autoguardado:', error);
      setIsBackupActive(false);
    }
  }, [dirHandle, products, clients, consignments, categories, stockEntries, consumptionEntries, sales, config]);

  // Timer de 5 minutos
  useEffect(() => {
    if (dirHandle && config.autoBackupOnStart) {
      // Realizar un primer guardado inmediato al activar/cargar
      performAutoBackup();
      
      const interval = setInterval(() => {
        performAutoBackup();
      }, 5 * 60 * 1000); 
      return () => clearInterval(interval);
    }
  }, [dirHandle, config.autoBackupOnStart, performAutoBackup]);

  // Guardar en localStorage
  useEffect(() => {
    if (userRole) {
      localStorage.setItem('at_user_role', userRole);
    } else {
      localStorage.removeItem('at_user_role');
    }
    
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(clients));
    localStorage.setItem(STORAGE_KEYS.CONSIGNMENTS, JSON.stringify(consignments));
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    localStorage.setItem(STORAGE_KEYS.STOCK_ENTRIES, JSON.stringify(stockEntries));
    localStorage.setItem(STORAGE_KEYS.CONSUMPTION, JSON.stringify(consumptionEntries));
    localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(sales));
    localStorage.setItem('at_void_records', JSON.stringify(voidRecords));
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
  }, [products, clients, consignments, categories, stockEntries, consumptionEntries, sales, config]);

  const handleSetDirHandle = async (handle: FileSystemDirectoryHandle | null) => {
    if (handle) {
      await idb.saveHandle(handle);
    }
    setDirHandle(handle);
  };

  const handleFactoryReset = () => {
    if (confirm('¡ADVERTENCIA CRÍTICA! Esta acción eliminará permanentemente todos tus datos. ¿Deseas continuar?')) {
      Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
      window.location.reload();
    }
  };

  const stats: InventoryStats = useMemo(() => ({
    totalValue: products.reduce((acc, p) => acc + (p.price * p.quantity), 0),
    lowStockItems: products.filter(p => p.quantity < 20).length,
    activeConsignments: consignments.filter(c => c.status === 'Activo').length
  }), [products, consignments]);

  if (!userRole) {
    return <Login onLogin={setUserRole} config={config} />;
  }

  return (
    <HashRouter>
      <div className="flex min-h-screen bg-gray-50">
        <aside className="w-64 bg-green-900 text-white flex flex-col fixed h-full shadow-xl print:hidden">
          <div className="p-6 flex items-center gap-3">
            <div className="bg-green-500 p-2 rounded-lg">
              <Package className="text-white" size={24} />
            </div>
            <h1 className="text-xl font-bold tracking-tight">AlimenTrack</h1>
          </div>
          <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
            <SidebarLink to="/" icon={<LayoutDashboard size={20} />} label="Panel Control" />
            <SidebarLink to="/inventario" icon={<Package size={20} />} label="Inventario" />
            <SidebarLink to="/ventas" icon={<ShoppingCart size={20} />} label="Ventas Directas" />
            <SidebarLink to="/consignaciones" icon={<Handshake size={20} />} label="Consignaciones" />
            <SidebarLink to="/clientes" icon={<Users size={20} />} label="Clientes" />
            {userRole === 'admin' && (
              <SidebarLink to="/consumos" icon={<Gift size={20} />} label="Consumos / Regalos" />
            )}
            <SidebarLink to="/estadisticas" icon={<BarChart3 size={20} />} label="Estadísticas" />
            {userRole === 'admin' && (
              <SidebarLink to="/configuracion" icon={<SettingsIcon size={20} />} label="Configuración" />
            )}
          </nav>
          <div className="p-4 border-t border-green-800">
            <button 
              onClick={() => setUserRole(null)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-green-100 hover:bg-green-800 transition-all mb-4"
            >
              <LogOut size={20} />
              <span className="font-medium">Cerrar Sesión</span>
            </button>
            <div className={`flex items-center gap-3 p-3 rounded-xl mb-4 border transition-all ${isBackupActive ? 'bg-green-800/40 border-green-500/50' : 'bg-orange-950/40 border-orange-800/50'}`}>
              <div className={`p-2 rounded-lg relative ${isBackupActive ? 'bg-green-500/20 text-green-400' : 'bg-orange-500/20 text-orange-400'}`}>
                {isBackupActive ? <Save size={16} /> : <Clock size={16} />}
                {isBackupActive && <span className="absolute -top-1 -right-1 w-2 h-2 bg-green-400 rounded-full animate-ping"></span>}
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-[10px] font-black uppercase tracking-widest ${isBackupActive ? 'text-green-400' : 'text-orange-400'}`}>
                  {isBackupActive ? 'Auto-Backup Activo' : 'Copia Desactiva'}
                </p>
                <p className="text-[9px] text-green-100 font-medium truncate">
                  {lastBackupTime ? `Última: ${lastBackupTime}` : 'Sin respaldo'}
                </p>
              </div>
            </div>
          </div>
        </aside>
        <main className="flex-1 ml-64 p-8 print:m-0 print:p-0">
          <Routes>
            <Route path="/" element={<Dashboard stats={stats} products={products} consignments={consignments} clients={clients} />} />
            <Route path="/inventario" element={<Inventory products={products} setProducts={setProducts} categories={categories} setCategories={setCategories} stockEntries={stockEntries} setStockEntries={setStockEntries} userRole={userRole} />} />
            <Route path="/ventas" element={<Sales products={products} setProducts={setProducts} clients={clients} sales={sales} setSales={setSales} config={config} userRole={userRole} setVoidRecords={setVoidRecords} />} />
            <Route path="/consignaciones" element={<Consignments products={products} clients={clients} setClients={setClients} consignments={consignments} setConsignments={setConsignments} setProducts={setProducts} config={config} userRole={userRole} setVoidRecords={setVoidRecords} />} />
            <Route path="/clientes" element={<Clients clients={clients} setClients={setClients} />} />
            <Route 
              path="/consumos" 
              element={
                userRole === 'admin' ? (
                  <Consumption products={products} setProducts={setProducts} consumptionEntries={consumptionEntries} setConsumptionEntries={setConsumptionEntries} />
                ) : (
                  <Navigate to="/" />
                )
              } 
            />
            <Route path="/estadisticas" element={<Statistics products={products} sales={sales} clients={clients} consumptionEntries={consumptionEntries} categories={categories} voidRecords={voidRecords} setVoidRecords={setVoidRecords} consignments={consignments} />} />
            {userRole === 'admin' && (
              <Route path="/configuracion" element={<Settings data={{products, clients, consignments, categories, stockEntries, consumptionEntries, sales}} setters={{setProducts, setClients, setConsignments, setCategories, setStockEntries, setConsumptionEntries, setSales}} config={config} setConfig={setConfig} setDirHandle={handleSetDirHandle} dirHandle={dirHandle} onFactoryReset={handleFactoryReset} performAutoBackup={performAutoBackup} />} />
            )}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  );
};

const SidebarLink: React.FC<{ to: string; icon: React.ReactNode; label: string }> = ({ to, icon, label }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link to={to} className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${isActive ? 'bg-green-700 text-white shadow-inner' : 'text-green-100 hover:bg-green-800'}`}>
      {icon}
      <span className="font-medium">{label}</span>
      {isActive && <ChevronRight size={14} className="ml-auto opacity-50" />}
    </Link>
  );
};

export default App;
