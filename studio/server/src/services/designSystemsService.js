/**
 * Curated Brand-Grade Design Systems extracted from nexu-io/open-design tokens.
 * Each preset provides verified 5-color palettes [bg, surface, fg, accent, accent2],
 * typography pairings, motion physics preset, and material posture for Remotion scenes.
 */
export const CURATED_DESIGN_SYSTEMS = [
  {
    id: 'warm-editorial',
    name: 'Warm Editorial (Bienestar & Cuidado)',
    category: 'Editorial & Salud',
    palette: ['#FBF6EE', '#FFFDF8', '#201914', '#9B5B32', '#7A6D63'],
    typography: 'Georgia, "Instrument Serif", serif + Inter sans',
    fontFamily: 'Georgia, "Times New Roman", serif',
    motionPreset: 'editorial-smooth',
    materialPosture: 'Papel cálido editorial con tinta profunda y acentos terracota sin brillos neón.',
    recommendedFor: ['Salud y bienestar', 'Suplementos', 'Skincare', 'Educación cercana']
  },
  {
    id: 'apple',
    name: 'Apple Keynote Minimal',
    category: 'Producto & Tecnología',
    palette: ['#FFFFFF', '#F5F5F7', '#1D1D1F', '#0071E3', '#6E6E73'],
    typography: '"SF Pro Display", "Helvetica Neue", Inter, sans-serif',
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", Inter, sans-serif',
    motionPreset: 'precision-curves',
    materialPosture: 'Lienzo blanco limpio, tarjetas gris plata #F5F5F7, tipografía tight y curvas suaves.',
    recommendedFor: ['Demostración de producto', 'Tutoriales limpios', 'Comparativas']
  },
  {
    id: 'luxury',
    name: 'Luxury Gold & Obsidian',
    category: 'Lujo & Alta Gama',
    palette: ['#080706', '#151310', '#FFF8EA', '#C6A15B', '#9F927C'],
    typography: '"Didot", "Bodoni 72", Georgia, serif',
    fontFamily: '"Didot", "Bodoni 72", Georgia, serif',
    motionPreset: 'editorial-smooth',
    materialPosture: 'Oscuro cálido obsidiana, marfil y oro cepillado con ritmo pausado y elegante.',
    recommendedFor: ['Cosmética premium', 'Moda', 'Servicios high-ticket']
  },
  {
    id: 'linear-app',
    name: 'Linear Precision Dark',
    category: 'SaaS & Sistemas',
    palette: ['#08090A', '#191A1B', '#F7F8F8', '#5E6AD2', '#8A8F98'],
    typography: '"Inter Variable", "Inter", system-ui, sans-serif',
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
    motionPreset: 'precision-curves',
    materialPosture: 'Instrumento oscuro de ingeniería con bordes finos 1px y micro-interacciones sin rebote.',
    recommendedFor: ['Datos científicos', 'Mecanismo técnico', 'Apps e IA']
  },
  {
    id: 'stripe',
    name: 'Stripe Executive Clarity',
    category: 'Negocios & Finanzas',
    palette: ['#FFFFFF', '#F6F9FC', '#061B31', '#533AFD', '#64748D'],
    typography: '"Söhne", "SF Pro Display", Inter, sans-serif',
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
    motionPreset: 'snappy-contrast',
    materialPosture: 'Contraste marino nítido sobre blanco y azul hielo con gráficas autoritarias.',
    recommendedFor: ['Autoridad', 'Resultados medibles', 'B2B y Finanzas']
  },
  {
    id: 'editorial',
    name: 'Editorial Clásico (Pergamino)',
    category: 'Autoridad & Storytelling',
    palette: ['#FBF7F0', '#FFFDF8', '#1F1A16', '#9A5A2F', '#7D7168'],
    typography: 'Georgia, "Times New Roman", serif',
    fontFamily: 'Georgia, "Times New Roman", serif',
    motionPreset: 'editorial-smooth',
    materialPosture: 'Revista impresa con jerarquía tipográfica marcada y reading holds cómodos.',
    recommendedFor: ['Storytelling', 'Mitos vs Realidad', 'Ensayos cortos']
  },
  {
    id: 'atelier-zero',
    name: 'Atelier Zero (Monocromo Galería)',
    category: 'Minimalismo Puro',
    palette: ['#FFFFFF', '#F7F7F7', '#111111', '#111111', '#707070'],
    typography: '"Helvetica Neue", Arial, sans-serif',
    fontFamily: '"Helvetica Neue", Arial, sans-serif',
    motionPreset: 'precision-curves',
    materialPosture: 'Contraste puro tinta negra sobre blanco galería, foco total en forma y copy.',
    recommendedFor: ['Arquitectura', 'Estudio creativo', 'Manifiestos']
  },
  {
    id: 'bold',
    name: 'Bold Display (Alto Impacto)',
    category: 'Hooks & Ads',
    palette: ['#FFFFFF', '#F7F7F7', '#111111', '#FF3B30', '#707070'],
    typography: '"Arial Black", Impact, Inter, sans-serif',
    fontFamily: 'Inter, "Arial Black", sans-serif',
    motionPreset: 'kinetic-beat',
    materialPosture: 'Titulares masivos de lectura instantánea con golpes rítmicos cortos.',
    recommendedFor: ['Hooks virales', 'Anuncios Meta Ads', 'Retención < 3s']
  },
  {
    id: 'glassmorphism',
    name: 'Luminous Glass (Sky UI)',
    category: 'UI Moderna',
    palette: ['#EEF6FF', '#FFFFFF', '#102033', '#4F8CFF', '#60708A'],
    typography: 'Inter, system-ui, sans-serif',
    fontFamily: 'Inter, system-ui, sans-serif',
    motionPreset: 'spring-liquid',
    materialPosture: 'Capas luminosas azul cielo con transparencias limpias y resortes fluidos.',
    recommendedFor: ['Salud digital', 'Producto limpio', 'Explainers ligeros']
  },
  {
    id: 'duolingo',
    name: 'Playful Kinetic (Energía)',
    category: 'Entretenimiento & Hábitos',
    palette: ['#FFFFFF', '#F7F7F7', '#3C3C3C', '#58CC02', '#FF9600'],
    typography: '"Nunito", "Feather Bold", Inter, sans-serif',
    fontFamily: 'Inter, system-ui, sans-serif',
    motionPreset: 'spring-liquid',
    materialPosture: 'Colores vibrantes amigables con overshoot juguetón en insignias y checklists.',
    recommendedFor: ['Rutinas diarias', 'Retos', 'Gamificación']
  },
  {
    id: 'nike',
    name: 'Athletic Contrast (Acción)',
    category: 'Fitness & Rendimiento',
    palette: ['#FFFFFF', '#F5F5F5', '#111111', '#111111', '#707072'],
    typography: '"Helvetica Now Display", "Helvetica Neue", Arial, sans-serif',
    fontFamily: '"Helvetica Neue", Arial, sans-serif',
    motionPreset: 'kinetic-beat',
    materialPosture: 'Ritmo agresivo y directo con blanco/negro nítido y cortes secos.',
    recommendedFor: ['Deporte', 'Energía', 'Transformación física']
  },
  {
    id: 'notion',
    name: 'Notion Living Document',
    category: 'Educación & Guías',
    palette: ['#FFFFFF', '#F6F5F4', '#191919', '#0075DE', '#615D59'],
    typography: 'Inter, -apple-system, sans-serif',
    fontFamily: 'Inter, -apple-system, sans-serif',
    motionPreset: 'snappy-contrast',
    materialPosture: 'Estilo documento anotado y checklist clara ideal para tutoriales paso a paso.',
    recommendedFor: ['Conferencia breve', 'Paso a paso', 'Educativo']
  }
];

export function getDesignSystems() {
  return CURATED_DESIGN_SYSTEMS;
}

export function getDesignSystemById(id) {
  return CURATED_DESIGN_SYSTEMS.find((ds) => ds.id === id) || null;
}
