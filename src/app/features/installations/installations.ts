import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import {
  Installation,
  InstallationStatus,
  InstallationResource,
  CreateInstallationRequest,
  UpdateInstallationRequest,
} from '../../shared/models/installation.model';

import { Client } from '../../shared/models/client.model';
import { ClientService } from '../../core/services/client.service';
import { InstallationService } from '../../core/services/installation.service';
import {
  TechnicianApiService,
  TechnicianOption,
} from '../../core/services/technician-api.service';

import { AuthService } from '../../core/services/auth.service';
import { Permission } from '../../shared/models/permission.model';

@Component({
  selector: 'app-installations',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './installations.html',
})
export class Installations {
  installations: Installation[] = [];
  clients: Client[] = [];
  technicians: TechnicianOption[] = [];

  showForm = false;
  editingInstallationId: number | null = null;
  loading = false;
  saving = false;

  newInstallation: Omit<Installation, 'id'> =
    this.createEmptyInstallation();

  constructor(
    private installationService: InstallationService,
    private clientService: ClientService,
    private technicianService: TechnicianApiService,
    private authService: AuthService,
  ) {
    this.loadInstallations();
  }

  can(permission: Permission): boolean {
    return this.authService.hasPermission(permission);
  }

  loadInstallations(): void {
    this.loading = true;

    forkJoin({
      installations: this.installationService.getInstallations(),
      clients: this.clientService.getClients(),
      technicians: this.technicianService.getActiveTechnicians(),
    }).subscribe({
      next: (response) => {
        this.clients = response.clients;
        this.technicians = response.technicians;

        this.installations = response.installations.map(
          installation => this.mapInstallation(installation)
        );

        this.loading = false;
      },
      error: (error) => {
        console.error('Error al cargar las instalaciones:', error);
        this.loading = false;
        alert('No se pudieron cargar las instalaciones.');
      },
    });
  }

  private mapInstallation(
    resource: InstallationResource
  ): Installation {
    const client = this.clients.find(
      item => item.id === resource.clientId
    );

    const technician = this.technicians.find(
      item => item.id === resource.technicianId
    );

    return {
      id: resource.id,
      clientId: resource.clientId,
      technicianId: resource.technicianId,
      clientName: client?.name ?? 'Cliente no encontrado',
      address: resource.address,
      technician: technician?.name ?? 'Sin asignar',
      date: resource.scheduledAt ?? '',
      status: resource.status,
      plan: resource.plan,
      notes: resource.notes,
    };
  }

  openForm(): void {
    if (!this.can('installations.create')) return;

    this.editingInstallationId = null;
    this.newInstallation = this.createEmptyInstallation();
    this.showForm = true;
  }

  editInstallation(installation: Installation): void {
    if (!this.can('installations.update')) return;

    this.editingInstallationId = installation.id;

    this.newInstallation = {
      clientId: installation.clientId,
      technicianId: installation.technicianId,
      clientName: installation.clientName,
      address: installation.address,
      technician: installation.technician,
      date: installation.date,
      status: installation.status,
      plan: installation.plan,
      notes: installation.notes,
    };

    this.showForm = true;
  }

  deleteInstallation(installation: Installation): void {
    if (!this.can('installations.delete')) return;

    const confirmed = confirm(
      `¿Seguro que quieres eliminar la instalación de "${installation.clientName}"?`
    );

    if (!confirmed) return;

    this.installationService
      .deleteInstallation(installation.id)
      .subscribe({
        next: () => {
          this.loadInstallations();
        },
        error: (error) => {
          console.error('Error al eliminar la instalación:', error);
          alert('No se pudo eliminar la instalación.');
        },
      });
  }

  closeForm(): void {
    if (this.saving) return;

    this.showForm = false;
    this.editingInstallationId = null;
    this.newInstallation = this.createEmptyInstallation();
  }

  saveInstallation(): void {
    if (this.saving) return;

    if (
      !this.newInstallation.clientId ||
      !this.newInstallation.address.trim() ||
      !this.newInstallation.plan
    ) {
      return;
    }

    const createRequest: CreateInstallationRequest = {
      clientId: this.newInstallation.clientId,
      technicianId: this.newInstallation.technicianId,
      address: this.newInstallation.address.trim(),
      plan: this.newInstallation.plan,
      scheduledAt: this.newInstallation.date || null,
      notes: this.newInstallation.notes?.trim() || null,
    };

    this.saving = true;

    if (this.editingInstallationId !== null) {
      if (!this.can('installations.update')) {
        this.saving = false;
        return;
      }

      const updateRequest: UpdateInstallationRequest = {
        ...createRequest,
        status: this.newInstallation.status,
      };

      this.installationService
        .updateInstallation(this.editingInstallationId, updateRequest)
        .subscribe({
          next: () => {
            this.saving = false;
            this.closeForm();
            this.loadInstallations();
          },
          error: (error) => {
            console.error('Error al actualizar la instalación:', error);
            this.saving = false;
            alert('No se pudo actualizar la instalación.');
          },
        });

    } else {
      if (!this.can('installations.create')) {
        this.saving = false;
        return;
      }

      this.installationService
        .addInstallation(createRequest)
        .subscribe({
          next: () => {
            this.saving = false;
            this.closeForm();
            this.loadInstallations();
          },
          error: (error) => {
            console.error('Error al crear la instalación:', error);
            this.saving = false;
            alert('No se pudo crear la instalación.');
          },
        });
    }
  }

  private createEmptyInstallation(): Omit<Installation, 'id'> {
    return {
      clientId: 0,
      technicianId: null,
      clientName: '',
      address: '',
      technician: '',
      date: '',
      status: 'scheduled' as InstallationStatus,
      plan: 'FTTH 600 Mbps',
      notes: null,
    };
  }
}
