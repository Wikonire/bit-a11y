import { Component } from '@angular/core';
import { ObliqueTestingModule } from '@oblique/oblique';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-a11y-test',
  standalone: true,
  imports: [
    ObliqueTestingModule,
    MatButtonModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatCardModule,
    MatTableModule,
    MatIconModule,
    FormsModule
  ],
  template: `
    <a href="#main-content" class="skip-link">Skip to main content</a>

    <header class="oblique-header" role="banner">
      <nav class="oblique-nav" aria-label="Main navigation">
        <ul class="oblique-nav__list">
          <li><a routerLink="/">Home</a></li>
          <li><a routerLink="/contact">Contact</a></li>
          <li><a routerLink="/services">Services</a></li>
        </ul>
      </nav>
    </header>

    <main id="main-content" role="main">
      <section class="oblique-container" aria-labelledby="page-title">
        <h1 id="page-title">Accessibility Test Page</h1>

        <!-- Test 1: Missing alt on informative image -->
        <figure>
          <img src="assets/logo.svg" width="120" height="40">
          <figcaption>BIT/FOITT Logo</figcaption>
        </figure>

        <!-- Test 2: Form with missing label -->
        <section aria-labelledby="form-heading">
          <h2 id="form-heading">Contact Form</h2>
          <form (ngSubmit)="onSubmit()" #contactForm="ngForm">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Full Name</mat-label>
              <input matInput [(ngModel)]="formData.name" name="name" required>
            </mat-form-field>

            <!-- Missing label - only placeholder -->
            <mat-form-field appearance="outline" class="full-width">
              <input matInput [(ngModel)]="formData.email" name="email" placeholder="Email address" type="email">
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Subject</mat-label>
              <mat-select [(ngModel)]="formData.subject" name="subject">
                <mat-option value="general">General enquiry</mat-option>
                <mat-option value="accessibility">Accessibility issue</mat-option>
                <mat-option value="technical">Technical support</mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Message</mat-label>
              <textarea matInput [(ngModel)]="formData.message" name="message" rows="5"></textarea>
            </mat-form-field>

            <!-- Low contrast button -->
            <button mat-raised-button color="primary" type="submit" style="color: #666;">
              Send message
            </button>
          </form>
        </section>

        <!-- Test 3: Table without proper headers/caption -->
        <section aria-labelledby="table-heading">
          <h2 id="table-heading">Tax Rates 2024-2025</h2>
          <table mat-table [dataSource]="taxData" class="full-width">
            <ng-container matColumnDef="band">
              <th mat-header-cell *matHeaderCellDef>Band</th>
              <td mat-cell *matCellDef="let row">{{ row.band }}</td>
            </ng-container>

            <ng-container matColumnDef="income">
              <th mat-header-cell *matHeaderCellDef>Taxable Income</th>
              <td mat-cell *matCellDef="let row">{{ row.income }}</td>
            </ng-container>

            <ng-container matColumnDef="rate">
              <th mat-header-cell *matHeaderCellDef>Tax Rate</th>
              <td mat-cell *matCellDef="let row">{{ row.rate }}</td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
          </table>
        </section>

        <!-- Test 4: Radio group without fieldset/legend -->
        <section aria-labelledby="radio-heading">
          <h2 id="radio-heading">Tax Year Selection</h2>
          <div class="radio-group">
            <label><input type="radio" name="taxYear" [(ngModel)]="formData.taxYear" value="2024-25"> 2024 to 2025</label>
            <label><input type="radio" name="taxYear" [(ngModel)]="formData.taxYear" value="2023-24"> 2023 to 2024</label>
          </div>
        </section>

        <!-- Test 5: Button with only icon, no accessible name -->
        <section aria-labelledby="icon-btn-heading">
          <h2 id="icon-btn-heading">Icon Button Test</h2>
          <button mat-icon-button aria-label="Download tax guide">
            <mat-icon>download</mat-icon>
          </button>

          <!-- Missing accessible name -->
          <button mat-icon-button (click)="print()">
            <mat-icon>print</mat-icon>
          </button>
        </section>

        <!-- Test 6: Video without captions -->
        <section aria-labelledby="video-heading">
          <h2 id="video-heading">Tax Explainer Video</h2>
          <video controls width="640" height="360" style="max-width: 100%;">
            <source src="assets/tax-explainer.mp4" type="video/mp4">
            Your browser does not support the video tag.
          </video>
        </section>

        <!-- Test 7: Non-descriptive heading -->
        <section aria-labelledby="cards-heading">
          <h2 id="cards-heading">Services</h2>
          <div class="cards-grid">
            <mat-card>
              <mat-card-header>
                <mat-card-title>Section</mat-card-title>
              </mat-card-header>
              <mat-card-content>
                <p>Information about benefits and entitlements.</p>
              </mat-card-content>
              <mat-card-actions>
                <a mat-button routerLink="/benefits">Read more</a>
              </mat-card-actions>
            </mat-card>

            <mat-card>
              <mat-card-header>
                <mat-card-title>Births, deaths and marriages</mat-card-title>
              </mat-card-header>
              <mat-card-content>
                <p>Register a birth, death, marriage or civil partnership.</p>
              </mat-card-content>
              <mat-card-actions>
                <a mat-button routerLink="/births-deaths-marriages">Read more</a>
              </mat-card-actions>
            </mat-card>

            <mat-card>
              <mat-card-header>
                <mat-card-title>Business and self-employed</mat-card-title>
              </mat-card-header>
              <mat-card-content>
                <p>Tools and guidance for businesses.</p>
              </mat-card-content>
              <mat-card-actions>
                <a mat-button routerLink="/business">Read more</a>
              </mat-card-actions>
            </mat-card>
          </div>
        </section>
      </section>
    </main>

    <footer class="oblique-footer" role="contentinfo">
      <p><a routerLink="/accessibility">Accessibility statement</a></p>
    </footer>
  `,
  styles: [`
    .full-width { width: 100%; margin-bottom: 16px; }
    .oblique-container { max-width: 1020px; margin: 0 auto; padding: 24px; }
    .cards-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 24px; }
    .radio-group { display: flex; gap: 24px; flex-wrap: wrap; }
    .radio-group label { display: flex; align-items: center; gap: 8px; }
    mat-icon-button { margin-right: 8px; }
  `]
})
export class A11yTestComponent {
  displayedColumns = ['band', 'income', 'rate'];
  taxData = [
    { band: 'Personal Allowance', income: 'Up to £12,570', rate: '0%' },
    { band: 'Basic rate', income: '£12,571 to £50,270', rate: '20%' },
    { band: 'Higher rate', income: '£50,271 to £125,140', rate: '40%' },
    { band: 'Additional rate', income: 'Over £125,140', rate: '45%' }
  ];

  formData = {
    name: '',
    email: '',
    subject: '',
    message: '',
    taxYear: '2024-25'
  };

  onSubmit() {
    console.log('Form submitted:', this.formData);
  }

  print() {
    console.log('Print clicked');
  }
}