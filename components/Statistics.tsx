
import React, { useMemo, useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line,
  Legend,
  AreaChart,
  Area
} from 'recharts';
// Import missing icons from lucide-react including BarChart3
import { 
  TrendingUp, 
  ShoppingCart, 
  Wallet, 
  Gift, 
  Package,
  TrendingDown,
  ChevronUp,
  AlertCircle,
  BarChart3,
  FileText,
  Printer,
  Trash2,
  Calendar as CalendarIcon
} from 'lucide-react';
import { Product, Sale, Client, ConsumptionEntry, VoidRecord, Consignment } from '../types';

interface StatisticsProps {
  products: Product[];
  sales: Sale[];
  clients: Client[];
  consumptionEntries: ConsumptionEntry[];
  categories: string[];
  voidRecords: VoidRecord[];
  setVoidRecords: React.Dispatch<React.SetStateAction<VoidRecord[]>>;
  consignments: Consignment[];
}

const COLORS = {
  indigo: '#4f46e5',
  green: '#10b981',
  orange: '#f59e0b',
  red: '#ef4444',
  pink: '#ec4899',
  blue: '#3b82f6',
  gray: '#9ca3af'
};

const CHART_COLORS = [COLORS.indigo, COLORS.green, COLORS.orange, COLORS.blue, COLORS.pink, COLORS.red];

