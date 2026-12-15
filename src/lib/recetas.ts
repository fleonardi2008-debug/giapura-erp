/**
 * Videos de la sección "Recetas para las fiestas". La sección aparece sola cuando hay al menos una receta acá.
 * Cada video va en public/recetas/ (vertical, MP4, liviano) con su imagen de portada.
 */
export type Receta = {
  titulo: string;
  /** Una línea con qué lleva o para qué sirve. Opcional. */
  detalle?: string;
  /** Ej: "/recetas/budin.mp4" */
  video: string;
  /** Ej: "/recetas/budin.jpg" */
  portada: string;
};

export const RECETAS: Receta[] = [];
