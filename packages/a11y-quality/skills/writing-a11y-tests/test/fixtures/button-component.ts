import { Component } from '@angular/core';

@Component({
  selector: 'app-button',
  template: `
    <button 
      type="button" 
      [disabled]="disabled"
      (click)="onClick()"
      aria-label="Close dialog"
    >
      {{ label }}
    </button>
  `
})
export class ButtonComponent {
  label = 'Close';
  disabled = false;

  onClick(): void {
    console.log('Button clicked');
  }
}