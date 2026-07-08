
import React, { useState, useRef, useEffect } from 'react';
import { 
  Download, 
  Upload, 
  FolderSync, 
  HardDrive, 
  ShieldCheck, 
  AlertTriangle, 
  Settings as SettingsIcon,
  RefreshCw,
  CheckCircle2,
  Trash2,
  Database,
  BrainCircuit,
  Key,
  ExternalLink,
  Clock,
  Store,
  FileText,
  Lock
} from 'lucide-react';
import { Product, Client, Consignment, StockEntry, ConsumptionEntry, Sale, AppConfig } from '../types';

interface SettingsProps {
  data: {
    products: Product[];
    clients: Client[];
    consignments: Consignment[];
    categories: string[];
    stockEntries: StockEntry[];
    consumptionEntries: ConsumptionEntry[];
    sales: Sale[];
  };
  setters: {
    setProducts: (d: Product[]) => void;
    setClients: (d: Client[]) => void;
    setConsignments: (d: Consignment[]) => void;
    setCategories: (d: string[]) => void;
    setStockEntries: (d: StockEntry[]) => void;
    setConsumptionEntries: (d: ConsumptionEntry[]) => void;
    setSales: (d: Sale[]) => void;
  };
  config: AppConfig;
  setConfig: React.Dispatch<React.SetStateAction<AppConfig>>;
  dirHandle: FileSystemDirectoryHandle | null;
  setDirHandle: (h: FileSystemDirectoryHandle | null) => void;
  onFactoryReset: () => void;
  performAutoBackup: (h?: FileSystemDirectoryHandle) => Promise<void>;
}

// @ts-ignore
const aiStudio = window.aistudio;

