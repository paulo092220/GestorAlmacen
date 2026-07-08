
import { GoogleGenAI, Type } from "@google/genai";
import { Product, Consignment, Client, Sale } from "../types";

export interface AIInsight {
  title: string;
  description: string;
  priority: 'Alta' | 'Media' | 'Baja';
  source: 'IA' | 'Local';
}

/**
 * Motor de análisis local para cuando no hay conexión.
 * Realiza cálculos basados en los datos actuales para dar consejos de negocio.
 */
function getOfflineInsights(products: Product[], consignments: Consignment[], clients: Client[]): AIInsight[] {
  const insights: AIInsight[] = [];

  // 1. Análisis de Stock Crítico
  const criticalItems = products.filter(p => p.quantity < 10);
  if (criticalItems.length > 0) {
    insights.push({
      title: "Riesgo de Desabastecimiento",
      description: `Tienes ${criticalItems.length} productos con stock crítico (${criticalItems.slice(0, 2).map(p => p.name).join(', ')}...). Considera reponer pronto.`,
      priority: "Alta",
      source: "Local"
    });
  }

  // 2. Análisis Financiero (Deuda vs Inventario)
  const totalDebt = clients.reduce((acc, c) => acc + c.balance, 0);
  const totalInventoryValue = products.reduce((acc, p) => acc + (p.price * p.quantity), 0);
  
  if (totalDebt > totalInventoryValue * 0.5) {
    insights.push({
      title: "Alerta de Liquidez",
      description: "La deuda de tus clientes supera el 50% de tu valor de inventario. Prioriza las cobranzas antes de realizar nuevas compras grandes.",
      priority: "Alta",
      source: "Local"
    });
  }

  // 3. Análisis de Rotación por Categoría
  const categoryCounts = products.reduce((acc: any, p) => {
    acc[p.category] = (acc[p.category] || 0) + 1;
    return acc;
  }, {});
  
  const dominantCategory = Object.entries(categoryCounts).sort((a: any, b: any) => b[1] - a[1])[0];
  if (dominantCategory) {
    insights.push({
      title: "Diversificación de Stock",
      description: `Tu inventario está muy concentrado en "${dominantCategory[0]}". Evalúa si necesitas diversificar para atraer a más clientes.`,
      priority: "Baja",
      source: "Local"
    });
  }

  // Si no hay insights específicos, dar uno genérico
  if (insights.length === 0) {
    insights.push({
      title: "Negocio Equilibrado",
      description: "Tus niveles de stock y finanzas se ven estables según el análisis local actual.",
      priority: "Baja",
      source: "Local"
    });
  }

  return insights.slice(0, 3);
}

export async function getInventoryInsights(
  products: Product[], 
  consignments: Consignment[], 
  clients: Client[]
): Promise<AIInsight[]> {
  
  if (products.length === 0) return [];

  // Si el navegador está offline o no hay clave configurada (según el contexto de la app), usar motor local directamente
  // Nota: En este entorno process.env.API_KEY se inyecta automáticamente tras la selección.
  if (!navigator.onLine || !process.env.API_KEY) {
    return getOfflineInsights(products, consignments, clients);
  }

  // Instanciar justo antes del uso para capturar la clave más reciente
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = 'gemini-3-flash-preview';
  
  const prompt = `
    Analiza el siguiente inventario de alimentos y consignaciones. 
    Proporciona 3 consejos estratégicos para el negocio:
    
    Productos: ${JSON.stringify(products.map(p => ({ name: p.name, stock: p.quantity, category: p.category })))}
    Consignaciones: ${JSON.stringify(consignments)}
    Clientes (Saldos): ${JSON.stringify(clients.map(c => ({ name: c.name, balance: c.balance })))}
    
    Enfócate en:
    1. Optimización de stock (rotación).
    2. Identificación de categorías con mayor/menor presencia.
    3. Recomendaciones para clientes en consignación según el volumen actual.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            insights: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  priority: { type: Type.STRING, enum: ['Alta', 'Media', 'Baja'] }
                },
                required: ['title', 'description', 'priority']
              }
            }
          },
          required: ['insights']
        }
      }
    });

    const parsed = JSON.parse(response.text);
    return parsed.insights.map((insight: any) => ({
      ...insight,
      source: 'IA'
    }));

  } catch (error: any) {
    console.warn("Falla en Gemini API, activando análisis local:", error);
    
    // Si la entidad no se encuentra, probablemente es un problema de clave expirada/inválida
    if (error?.message?.includes("Requested entity was not found")) {
      // Opcional: Podríamos emitir un evento aquí para resetear UI
    }
    
    return getOfflineInsights(products, consignments, clients);
  }
}
