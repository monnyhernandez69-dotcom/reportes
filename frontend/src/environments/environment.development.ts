/**
 * Desarrollo: ng serve reenvía /api a http://localhost:8080 (proxy.conf.json),
 * así Angular y CodeIgniter comparten origen y la cookie de sesión.
 */
export const environment = {
  production: false,
  apiUrl: '/api',
  rutasHash: true,
};
