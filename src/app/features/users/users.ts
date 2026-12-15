
import {
  ChangeDetectorRef,
  Component,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import { User, UserRole } from '../../shared/models/user.model';
import { UserApiService } from '../../core/services/user-api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './users.html',
})
export class Users implements OnInit {
  users: User[] = [];
  isLoading = false;

  editingUserId: number | null = null;
  changingPasswordUserId: number | null = null;

  showForm = false;

  errorMessage = '';
  successMessage = '';

  passwordForm = {
    newPassword: '',
    confirmPassword: '',
  };

  form = {
    name: '',
    email: '',
    role: 'technician' as UserRole,
    active: true,
    password: '',
  };

  constructor(
    private userApiService: UserApiService,
    private cdr: ChangeDetectorRef,
    public authService: AuthService,
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  get activeUsersCount(): number {
    return this.users.filter(user => user.active).length;
  }

  get inactiveUsersCount(): number {
    return this.users.filter(user => !user.active).length;
  }

  loadUsers(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.userApiService.getUsers(0, 100).subscribe({
      next: users => {
        this.users = [...users];
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: error => {
        this.errorMessage =
          error?.error?.message ||
          'No se pudieron cargar los usuarios.';

        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  openCreateForm(): void {
    this.closePasswordForm();
    this.resetForm();
    this.editingUserId = null;
    this.showForm = true;
  }

  openEditForm(user: User): void {
    this.closePasswordForm();
    this.resetForm();

    this.editingUserId = user.id;

    this.form = {
      name: user.name,
      email: user.email,
      role: user.role,
      active: user.active,
      password: '',
    };

    this.showForm = true;
  }

  saveUser(): void {
    this.errorMessage = '';
    this.successMessage = '';

    const name = this.form.name.trim();
    const email = this.form.email.trim().toLowerCase();

    if (!name || !email) {
      this.errorMessage =
        'Completa el nombre y el correo electrónico.';
      return;
    }

    if (this.editingUserId === null) {
      this.createUser(name, email);
      return;
    }

    this.updateUser(this.editingUserId, name, email);
  }

  private createUser(name: string, email: string): void {
    if (!this.form.password.trim()) {
      this.errorMessage =
        'Introduce una contraseña para el nuevo usuario.';
      return;
    }

    if (this.form.password.length < 8) {
      this.errorMessage =
        'La contraseña debe tener al menos 8 caracteres.';
      return;
    }

    this.userApiService.createUser({
      name,
      email,
      password: this.form.password,
      role: this.form.role,
    }).subscribe({
      next: response => {
        const createdUserId = response.data.id;

        if (!this.form.active) {
          this.userApiService.deactivateUser(createdUserId).subscribe({
            next: () => {
              this.finishUserSave(
                'Usuario creado correctamente como inactivo.',
              );
            },
            error: error => {
              this.errorMessage =
                error?.error?.message ||
                'El usuario se creó, pero no se pudo desactivar.';
              this.loadUsers();
            },
          });

          return;
        }

        this.finishUserSave('Usuario creado correctamente.');
      },
      error: error => {
        this.errorMessage =
          error?.error?.message ||
          'No se pudo crear el usuario. Comprueba que el correo no esté registrado.';
      },
    });
  }

  private updateUser(id: number, name: string, email: string): void {
    const currentUser = this.users.find(user => user.id === id);

    if (!currentUser) {
      this.errorMessage = 'No se ha encontrado el usuario.';
      return;
    }

    this.userApiService.updateUser(id, {
      name,
      email,
      role: this.form.role,
    }).subscribe({
      next: () => {
        if (currentUser.active !== this.form.active) {
          const statusRequest = this.form.active
            ? this.userApiService.reactivateUser(id)
            : this.userApiService.deactivateUser(id);

          statusRequest.subscribe({
            next: () => {
              this.finishUserSave('Usuario actualizado correctamente.');
            },
            error: error => {
              this.errorMessage =
                error?.error?.message ||
                'Los datos se actualizaron, pero no se pudo cambiar el estado.';
              this.loadUsers();
            },
          });

          return;
        }

        this.finishUserSave('Usuario actualizado correctamente.');
      },
      error: error => {
        this.errorMessage =
          error?.error?.message ||
          'No se pudo actualizar el usuario. Comprueba que el correo no esté duplicado.';
      },
    });
  }

  private finishUserSave(message: string): void {
    this.successMessage = message;
    this.errorMessage = '';
    this.showForm = false;
    this.editingUserId = null;
    this.resetForm();
    this.loadUsers();
  }

  openPasswordForm(user: User): void {
    this.showForm = false;
    this.editingUserId = null;
    this.resetForm();

    this.changingPasswordUserId = user.id;

    this.passwordForm = {
      newPassword: '',
      confirmPassword: '',
    };

    this.errorMessage = '';
    this.successMessage = '';
  }

  savePassword(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.changingPasswordUserId === null) {
      this.errorMessage = 'Selecciona un usuario.';
      return;
    }

    const newPassword = this.passwordForm.newPassword;
    const confirmPassword = this.passwordForm.confirmPassword;

    if (!newPassword.trim() || !confirmPassword.trim()) {
      this.errorMessage = 'Completa los dos campos de contraseña.';
      return;
    }

    if (newPassword.length < 8) {
      this.errorMessage =
        'La contraseña debe tener al menos 8 caracteres.';
      return;
    }

    if (newPassword !== confirmPassword) {
      this.errorMessage = 'Las contraseñas no coinciden.';
      return;
    }

    this.errorMessage =
      'El cambio de contraseña todavía no está disponible en la API.';
  }

  toggleStatus(user: User): void {
    if (
      user.id === this.authService.getCurrentUser()?.id &&
      user.active
    ) {
      this.errorMessage =
        'No puedes desactivar tu propia cuenta.';
      this.successMessage = '';
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    const request = user.active
      ? this.userApiService.deactivateUser(user.id)
      : this.userApiService.reactivateUser(user.id);

    request.subscribe({
      next: () => {
        this.successMessage = user.active
          ? 'Usuario desactivado correctamente.'
          : 'Usuario activado correctamente.';

        this.loadUsers();
      },
      error: error => {
        this.errorMessage =
          error?.error?.message ||
          'No se pudo cambiar el estado del usuario.';
      },
    });
  }

  closeForm(): void {
    this.showForm = false;
    this.editingUserId = null;
    this.resetForm();
  }

  closePasswordForm(): void {
    this.changingPasswordUserId = null;

    this.passwordForm = {
      newPassword: '',
      confirmPassword: '',
    };
  }

  private resetForm(): void {
    this.form = {
      name: '',
      email: '',
      role: 'technician',
      active: true,
      password: '',
    };

    this.errorMessage = '';
  }
}
