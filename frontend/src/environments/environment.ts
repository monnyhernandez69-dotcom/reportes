/**
 * Producción: la aplicación se publica en backend/public/app/ y la API en
 * backend/public/api/, por lo que la ruta relativa funciona en cualquier carpeta
 * o dominio. Si la API se publica en otro dominio, escriba aquí su URL completa
 * (por ejemplo 'https://api.midominio.edu.mx/api') y agregue el origen en CORS_ORIGINS.
 */
export const environment = {
  production: true,
  apiUrl: '../api',
  // Rutas con # para funcionar en cualquier subcarpeta de Apache sin reescritura
  rutasHash: true,
};
