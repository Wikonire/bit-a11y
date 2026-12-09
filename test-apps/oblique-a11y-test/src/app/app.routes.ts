import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./a11y-test/a11y-test').then(m => m.A11yTestComponent)
  },
  {
    path: 'a11y-test',
    loadComponent: () => import('./a11y-test/a11y-test').then(m => m.A11yTestComponent)
  }
];