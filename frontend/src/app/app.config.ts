import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';
import { routes } from './app.routes';
import { environment } from '../environments/environment';

registerLocaleData(localeEsMx);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // XAMPP: rutas con hash (#/...), funcionan en cualquier subcarpeta sin reescritura.
    // Railway: rutas normales (/login); el servidor devuelve index.html al recargar.
    // withComponentInputBinding pasa :id como input.
    provideRouter(
      routes,
      ...(environment.rutasHash ? [withHashLocation()] : []),
      withComponentInputBinding(),
    ),
    { provide: LOCALE_ID, useValue: 'es-MX' },
  ],
};
