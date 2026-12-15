
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  Client,
  ClientStatus,
  CreateClientRequest,
  UpdateClientRequest,
} from '../../shared/models/client.model';

import { ClientService } from '../../core/services/client.service';
import { AuthService } from '../../core/services/auth.service';
import { Permission } from '../../shared/models/permission.model';

@Component({
  selector: 'app-clients',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './clients.html',
})
export class Clients implements OnInit {
  editingClientId: number | null = null;
  searchTerm = '';
  showForm = false;
  clients: Client[] = [];

  loading = false;
  saving = false;
  errorMessage = '';

  validationErrors: Record<string, string> = {};

  private readonly maxNameLength = 100;
  private readonly maxEmailLength = 254;
  private readonly maxPhoneLength = 20;
  private readonly maxAddressLength = 200;

  newClient: CreateClientRequest = this.createEmptyClient();

  constructor(
    private clientService: ClientService,
    private authService: AuthService,
  ) {}

  ngOnInit(): void {
    this.loadClients();
  }

  can(permission: Permission): boolean {
    return this.authService.hasPermission(permission);
  }

  loadClients(): void {
    this.loading = true;
    this.errorMessage = '';

    this.clientService.getClients().subscribe({
      next: (clients) => {
        this.clients = clients;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error al cargar clientes:', error);
        this.errorMessage =
          error.error?.message || 'No se pudieron cargar los clientes.';
        this.loading = false;
      },
    });
  }

  get filteredClients(): Client[] {
    const term = this.searchTerm.toLowerCase().trim();

    if (!term) {
      return this.clients;
    }

    return this.clients.filter(client =>
      client.name.toLowerCase().includes(term) ||
      (client.email ?? '').toLowerCase().includes(term) ||
      (client.phone ?? '').includes(term)
    );
  }

  getTodayDate(): string {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private isValidDate(date: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return false;
    }

    const [year, month, day] = date.split('-').map(Number);
    const parsedDate = new Date(year, month - 1, day);

    return (
      parsedDate.getFullYear() === year &&
      parsedDate.getMonth() === month - 1 &&
      parsedDate.getDate() === day
    );
  }

  openForm(): void {
    if (!this.can('clients.create')) {
      return;
    }

    this.editingClientId = null;
    this.newClient = this.createEmptyClient();
    this.resetValidation();
    this.errorMessage = '';
    this.showForm = true;
  }

  closeForm(): void {
    if (this.saving) {
      return;
    }

    this.showForm = false;
    this.editingClientId = null;
    this.newClient = this.createEmptyClient();
    this.resetValidation();
    this.errorMessage = '';
  }

  clearValidationError(field: string): void {
    delete this.validationErrors[field];
  }

  private resetValidation(): void {
    this.validationErrors = {};
  }

  private validateClient(): boolean {
    const errors: Record<string, string> = {};

    const name = this.newClient.name.trim();
    const email = (this.newClient.email ?? '').trim();
    const phone = (this.newClient.phone ?? '').trim();
    const address = (this.newClient.address ?? '').trim();
    const plan = this.newClient.plan ?? '';
    const installationDate = this.newClient.installationDate ?? '';

    if (!name) {
      errors['name'] = 'El nombre del cliente es obligatorio.';
    } else if (name.length < 3) {
      errors['name'] = 'El nombre debe tener al menos 3 caracteres.';
    } else if (name.length > this.maxNameLength) {
      errors['name'] =
        `El nombre no puede superar ${this.maxNameLength} caracteres.`;
    } else if (!/^[\p{L}\p{M}\p{N}\s.'’()\-]+$/u.test(name)) {
      errors['name'] =
        'Utiliza letras, espacios y signos de puntuación habituales.';
    }

    if (email && email.length > this.maxEmailLength) {
      errors['email'] = 'El email es demasiado largo.';
    } else if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors['email'] = 'Introduce un email válido.';
    }

    const phoneDigits = phone.replace(/\D/g, '');

    if (phone && (
      phone.length > this.maxPhoneLength ||
      !/^[\d+\s().-]+$/.test(phone) ||
      phoneDigits.length < 9 ||
      phoneDigits.length > 15
    )) {
      errors['phone'] = 'Introduce un teléfono válido.';
    }

    if (address.length > this.maxAddressLength) {
      errors['address'] =
        `La dirección no puede superar ${this.maxAddressLength} caracteres.`;
    }

    const validPlans = [
      'FTTH 300 Mbps',
      'FTTH 600 Mbps',
      'FTTH 1 Gb',
      'FTTH 2 Gb',
    ];

    if (!validPlans.includes(plan)) {
      errors['plan'] = 'Selecciona un plan válido.';
    }

    if (installationDate) {
      if (!this.isValidDate(installationDate)) {
        errors['installationDate'] = 'Introduce una fecha válida.';
      } else if (installationDate > this.getTodayDate()) {
        errors['installationDate'] =
          'La fecha de instalación no puede ser futura.';
      }
    }

    this.validationErrors = errors;

    return Object.keys(errors).length === 0;
  }

