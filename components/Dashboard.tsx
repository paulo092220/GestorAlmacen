
import React, { useEffect, useState } from 'react';
import { 
  TrendingUp, 
  Package, 
  AlertCircle, 
  Handshake,
  BrainCircuit,
  Calendar,
  Layers,
  Zap,
  Cpu,
  Key
} from 'lucide-react';
import { InventoryStats, Product, Consignment, Client } from '../types';
import { getInventoryInsights, AIInsight } from '../services/geminiService';

interface DashboardProps {
  stats: InventoryStats;
  products: Product[];
  consignments: Consignment[];
  clients: Client[];
}

// @ts-ignore - Inyectado por la plataforma
const aiStudio = window.aistudio;

const Dashboard: React.FC<DashboardProps> = ({ stats, products, consignments, clients }) => {
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [loadingAI, setLoadingAI] = useState(false);
  const [hasKey, setHasKey] = useState<boolean>(true);

  useEffect(() => {
    const checkKey = async () => {
      if (aiStudio) {
        const selected = await aiStudio.hasSelectedApiKey();
        setHasKey(selected);
      }
    };
    checkKey();
  }, []);

  useEffect(() => {
    const fetchAI = async () => {
      setLoadingAI(true);
      const data = await getInventoryInsights(products, consignments, clients);
      setInsights(data);
      setLoadingAI(false);
    };
    fetchAI();
  }, [products, consignments, clients, hasKey]);

  const handleOpenKeySelector = async () => {
    if (aiStudio) {
      await aiStudio.openSelectKey();
      setHasKey(true); // Proceder asumiendo éxito como indica la directriz
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold text-gray-800 tracking-tight">Panel de Control</h2>
          <p className="text-gray-500 mt-1 font-medium">Vista general del estado de tu almacén</p>
        </div>
        <div className="flex items-center gap-2 bg-white px-5 py-3 rounded-2xl border border-gray-100 shadow-sm">
          <Calendar size={18} className="text-green-600" />
          <span className="text-sm font-bold text-gray-700">{new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        </div>
      </header>

      {!hasKey && (
        <div className="bg-indigo-600 rounded-[2rem] p-6 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl shadow-indigo-100 animate-in slide-in-from-top-4">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-white/20 rounded-2xl backdrop-blur-sm">
              <Key size={32} className="text-white" />
            </div>
            <div>
              <h4 className="text-xl font-black">Activa el Analista con IA</h4>
              <p className="text-indigo-100 text-sm font-medium">Configura tu clave de API para recibir consejos estratégicos personalizados para tu negocio.</p>
            </div>
          </div>
          <button 
            onClick={handleOpenKeySelector}
            className="bg-white text-indigo-600 px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-indigo-50 transition-all shadow-lg active:scale-95 whitespace-nowrap"
          >
            Configurar API Key
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          title="Valor de Inventario" 
          value={`$${(stats.totalValue || 0).toLocaleString()}`} 
          icon={<TrendingUp className="text-green-600" size={24} />}
          color="bg-green-50"
          trend="Capital en stock"
        />
        <StatCard 
          title="Stock Bajo" 
          value={stats.lowStockItems} 
          icon={<Package className="text-orange-600" size={24} />}
          color="bg-orange-50"
          trend="Requiere atención"
        />
        <StatCard 
          title="Consignaciones" 
          value={stats.activeConsignments} 
          icon={<Handshake className="text-blue-600" size={24} />}
          color="bg-blue-50"
          trend="Cuentas activas"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Products */}
        <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
          <div className="p-6 border-b border-gray-50 flex justify-between items-center">
            <h3 className="text-lg font-black text-gray-800 uppercase tracking-tighter">Alertas de Reposición</h3>
            <span className="px-3 py-1 bg-gray-100 text-gray-400 rounded-full text-[10px] font-black uppercase tracking-widest">Top 5 Críticos</span>
          </div>
          <div className="divide-y divide-gray-50 flex-1">
            {products.filter(p => p.quantity < 20).slice(0, 5).map((p) => (
              <div key={p.id} className="p-5 flex items-center gap-4 hover:bg-gray-50/50 transition-colors group">
                <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center text-xl font-bold text-gray-300 group-hover:bg-orange-50 group-hover:text-orange-300 transition-all border border-transparent group-hover:border-orange-100 overflow-hidden">
                  {p.imageUrl ? (
                    <img src={p.imageUrl} className="w-full h-full object-cover" alt="" />
                  ) : (
                    p.name.charAt(0)
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-black text-gray-800 leading-tight">{p.name}</p>
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">{p.category} • {p.sku}</p>
                </div>
                <div className="text-right">
                  <p className={`text-lg font-black ${p.quantity < 10 ? 'text-red-600' : 'text-orange-600'}`}>{p.quantity} {p.unit}</p>
                  <div className="flex items-center gap-1 justify-end">
                    <AlertCircle size={10} className={p.quantity < 10 ? 'text-red-400' : 'text-orange-400'} />
                    <span className={`text-[9px] font-black uppercase tracking-tighter ${p.quantity < 10 ? 'text-red-400' : 'text-orange-400'}`}>
                      {p.quantity < 10 ? 'Urgente' : 'Bajo Stock'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {products.filter(p => p.quantity < 20).length === 0 && (
              <div className="flex flex-col items-center justify-center h-full p-20 text-gray-300 italic font-bold">
                <Layers size={48} className="mb-4 opacity-10" />
                <p>Todo el stock está en niveles óptimos.</p>
              </div>
            )}
          </div>
        </div>

        {/* AI/Local Insights */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
          <div className="p-6 border-b border-gray-50 bg-green-600 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BrainCircuit size={20} />
              <h3 className="text-lg font-black uppercase tracking-tighter">Sugerencias</h3>
            </div>
            {loadingAI && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>}
          </div>
          <div className="p-6 space-y-4 overflow-y-auto max-h-[500px]">
            {insights.map((insight, idx) => (
              <div key={idx} className="p-5 rounded-2xl bg-gray-50 border border-gray-100 relative group hover:border-green-200 transition-all">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-black text-gray-800 text-xs uppercase tracking-tight">{insight.title}</h4>
                  <div className="flex items-center gap-2">
                    <span className={`text-[8px] px-2 py-0.5 rounded-full font-black uppercase flex items-center gap-1 ${
                      insight.source === 'IA' ? 'bg-green-100 text-green-700' : 'bg-indigo-100 text-indigo-700'
                    }`}>
                      {insight.source === 'IA' ? <Zap size={8} /> : <Cpu size={8} />}
                      {insight.source}
                    </span>
                    <span className={`text-[8px] px-2 py-0.5 rounded-full font-black uppercase ${
                      insight.priority === 'Alta' ? 'bg-red-100 text-red-600' : 
                      insight.priority === 'Media' ? 'bg-orange-100 text-orange-600' : 
                      'bg-blue-100 text-blue-600'
                    }`}>
                      {insight.priority}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-gray-500 font-medium leading-relaxed">{insight.description}</p>
              </div>
            ))}
            {insights.length === 0 && !loadingAI && (
              <div className="py-20 text-center">
                 <p className="text-gray-300 font-bold italic text-sm">No hay recomendaciones disponibles hoy.</p>
              </div>
            )}
          </div>
          <div className="p-4 bg-gray-50 border-t border-gray-100 mt-auto text-center">
             <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">
               {hasKey ? (navigator.onLine ? "Conectado: Análisis via Gemini" : "Desconectado: Motor Local") : "Analista IA Desactivado (Sin Clave)"}
             </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color: string; trend: string }> = ({ title, value, icon, color, trend }) => (
  <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:shadow-xl hover:translate-y-[-2px] transition-all cursor-default">
    <div className="flex justify-between items-start mb-6">
      <div className={`p-4 rounded-2xl ${color}`}>
        {icon}
      </div>
    </div>
    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{title}</p>
    <h3 className="text-3xl font-black text-gray-800 mt-1 tracking-tighter">{value}</h3>
    <p className="text-[10px] text-gray-400 font-bold mt-2 uppercase tracking-tighter">
      {trend}
    </p>
  </div>
);

export default Dashboard;
