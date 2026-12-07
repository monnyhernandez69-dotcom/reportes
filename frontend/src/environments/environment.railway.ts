/**
 * Railway (y cualquier servidor que publique Angular en la raíz del dominio):
 * la API está en el mismo dominio bajo /api, y el servidor devuelve index.html
 * para rutas como /login, por lo que se usan rutas sin # (rutasHash: false).
 * Se activa con: npx ng build --configuration railway
 */
export const environment = {
  production: true,
  apiUrl: '/api',
  rutasHash: false,
};