  addClient(): void {
    if (
      !this.can('clients.create') ||
      this.saving ||
      !this.validateClient()
    ) {
      return;
    }

    const request: CreateClientRequest = {
      name: this.newClient.name.trim(),
      email: this.newClient.email?.trim() || null,
      phone: this.newClient.phone?.trim() || null,
      address: this.newClient.address?.trim() || null,
      plan: this.newClient.plan?.trim() || null,
      installationDate: this.newClient.installationDate || null,
    };

    this.saving = true;
    this.errorMessage = '';

    this.clientService.addClient(request).subscribe({
      next: () => {
        this.saving = false;
        this.closeForm();
        this.loadClients();
      },
      error: (error) => {
        console.error('Error al crear cliente:', error);
        this.errorMessage =
          error.error?.message || 'No se pudo crear el cliente.';
        this.saving = false;
      },
    });
  }

  editClient(client: Client): void {
    if (!this.can('clients.update')) {
      return;
    }

    this.editingClientId = client.id;

    this.newClient = {
      name: client.name,
      email: client.email ?? '',
      phone: client.phone ?? '',
      address: client.address ?? '',
      plan: client.plan ?? '',
      installationDate: client.installationDate ?? '',
    };

    this.resetValidation();
    this.errorMessage = '';
    this.showForm = true;
  }

  updateClient(): void {
    if (
      !this.can('clients.update') ||
      this.editingClientId === null ||
      this.saving ||
      !this.validateClient()
    ) {
      return;
    }

    const request: UpdateClientRequest = {
      name: this.newClient.name.trim(),
      email: this.newClient.email?.trim() || null,
      phone: this.newClient.phone?.trim() || null,
      address: this.newClient.address?.trim() || null,
      plan: this.newClient.plan?.trim() || '',
      installationDate: this.newClient.installationDate || null,
    };

    this.saving = true;
    this.errorMessage = '';

    this.clientService.updateClient(this.editingClientId, request).subscribe({
      next: () => {
        this.saving = false;
        this.closeForm();
        this.loadClients();
      },
      error: (error) => {
        console.error('Error al actualizar cliente:', error);
        this.errorMessage =
          error.error?.message || 'No se pudo actualizar el cliente.';
        this.saving = false;
      },
    });
  }

  deleteClient(client: Client): void {
    if (!this.can('clients.delete')) {
      return;
    }

    const confirmed = confirm(
      `¿Seguro que quieres eliminar al cliente "${client.name}"?`
    );

    if (!confirmed) {
      return;
    }

    this.errorMessage = '';

    this.clientService.deleteClient(client.id).subscribe({
      next: () => {
        this.loadClients();
      },
      error: (error) => {
        console.error('Error al eliminar cliente:', error);
        this.errorMessage =
          error.error?.message || 'No se pudo eliminar el cliente.';
      },
    });
  }

  resetForm(): void {
    this.newClient = this.createEmptyClient();
    this.resetValidation();
  }

  getStatusLabel(status: ClientStatus): string {
    return status === 'ACTIVE' ? 'Activo' : 'Inactivo';
  }

  private createEmptyClient(): CreateClientRequest {
    return {
      name: '',
      email: '',
      phone: '',
      address: '',
      plan: 'FTTH 600 Mbps',
      installationDate: '',
    };
  }
}
