import { bootstrapApplication } from '@angular/platform-browser';
import 'bootstrap'; // Componentes JS de Bootstrap (menú desplegable, offcanvas, ventanas modales)
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