const Statistics: React.FC<StatisticsProps> = ({ products, sales, clients, consumptionEntries, categories, voidRecords, setVoidRecords, consignments }) => {
  
  // 1. Calculos de KPIs
  const kpis = useMemo(() => {
    const totalSalesRevenue = sales.reduce((acc, s) => acc + s.total, 0);
    const totalPendingDebt = clients.reduce((acc, c) => acc + c.balance, 0);
    const inventoryValue = products.reduce((acc, p) => acc + (p.price * p.quantity), 0);
    const consumptionValue = consumptionEntries.reduce((acc, c) => {
        const product = products.find(p => p.id === c.productId);
        return acc + (c.quantity * (product?.price || 0));
    }, 0);

    return {
      revenue: totalSalesRevenue,
      debt: totalPendingDebt,
      inventory: inventoryValue,
      loss: consumptionValue
    };
  }, [sales, clients, products, consumptionEntries]);

  // 2. Datos para gráfico de Ventas vs Deudas (Comparativa de flujo)
  const cashVsCreditData = [
    { name: 'Ventas Efectivo', value: kpis.revenue, color: COLORS.indigo },
    { name: 'Saldos Pendientes', value: kpis.debt, color: COLORS.red },
  ];

  // 3. Datos para distribución de Consumo (Regalo vs Merma)
  const consumptionData = useMemo(() => {
    const types = ['Regalo', 'Consumo Personal', 'Merma'];
    return types.map(type => ({
      name: type,
      value: consumptionEntries.filter(c => c.type === type).reduce((acc, curr) => acc + curr.quantity, 0)
    })).filter(d => d.value > 0);
  }, [consumptionEntries]);

  // 4. Top 5 Productos más Vendidos
  const topSoldProducts = useMemo(() => {
    const productCounts: Record<string, number> = {};
    sales.forEach(s => {
      productCounts[s.productName] = (productCounts[s.productName] || 0) + s.quantity;
    });
    return Object.entries(productCounts)
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  }, [sales]);

  // 5. Ranking de Clientes Deudores
  const topDebtors = useMemo(() => {
    return [...clients]
      .filter(c => c.balance > 0)
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 5)
      .map(c => ({ name: c.name, saldo: c.balance }));
  }, [clients]);

  // 6. Evolución de Ventas (Agrupado por día)
  const salesEvolution = useMemo(() => {
    const daily: Record<string, number> = {};
    sales.forEach(s => {
        daily[s.date] = (daily[s.date] || 0) + s.total;
    });
    return Object.entries(daily)
        .map(([date, total]) => ({ date, total }))
        .sort((a, b) => a.date.localeCompare(b.date));
  }, [sales]);

  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);

  // Cálculos para el Corte Diario
  const dailyReport = useMemo(() => {
    const daySales = sales.filter(s => s.date === reportDate);
    const dayConsignments = consignments.filter(c => c.date === reportDate);
    const dayVoids = voidRecords.filter(v => v.deletedAt === reportDate);

    const dayAbonos: { id: string, clientName: string, amount: number, note?: string }[] = [];
    let totalAbonos = 0;

    clients.forEach(client => {
      client.history.forEach(tx => {
        if (tx.type === 'Abono' && tx.date === reportDate) {
          dayAbonos.push({
            id: tx.id,
            clientName: client.name,
            amount: tx.amount,
            note: tx.note || tx.description
          });
          totalAbonos += tx.amount;
        }
      });
    });

    const totalSales = daySales.reduce((acc, s) => acc + s.total, 0);
    const totalConsignments = dayConsignments.reduce((acc, c) => acc + c.totalPrice, 0);
    const totalVoids = dayVoids.reduce((acc, v) => acc + v.total, 0);

    let productsSold = 0;
    const productsBreakdown: Record<string, { name: string, quantity: number, total: number, type: 'Venta' | 'Consignación', clientName?: string }> = {};

    daySales.forEach(s => {
      s.items.forEach(i => {
        productsSold += i.quantity;
        const key = `${i.productId}_venta`;
        if (!productsBreakdown[key]) {
          productsBreakdown[key] = { name: i.productName, quantity: 0, total: 0, type: 'Venta' };
        }
        productsBreakdown[key].quantity += i.quantity;
        productsBreakdown[key].total += i.subtotal;
      });
    });
    
    dayConsignments.forEach(c => {
      const client = clients.find(cl => cl.id === c.clientId);
      const clientName = client?.name || 'Desconocido';
      c.items.forEach(i => {
        productsSold += i.quantity;
        const key = `${i.productId}_consignacion_${c.clientId}`;
        if (!productsBreakdown[key]) {
          productsBreakdown[key] = { name: i.productName, quantity: 0, total: 0, type: 'Consignación', clientName };
        }
        productsBreakdown[key].quantity += i.quantity;
        productsBreakdown[key].total += i.subtotal;
      });
    });

    const productsList = Object.values(productsBreakdown).sort((a, b) => b.quantity - a.quantity);

    return { totalSales, totalConsignments, totalVoids, productsSold, daySales, dayConsignments, dayVoids, productsList, dayAbonos, totalAbonos };
  }, [reportDate, sales, consignments, voidRecords, clients]);

  const printDailyReport = () => {
    window.print();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="print:hidden space-y-8">
      <header>
        <div className="flex items-center gap-3 mb-1">
          <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
            <BarChart3 size={24} />
          </div>
          <h2 className="text-3xl font-black text-gray-800 tracking-tight">Análisis Inteligente</h2>
        </div>
        <p className="text-gray-500 font-medium ml-11">Consolidado de ventas, inventario y cuentas por cobrar</p>
      </header>

      {/* Grid de KPIs Superiores */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatWidget 
          label="Ventas Directas" 
          value={`$${(kpis.revenue || 0).toLocaleString()}`} 
          icon={<ShoppingCart size={20} />} 
          subtext="Total recaudado"
          color="bg-indigo-600"
          trend="+12%"
        />
        <StatWidget 
          label="Cuentas por Cobrar" 
          value={`$${(kpis.debt || 0).toLocaleString()}`} 
          icon={<Wallet size={20} />} 
          subtext="Deuda de clientes"
          color="bg-red-500"
          trend="Acción requerida"
          negative
        />
        <StatWidget 
          label="Valor Almacén" 
          value={`$${(kpis.inventory || 0).toLocaleString()}`} 
          icon={<Package size={20} />} 
          subtext="Capital en stock"
          color="bg-green-600"
        />
        <StatWidget 
          label="Salidas no comerciales" 
          value={`$${(kpis.loss || 0).toLocaleString()}`} 
          icon={<Gift size={20} />} 
          subtext="Mermas / Regalos"
          color="bg-orange-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Evolución de Ventas */}
        <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-xl font-black text-gray-800">Evolución Comercial</h3>
            <div className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-[10px] font-black uppercase tracking-widest">Ventas en $</div>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesEvolution}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLORS.indigo} stopOpacity={0.1}/>
                    <stop offset="95%" stopColor={COLORS.indigo} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold', fill: '#9ca3af' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold', fill: '#9ca3af' }} />
                <Tooltip 
                   contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="total" stroke={COLORS.indigo} strokeWidth={4} fillOpacity={1} fill="url(#colorTotal)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Distribución Financiera */}
        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
          <h3 className="text-xl font-black text-gray-800 mb-8">Liquidez vs Crédito</h3>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={cashVsCreditData}
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {cashVsCreditData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-6 p-4 bg-gray-50 rounded-2xl flex items-start gap-3">
             <AlertCircle size={18} className="text-gray-400 mt-0.5" />
             <p className="text-[10px] text-gray-500 font-bold leading-relaxed">
               Actualmente el {String(((kpis.revenue + kpis.debt) > 0 ? ((kpis.debt / (kpis.revenue + kpis.debt)) * 100) : 0).toFixed(1))}% de tus ingresos esperados se encuentran en cuentas por cobrar.
             </p>
          </div>
        </div>

        {/* Top Productos */}
        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
          <h3 className="text-xl font-black text-gray-800 mb-8">Rotación de Productos</h3>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topSoldProducts} layout="vertical" margin={{ left: 20 }}>
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 'black', fill: '#374151' }} width={80} />
                <Tooltip cursor={{ fill: '#f3f4f6' }} contentStyle={{ borderRadius: '12px', border: 'none' }} />
                <Bar dataKey="quantity" fill={COLORS.green} radius={[0, 10, 10, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-center text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-4">Top 5 más vendidos (u.)</p>
        </div>

        {/* Ranking Deudores */}
        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
          <h3 className="text-xl font-black text-gray-800 mb-8">Control de Cobranza</h3>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topDebtors}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 'black', fill: '#374151' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 'bold', fill: '#9ca3af' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none' }} />
                <Bar dataKey="saldo" fill={COLORS.red} radius={[10, 10, 0, 0]} barSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-center text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-4">Mayores deudores activos ($)</p>
        </div>

        {/* Gráfico de Consumos */}
        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
          <h3 className="text-xl font-black text-gray-800 mb-8">Destino de Stock Especial</h3>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={consumptionData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, percent }) => (percent && !isNaN(percent)) ? `${(percent * 100).toFixed(0)}%` : '0%'}
                >
                  {consumptionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '9px', fontWeight: 'bold' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <p className="text-center text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-4">Distribución por tipo (%)</p>
        </div>

      </div>

      {/* CORTES DIARIOS Y AUDITORÍA */}
      <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div>
            <h3 className="text-2xl font-black text-gray-800 flex items-center gap-2"><FileText size={24} className="text-indigo-600"/> Cortes Diarios y Auditoría</h3>
            <p className="text-sm font-medium text-gray-500 mt-1">Resumen de operaciones y movimientos anulados</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <CalendarIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="date" 
                className="bg-gray-50 border border-gray-200 rounded-xl py-3 pl-12 pr-4 font-bold text-gray-700 outline-none focus:border-indigo-500 transition-all"
                value={reportDate}
                onChange={e => setReportDate(e.target.value)}
              />
            </div>
            <button onClick={printDailyReport} className="bg-indigo-600 text-white rounded-xl py-3 px-6 font-bold flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100">
              <Printer size={18} /> Imprimir Corte
            </button>
          </div>
        </div>

        <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 p-8 rounded-[2rem] shadow-xl mb-8 flex flex-col md:flex-row items-center justify-between text-white">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-indigo-200 mb-1">Total Recaudado en el Día</p>
            <h3 className="text-5xl font-black">${(dailyReport.totalSales + dailyReport.totalAbonos).toFixed(2)}</h3>
          </div>
          <div className="mt-4 md:mt-0 text-right">
            <p className="text-sm text-indigo-100 font-medium font-mono">Ventas: ${dailyReport.totalSales.toFixed(2)}</p>
            <p className="text-sm text-indigo-100 font-medium font-mono">Abonos (Pagos): ${dailyReport.totalAbonos.toFixed(2)}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-indigo-50 p-6 rounded-2xl">
            <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-1">Ventas Contado</p>
            <p className="text-2xl font-black text-indigo-700">${dailyReport.totalSales.toFixed(2)}</p>
          </div>
          <div className="bg-green-50 p-6 rounded-2xl">
            <p className="text-[10px] font-black text-green-500 uppercase tracking-widest mb-1">Consignaciones</p>
            <p className="text-2xl font-black text-green-700">${dailyReport.totalConsignments.toFixed(2)}</p>
          </div>
          <div className="bg-red-50 p-6 rounded-2xl">
            <p className="text-[10px] font-black text-red-500 uppercase tracking-widest mb-1">Total Anulado</p>
            <p className="text-2xl font-black text-red-700">${dailyReport.totalVoids.toFixed(2)}</p>
          </div>
          <div className="bg-orange-50 p-6 rounded-2xl">
            <p className="text-[10px] font-black text-orange-500 uppercase tracking-widest mb-1">Prod. Salidos (und)</p>
            <p className="text-2xl font-black text-orange-700">{dailyReport.productsSold || 0}</p>
          </div>
        </div>

        {dailyReport.dayAbonos.length > 0 && (
          <div className="mb-8">
            <h4 className="text-lg font-black text-gray-800 mb-4 flex items-center gap-2"><Wallet size={20} className="text-green-500"/> Ingresos por Abonos de Clientes ({reportDate})</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="bg-gray-50 border-y border-gray-100 uppercase text-[10px] font-black tracking-widest">
                  <tr>
                    <th className="py-4 px-6 text-gray-500">ID Ref</th>
                    <th className="py-4 px-6 text-gray-500">Cliente</th>
                    <th className="py-4 px-6 text-gray-500">Monto</th>
                    <th className="py-4 px-6 text-gray-500">Nota</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium">
                  {dailyReport.dayAbonos.map(a => (
                    <tr key={a.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-4 px-6 font-mono text-xs">{a.id.substring(0,8)}</td>
                      <td className="py-4 px-6">{a.clientName}</td>
                      <td className="py-4 px-6 text-green-600 font-bold">+${a.amount.toFixed(2)}</td>
                      <td className="py-4 px-6 text-gray-500 italic">{a.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(dailyReport.dayVoids.length > 0 || voidRecords.length > 0) && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h4 className="text-lg font-black text-gray-800 flex items-center gap-2"><Trash2 size={20} className="text-red-500"/> Historial de Anulaciones ({reportDate})</h4>
              {voidRecords.length > 0 && (
                <button 
                  onClick={() => {
                    if (confirm('¿Estás seguro de eliminar todo el historial de anulaciones permanentemente? Esta acción no se puede deshacer.')) {
                      setVoidRecords([]);
                    }
                  }} 
                  className="bg-red-50 text-red-600 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-red-100 transition-all flex items-center gap-2"
                >
                  <Trash2 size={14} /> Vaciar Historial Global
                </button>
              )}
            </div>
            {dailyReport.dayVoids.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-600">
                  <thead className="bg-gray-50 border-y border-gray-100 uppercase text-[10px] font-black tracking-widest">
                    <tr>
                      <th className="py-4 px-6 text-gray-500">Tipo</th>
                      <th className="py-4 px-6 text-gray-500">ID Ref</th>
                      <th className="py-4 px-6 text-gray-500">Cliente</th>
                      <th className="py-4 px-6 text-gray-500">Productos Devueltos</th>
                      <th className="py-4 px-6 text-gray-500">Monto</th>
                      <th className="py-4 px-6 text-gray-500">Motivo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-medium">
                    {dailyReport.dayVoids.map(v => (
                      <tr key={v.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="py-4 px-6"><span className={`px-2 py-1 rounded-md text-[10px] font-bold ${v.type === 'Venta' ? 'bg-indigo-100 text-indigo-700' : 'bg-green-100 text-green-700'}`}>{v.type}</span></td>
                        <td className="py-4 px-6 font-mono text-xs">{v.originalId.substring(0,8)}</td>
                        <td className="py-4 px-6">{v.clientName}</td>
                        <td className="py-4 px-6">
                           {v.items && v.items.length > 0 ? (
                             <ul className="list-disc pl-4 text-[11px] text-gray-500">
                               {v.items.map((item, i) => (
                                 <li key={i}>{item.quantity}x {item.productName}</li>
                               ))}
                             </ul>
                           ) : (
                             <span className="text-[11px] text-gray-400 italic">No disponible</span>
                           )}
                        </td>
                        <td className="py-4 px-6 text-red-600 font-bold">${v.total.toFixed(2)}</td>
                        <td className="py-4 px-6 text-gray-500 italic">{v.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6 bg-gray-50 rounded-2xl text-center">
                <p className="text-gray-400 font-bold text-sm">No hay anulaciones registradas en la fecha seleccionada.</p>
              </div>
            )}
          </div>
        )}
      </div>
      </div>

      {/* PRINT TICKET */}
      <div className="hidden print:block font-mono text-[12px] leading-tight text-black p-4 max-w-sm mx-auto">
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold">CORTE DIARIO</h2>
          <p className="text-sm mt-1">Fecha: {reportDate}</p>
        </div>

        <div className="border-t border-b border-black py-2 mb-4 space-y-1">
          <div className="flex justify-between">
            <span>VENTAS AL CONTADO:</span>
            <span>${dailyReport.totalSales.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>ABONOS DE CLIENTES:</span>
            <span>${dailyReport.totalAbonos.toFixed(2)}</span>
          </div>
          <div className="flex justify-between border-t border-black pt-1 mt-1 font-bold text-[14px]">
            <span>TOTAL RECAUDADO (Caja):</span>
            <span>${(dailyReport.totalSales + dailyReport.totalAbonos).toFixed(2)}</span>
          </div>
        </div>
        
        <div className="border-b border-black py-2 mb-4 space-y-1">
          <div className="flex justify-between">
            <span>CONSIGNACIONES (No cobrado):</span>
            <span>${dailyReport.totalConsignments.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>TOTAL ANULADO:</span>
            <span>${dailyReport.totalVoids.toFixed(2)}</span>
          </div>
        </div>

        {dailyReport.dayAbonos.length > 0 && (
          <div className="mb-4">
            <h3 className="font-bold text-center border-b border-black mb-2">ABONOS RECIBIDOS</h3>
            {dailyReport.dayAbonos.map((a, i) => (
              <div key={i} className="flex justify-between items-start mb-1">
                <span className="flex-1 text-left">{a.clientName}</span>
                <span className="w-16 text-right font-bold">+${a.amount.toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}

        {dailyReport.productsList.length > 0 && (
          <div className="mb-4">
            <h3 className="font-bold text-center border-b border-black mb-2">PRODUCTOS VENDIDOS ({dailyReport.productsSold} unds)</h3>
            {dailyReport.productsList.map((p, i) => (
              <div key={i} className="mb-2 border-b border-dashed border-gray-300 pb-1">
                <div className="flex justify-between items-start mb-0.5">
                  <span className="w-8 font-bold">{p.quantity} x</span>
                  <span className="flex-1 px-1 text-left font-bold">{p.name}</span>
                  <span className="w-16 text-right font-bold">${p.total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-start text-[10px] pl-9">
                  <span>{p.type === 'Venta' ? 'Venta Directa' : `Consignación (${p.clientName})`}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {dailyReport.dayVoids.length > 0 && (
          <div className="mb-4">
            <h3 className="font-bold text-center border-b border-black mb-2">ANULACIONES DETALLE</h3>
            {dailyReport.dayVoids.map(v => (
              <div key={v.id} className="mb-2 border-b border-gray-300 pb-1">
                <div className="flex justify-between">
                  <span className="font-bold">{v.type} ({v.originalId.substring(0,6)})</span>
                  <span className="font-bold">${v.total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[10px]">
                  <span>{v.clientName}</span>
                  <span>M: {v.reason}</span>
                </div>
                {v.items && v.items.length > 0 && (
                  <div className="text-[9px] mt-1">
                    <span className="font-bold">Devuelto:</span> {v.items.map(i => `${i.quantity}x ${i.productName}`).join(', ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        
        <div className="text-center mt-8 text-[10px]">
          <p>--------------------------------</p>
          <p>Fin del Reporte</p>
          <p>--------------------------------</p>
        </div>
      </div>
    </div>
  );
};

interface StatWidgetProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  subtext: string;
  color: string;
  trend?: string;
  negative?: boolean;
}

const StatWidget: React.FC<StatWidgetProps> = ({ label, value, icon, subtext, color, trend, negative }) => (
  <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 hover:shadow-xl hover:translate-y-[-4px] transition-all cursor-default">
    <div className="flex justify-between items-start mb-4">
      <div className={`p-3 rounded-2xl ${color} text-white shadow-lg`}>
        {icon}
      </div>
      {trend && (
        <span className={`text-[10px] font-black px-2 py-1 rounded-full flex items-center gap-0.5 ${negative ? 'bg-red-50 text-red-500' : 'bg-green-50 text-green-500'}`}>
          {!negative && <ChevronUp size={10} />} {trend}
        </span>
      )}
    </div>
    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{label}</p>
    <h4 className="text-2xl font-black text-gray-800 tracking-tight mb-2">{value}</h4>
    <p className="text-[10px] text-gray-400 font-medium">{subtext}</p>
  </div>
);

export default Statistics;
