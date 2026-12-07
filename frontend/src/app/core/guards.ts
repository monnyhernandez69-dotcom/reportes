import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Exige sesión iniciada. */
export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return (await auth.verificarSesion()) ? true : router.createUrlTree(['/login']);
};

/** Solo para invitados (pantalla de inicio de sesión). */
export const invitadoGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return (await auth.verificarSesion()) ? router.createUrlTree([auth.rutaInicio()]) : true;
};

/**
 * Exige al menos uno de los permisos indicados en data.permisos de la ruta.
 * Es una ayuda de navegación: la API vuelve a comprobarlo en cada solicitud.
 */
export const permisoGuard: CanActivateFn = async (ruta) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.verificarSesion();
  const permisos = (ruta.data['permisos'] as string[] | undefined) ?? [];
  return permisos.length === 0 || auth.puede(...permisos) ? true : router.createUrlTree([auth.rutaInicio()]);
};
