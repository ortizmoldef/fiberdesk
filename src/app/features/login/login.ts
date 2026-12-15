import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.html',
})
export class Login {
  email = '';
  password = '';
  errorMessage = '';
  loading = false;

  constructor(
    private authService: AuthService,
    private router: Router,
  ) {}

  login(): void {
    this.errorMessage = '';

    if (!this.email.trim() || !this.password) {
      this.errorMessage = 'Introduce tu correo y contraseña.';
      return;
    }

    if (this.loading) {
      return;
    }

    this.loading = true;

    this.authService.login(this.email, this.password).subscribe({
      next: () => {
        this.loading = false;
        void this.router.navigate(['/dashboard']);
      },
      error: (error: HttpErrorResponse) => {
        this.loading = false;

        if (error.status === 401) {
          this.errorMessage = 'Correo o contraseña incorrectos.';
        } else if (error.status === 400) {
          this.errorMessage =
            error.error?.message ??
            'No se ha podido iniciar sesión. Comprueba los datos.';
        } else if (error.status === 0) {
          this.errorMessage =
            'No se ha podido conectar con el servidor.';
        } else {
          this.errorMessage =
            error.error?.message ??
            'Ha ocurrido un error al iniciar sesión.';
        }
      },
    });
  }
}
