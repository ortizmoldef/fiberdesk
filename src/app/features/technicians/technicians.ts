import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Technician } from '../../shared/models/technician.model';
import {
  TechnicianApiService,
  TechnicianResource,
  CreateTechnicianRequest,
  UpdateTechnicianRequest,
} from '../../core/services/technician-api.service';
import { AuthService } from '../../core/services/auth.service';
import { Permission } from '../../shared/models/permission.model';

@Component({
  selector: 'app-technicians',
  standalone: true,
  imports: [FormsModule, DatePipe],
  templateUrl: './technicians.html',
})
export class Technicians implements OnInit {
  technicians: Technician[] = [];
  inactiveTechnicians: Technician[] = [];

  showForm = false;
  editing = false;
  loading = false;
  saving = false;

  validationErrors: Record<string, string> = {};

  formData = this.createEmptyTechnician();

  constructor(
    private technicianApiService: TechnicianApiService,
    private authService: AuthService,
  ) {}

  ngOnInit(): void {
    this.loadTechnicians();
  }

  can(permission: Permission): boolean {
    return this.authService.hasPermission(permission);
  }

  loadTechnicians(): void {
    this.loading = true;

    forkJoin({
      active: this.technicianApiService.getActiveTechnicians(),
      inactive: this.technicianApiService.getInactiveTechnicians(),
    }).subscribe({
      next: ({ active, inactive }) => {
        this.technicians = active.map(technician =>
          this.mapTechnician(technician)
        );

        this.inactiveTechnicians = inactive.map(technician =>
          this.mapTechnician(technician)
        );

        this.loading = false;
      },
      error: error => {
        console.error('Error al cargar los técnicos:', error);
        this.loading = false;
        alert(error.error?.message ?? 'No se pudieron cargar los técnicos.');
      },
    });
  }

  private mapTechnician(resource: TechnicianResource): Technician {
    return {
      id: resource.id,
      name: resource.name,
      email: resource.email,
      createdAt: resource.createdAt,
    };
  }

  private createEmptyTechnician(): {
    id: number;
    name: string;
    email: string;
    password: string;
    createdAt: string;
  } {
    return {
      id: 0,
      name: '',
      email: '',
      password: '',
      createdAt: '',
    };
  }

  openCreateForm(): void {
    if (!this.can('technicians.create')) return;

    this.editing = false;
    this.formData = this.createEmptyTechnician();
    this.validationErrors = {};
    this.showForm = true;
  }

  editTechnician(technician: Technician): void {
    if (!this.can('technicians.update')) return;

    this.formData = {
      id: technician.id,
      name: technician.name,
      email: technician.email,
      password: '',
      createdAt: technician.createdAt,
    };

    this.editing = true;
    this.validationErrors = {};
    this.showForm = true;
  }

  clearValidationError(field: string): void {
    delete this.validationErrors[field];
  }

  private validateTechnician(): boolean {
    const errors: Record<string, string> = {};

    const name = this.formData.name.trim();
    const email = this.formData.email.trim();
    const password = this.formData.password;

    if (!name) {
      errors['name'] = 'El nombre es obligatorio.';
    } else if (name.length < 3 || name.length > 255) {
      errors['name'] = 'El nombre debe tener entre 3 y 255 caracteres.';
    }

    if (!email) {
      errors['email'] = 'El correo electrónico es obligatorio.';
    } else if (
      email.length > 255 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      errors['email'] = 'Introduce un correo electrónico válido.';
    }

    if (!this.editing) {
      if (!password) {
        errors['password'] = 'La contraseña es obligatoria.';
      } else if (password.length < 8 || password.length > 255) {
        errors['password'] =
          'La contraseña debe tener entre 8 y 255 caracteres.';
      }
    }

    this.validationErrors = errors;
    return Object.keys(errors).length === 0;
  }

  saveTechnician(): void {
    if (this.saving || !this.validateTechnician()) return;

    if (this.editing) {
      if (!this.can('technicians.update')) return;

      const request: UpdateTechnicianRequest = {
        name: this.formData.name.trim(),
        email: this.formData.email.trim(),
      };

      this.saving = true;

      this.technicianApiService
        .updateTechnician(this.formData.id, request)
        .subscribe({
          next: () => {
            this.saving = false;
            this.closeForm();
            this.loadTechnicians();
          },
          error: error => {
            this.saving = false;
            console.error('Error al actualizar el técnico:', error);
            this.validationErrors['general'] =
              error.error?.message ?? 'No se pudo actualizar el técnico.';
          },
        });

      return;
    }

    if (!this.can('technicians.create')) return;

    const request: CreateTechnicianRequest = {
      name: this.formData.name.trim(),
      email: this.formData.email.trim(),
      password: this.formData.password,
    };

    this.saving = true;

    this.technicianApiService.createTechnician(request).subscribe({
      next: () => {
        this.saving = false;
        this.closeForm();
        this.loadTechnicians();
      },
      error: error => {
        this.saving = false;
        console.error('Error al crear el técnico:', error);
        this.validationErrors['general'] =
          error.error?.message ?? 'No se pudo crear el técnico.';
      },
    });
  }

  deactivateTechnician(technician: Technician): void {
    if (!this.can('technicians.delete')) return;

    const confirmed = confirm(
      `¿Seguro que quieres desactivar a ${technician.name}?`
    );

    if (!confirmed) return;

    this.technicianApiService
      .deactivateTechnician(technician.id)
      .subscribe({
        next: () => this.loadTechnicians(),
        error: error => {
          console.error('Error al desactivar el técnico:', error);
          alert(error.error?.message ?? 'No se pudo desactivar el técnico.');
        },
      });
  }

  reactivateTechnician(technician: Technician): void {
    if (!this.can('technicians.update')) return;

    const confirmed = confirm(
      `¿Quieres reactivar a ${technician.name}?`
    );

    if (!confirmed) return;

    this.technicianApiService
      .reactivateTechnician(technician.id)
      .subscribe({
        next: () => this.loadTechnicians(),
        error: error => {
          console.error('Error al reactivar el técnico:', error);
          alert(error.error?.message ?? 'No se pudo reactivar el técnico.');
        },
      });
  }

  closeForm(): void {
    this.showForm = false;
    this.editing = false;
    this.saving = false;
    this.validationErrors = {};
    this.formData = this.createEmptyTechnician();
  }
}