const Settings: React.FC<SettingsProps> = ({ data, setters, config, setConfig, dirHandle, setDirHandle, onFactoryReset, performAutoBackup }) => {
  const [isExporting, setIsExporting] = useState(false);
  const [hasKey, setHasKey] = useState<boolean>(false);
  const [needsPermission, setNeedsPermission] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const checkKey = async () => {
      if (aiStudio) {
        const selected = await aiStudio.hasSelectedApiKey();
        setHasKey(selected);
      }
    };
    checkKey();
  }, []);

  // Verificar si la carpeta necesita re-autorización
  useEffect(() => {
    const checkPermission = async () => {
      if (dirHandle) {
        const permission = await dirHandle.queryPermission({ mode: 'readwrite' });
        setNeedsPermission(permission !== 'granted');
      }
    };
    checkPermission();
  }, [dirHandle]);

  const showStatus = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setStatusMessage({ text, type });
    setTimeout(() => setStatusMessage(null), 5000);
  };

  const handleManualExport = () => {
    setIsExporting(true);
    try {
      const fullData = JSON.stringify(data, null, 2);
      const blob = new Blob([fullData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `AlimenTrack_ManualBackup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showStatus('Copia de seguridad descargada.', 'success');
    } catch (err) {
      showStatus('Error al exportar.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleLinkDirectory = async () => {
    try {
      // @ts-ignore
      const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
      setDirHandle(handle);
      setConfig(prev => ({ ...prev, backupDirectoryName: handle.name, autoBackupOnStart: true }));
      setNeedsPermission(false);
      // Forzar primer backup
      await performAutoBackup(handle);
      showStatus(`Carpeta vinculada: ${handle.name}. Autoguardado cada 5 min.`, 'success');
    } catch (e) {
      showStatus('Operación cancelada o sin permisos.', 'error');
    }
  };

  const handleRequestPermission = async () => {
    if (!dirHandle) return;
    try {
      // @ts-ignore
      const permission = await dirHandle.requestPermission({ mode: 'readwrite' });
      if (permission === 'granted') {
        setNeedsPermission(false);
        await performAutoBackup();
        showStatus('Acceso recuperado con éxito.', 'success');
      }
    } catch (e) {
      showStatus('No se concedió el permiso.', 'error');
    }
  };

  const handleManualImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const importedData = JSON.parse(event.target?.result as string);
        if (confirm('¿Reemplazar TODOS los datos con este archivo?')) {
          setters.setProducts(importedData.products || []);
          setters.setClients(importedData.clients || []);
          setters.setConsignments(importedData.consignments || []);
          setters.setCategories(importedData.categories || []);
          setters.setStockEntries(importedData.stockEntries || []);
          setters.setConsumptionEntries(importedData.consumptionEntries || []);
          setters.setSales(importedData.sales || []);
          showStatus('Datos restaurados.', 'success');
        }
      } catch (err) {
        showStatus('Archivo inválido.', 'error');
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20 text-gray-700">
      <header>
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-green-100 text-green-700 rounded-xl">
            <SettingsIcon size={28} />
          </div>
          <h2 className="text-3xl font-black text-gray-800 tracking-tight">Configuración</h2>
        </div>
        <p className="text-gray-500 font-medium">Administra el respaldo automático y la identidad del negocio.</p>
      </header>

      {statusMessage && (
        <div className={`p-4 rounded-2xl flex items-center gap-3 animate-in slide-in-from-top-4 ${
          statusMessage.type === 'success' ? 'bg-green-50 text-green-700 border border-green-100' :
          statusMessage.type === 'error' ? 'bg-red-50 text-red-700 border border-red-100' : 
          'bg-blue-50 text-blue-700 border border-blue-100'
        }`}>
          {statusMessage.type === 'success' ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
          <span className="font-bold text-sm">{statusMessage.text}</span>
        </div>
      )}

      {/* IDENTIDAD Y SEGURIDAD */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-green-50 text-green-600 rounded-2xl">
              <Store size={24} />
            </div>
            <div>
              <h3 className="text-xl font-black text-gray-800">Identidad del Negocio</h3>
              <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">Encabezado de Tickets</p>
            </div>
          </div>
          <input 
            className="w-full bg-gray-50 border-2 border-transparent focus:border-green-500 focus:bg-white rounded-2xl px-6 py-4 font-black text-lg outline-none transition-all" 
            placeholder="Nombre del Negocio" 
            value={config.ticketTitle} 
            onChange={e => setConfig(prev => ({ ...prev, ticketTitle: e.target.value }))} 
          />
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
              <Lock size={24} />
            </div>
            <div>
              <h3 className="text-xl font-black text-gray-800">Seguridad de Acceso</h3>
              <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">Contraseñas de Usuarios</p>
            </div>
          </div>
          <div className="space-y-4 mt-auto">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">Contraseña Admin</label>
              <input 
                type="text"
                className="w-full bg-gray-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white rounded-xl px-5 py-3 font-bold text-gray-700 outline-none transition-all" 
                placeholder="Contraseña Admin" 
                value={config.adminPassword || 'admin'} 
                onChange={e => setConfig(prev => ({ ...prev, adminPassword: e.target.value }))} 
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">Contraseña Ventas</label>
              <input 
                type="text"
                className="w-full bg-gray-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white rounded-xl px-5 py-3 font-bold text-gray-700 outline-none transition-all" 
                placeholder="Contraseña Ventas" 
                value={config.ventasPassword || 'ventas'} 
                onChange={e => setConfig(prev => ({ ...prev, ventasPassword: e.target.value }))} 
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* AUTOGUARDADO PERSISTENTE */}
        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-green-50 text-green-600 rounded-2xl">
              <Clock size={24} />
            </div>
            <div>
              <h3 className="text-xl font-black text-gray-800">Autoguardado 5m</h3>
              <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">Respaldos Automáticos</p>
            </div>
          </div>
          
          <div className={`p-5 rounded-2xl border mb-6 transition-all ${needsPermission ? 'bg-orange-50 border-orange-100' : 'bg-gray-50 border-gray-100'}`}>
            <p className="text-[10px] font-black text-gray-400 uppercase mb-2">Estado de Carpeta</p>
            <p className={`font-black text-sm truncate ${needsPermission ? 'text-orange-600' : 'text-gray-700'}`}>
              {dirHandle ? `📁 ${dirHandle.name}` : '❌ No vinculada'}
            </p>
            {needsPermission && (
              <p className="text-[10px] text-orange-400 font-bold mt-2 flex items-center gap-1">
                <Lock size={10}/> Requiere permiso de escritura
              </p>
            )}
          </div>

          <div className="space-y-4 mt-auto">
            {needsPermission && dirHandle ? (
              <button 
                onClick={handleRequestPermission}
                className="w-full py-4 bg-orange-500 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-orange-600 shadow-lg shadow-orange-100 flex items-center justify-center gap-2"
              >
                <ShieldCheck size={18}/> Re-Autorizar Acceso
              </button>
            ) : (
              <button 
                onClick={handleLinkDirectory} 
                className="w-full flex items-center justify-center gap-3 py-4 bg-green-600 text-white rounded-2xl font-black hover:bg-green-700 shadow-lg shadow-green-100 uppercase tracking-widest text-xs"
              >
                <HardDrive size={18} /> {dirHandle ? 'Cambiar Carpeta' : 'Vincular y Activar'}
              </button>
            )}
            <p className="text-[10px] text-gray-400 font-medium leading-tight text-center">
              Se creará el archivo <code className="bg-gray-100 px-1">AlimenTrack_AutoBackup.json</code> automáticamente cada 5 minutos.
            </p>
          </div>
        </div>

        {/* RESPALDO MANUAL */}
        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
              <Database size={24} />
            </div>
            <div>
              <h3 className="text-xl font-black text-gray-800">Copia Manual</h3>
              <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">Importar / Exportar</p>
            </div>
          </div>
          <div className="space-y-4 mt-auto">
            <button onClick={handleManualExport} disabled={isExporting} className="w-full flex items-center justify-center gap-3 py-4 bg-gray-100 text-gray-700 rounded-2xl font-black hover:bg-gray-200 transition-all uppercase tracking-widest text-xs">
              {isExporting ? <RefreshCw className="animate-spin" size={18} /> : <Download size={18} />} Descargar Copia (.json)
            </button>
            <button onClick={() => fileInputRef.current?.click()} className="w-full flex items-center justify-center gap-3 py-4 border-2 border-gray-100 text-gray-400 rounded-2xl font-black hover:bg-gray-50 transition-all uppercase tracking-widest text-xs">
              <Upload size={18} /> Cargar Respaldo
            </button>
            <input type="file" ref={fileInputRef} onChange={handleManualImport} accept=".json" className="hidden" />
          </div>
        </div>
      </div>

      <div className="bg-rose-50 p-8 rounded-[2.5rem] border border-rose-100 mt-12 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="p-4 bg-rose-600 text-white rounded-2xl shadow-lg"><Trash2 size={24} /></div>
          <div>
            <h4 className="text-xl font-black text-rose-900 mb-1">Zona de Peligro</h4>
            <p className="text-sm text-rose-700 font-medium max-w-xl">Borrara permanentemente productos, clientes, deudas y ventas.</p>
          </div>
        </div>
        <button onClick={onFactoryReset} className="px-8 py-4 bg-rose-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-rose-700">Limpiar Todo</button>
      </div>
    </div>
  );
};

export default Settings;
