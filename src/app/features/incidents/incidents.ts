import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { Incident } from '../../shared/models/incident.model';
import { Client } from '../../shared/models/client.model';
import { TechnicianOption } from '../../core/services/technician-api.service';
import {
  IncidentApiService,
  IncidentResource,
  CreateIncidentRequest,
  UpdateIncidentRequest,
} from '../../core/services/incident-api.service';
import { ClientService } from '../../core/services/client.service';
import { TechnicianApiService } from '../../core/services/technician-api.service';
import { AuthService } from '../../core/services/auth.service';
import { Permission } from '../../shared/models/permission.model';

@Component({
  selector: 'app-incidents',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './incidents.html',
})
export class Incidents implements OnInit {
  incidents: Incident[] = [];
  clients: Client[] = [];
  technicians: TechnicianOption[] = [];

  showForm = false;
  editingIncidentId: number | null = null;
  submitted = false;
  loading = false;
  saving = false;

  validationErrors: Record<string, string> = {};

  private readonly maxTitleLength = 100;
  private readonly maxDescriptionLength = 1000;

  private incidentResources: IncidentResource[] = [];

  newIncident: Omit<Incident, 'id'> & {
    clientId: number | null;
    technicianId: number | null;
  } = this.createEmptyIncident();

  constructor(
    private incidentApiService: IncidentApiService,
    private clientService: ClientService,
    private technicianApiService: TechnicianApiService,
    private authService: AuthService,
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  can(permission: Permission): boolean {
    return this.authService.hasPermission(permission);
  }

  get isTechnician(): boolean {
    return this.authService.hasRole('technician');
  }

  loadData(): void {
    this.loading = true;

    forkJoin({
      incidents: this.incidentApiService.getIncidents(),
      clients: this.clientService.getClients(),
      technicians: this.technicianApiService.getActiveTechnicians(),
    }).subscribe({
      next: ({ incidents, clients, technicians }) => {
        this.incidentResources = incidents;
        this.clients = clients;
        this.technicians = technicians;
        this.incidents = incidents.map(incident =>
          this.mapIncident(incident),
        );
        this.loading = false;
      },
      error: error => {
        console.error('Error al cargar las incidencias:', error);
        this.loading = false;
      },
    });
  }

  private mapIncident(resource: IncidentResource): Incident {
    const client = this.clients.find(
      item => item.id === resource.clientId,
    );

    const technician = this.technicians.find(
      item => item.id === resource.technicianId,
    );

    return {
      id: resource.id,
      title: resource.title,
      description: resource.description,
      clientName: client?.name ?? `Cliente #${resource.clientId}`,
      technician: technician?.name ?? (
        resource.technicianId !== null
          ? `Técnico #${resource.technicianId}`
          : ''
      ),
      priority: this.mapPriority(resource.priority),
      status: this.mapStatus(resource.status),
      createdAt: resource.reportedAt
        ? resource.reportedAt.substring(0, 10)
        : resource.createdAt.substring(0, 10),
    };
  }

  private mapPriority(priority: string): Incident['priority'] {
    const priorities: Record<string, Incident['priority']> = {
      critical: 'Crítica',
      high: 'Alta',
      medium: 'Media',
      low: 'Baja',
    };

    return priorities[priority.toLowerCase()] ?? 'Media';
  }

  private mapStatus(status: string): Incident['status'] {
    const statuses: Record<string, Incident['status']> = {
      open: 'Abierta',
      in_progress: 'En curso',
      resolved: 'Resuelta',
      closed: 'Cerrada',
    };

    return statuses[status.toLowerCase()] ?? 'Abierta';
  }

  private toApiPriority(priority: Incident['priority']): string {
    const priorities: Record<Incident['priority'], string> = {
      'Crítica': 'critical',
      Alta: 'high',
      Media: 'medium',
      Baja: 'low',
    };

    return priorities[priority];
  }

  private toApiStatus(status: Incident['status']): string {
    const statuses: Record<Incident['status'], string> = {
      Abierta: 'open',
      'En curso': 'in_progress',
      Resuelta: 'resolved',
      Cerrada: 'closed',
    };

    return statuses[status];
  }

  openForm(): void {
    if (!this.can('incidents.create')) {
      return;
    }

    this.editingIncidentId = null;
    this.newIncident = this.createEmptyIncident();
    this.resetValidation();
    this.showForm = true;
  }

  editIncident(incident: Incident): void {
    if (!this.can('incidents.update')) {
      return;
    }

    const resource = this.incidentResources.find(
      item => item.id === incident.id,
    );

    if (!resource) {
      return;
    }

    this.editingIncidentId = incident.id;

    this.newIncident = {
      title: incident.title,
      description: incident.description,
      clientName: incident.clientName,
      technician: incident.technician,
      clientId: resource.clientId,
      technicianId: resource.technicianId,
      priority: incident.priority,
      status: incident.status,
      createdAt: incident.createdAt,
    };

    this.resetValidation();
    this.showForm = true;
  }

  deleteIncident(incident: Incident): void {
    if (!this.can('incidents.delete')) {
      return;
    }

    const confirmed = confirm(
      `¿Seguro que quieres eliminar la incidencia "${incident.title}"?`,
    );

    if (!confirmed) {
      return;
    }

    this.incidentApiService.deleteIncident(incident.id).subscribe({
      next: () => this.loadData(),
      error: error => {
        console.error('Error al eliminar la incidencia:', error);
        alert(error.error?.message ?? 'No se pudo eliminar la incidencia.');
      },
    });
  }

  closeForm(): void {
    this.showForm = false;
    this.editingIncidentId = null;
    this.newIncident = this.createEmptyIncident();
    this.resetValidation();
  }

  private resetValidation(): void {
    this.submitted = false;
    this.validationErrors = {};
  }

  clearValidationError(field: string): void {
    delete this.validationErrors[field];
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

  private validateIncident(): boolean {
    const errors: Record<string, string> = {};

    const title = this.newIncident.title.trim();
    const description = this.newIncident.description.trim();

    if (!this.isTechnician || this.editingIncidentId === null) {
      if (!title) {
        errors['title'] = 'El título es obligatorio.';
      } else if (title.length < 5) {
        errors['title'] = 'Escribe al menos 5 caracteres.';
      } else if (title.length > this.maxTitleLength) {
        errors['title'] =
          `El título no puede superar ${this.maxTitleLength} caracteres.`;
      }

      if (
        this.newIncident.clientId === null ||
        !this.clients.some(client => client.id === this.newIncident.clientId)
      ) {
        errors['clientId'] = 'Selecciona un cliente válido.';
      }

      if (
        this.newIncident.technicianId !== null &&
        !this.technicians.some(
          technician => technician.id === this.newIncident.technicianId,
        )
      ) {
        errors['technicianId'] = 'Selecciona un técnico válido.';
      }

      if (
        !['Crítica', 'Alta', 'Media', 'Baja'].includes(
          this.newIncident.priority,
        )
      ) {
        errors['priority'] = 'Selecciona una prioridad válida.';
      }
    }

    if (!description) {
      errors['description'] = 'La descripción es obligatoria.';
    } else if (description.length > this.maxDescriptionLength) {
      errors['description'] =
        `La descripción no puede superar ${this.maxDescriptionLength} caracteres.`;
    }

    if (
      !['Abierta', 'En curso', 'Resuelta', 'Cerrada'].includes(
        this.newIncident.status,
      )
    ) {
      errors['status'] = 'Selecciona un estado válido.';
    }

    this.validationErrors = errors;

    return Object.keys(errors).length === 0;
  }

  saveIncident(): void {
    this.submitted = true;

    if (this.saving || !this.validateIncident()) {
      return;
    }

    if (this.editingIncidentId !== null) {
      if (!this.can('incidents.update')) {
        return;
      }

      const original = this.incidentResources.find(
        incident => incident.id === this.editingIncidentId,
      );

      if (!original) {
        return;
      }

      const request: UpdateIncidentRequest = {
        clientId: original.clientId,
        technicianId: original.technicianId,
        title: original.title,
        description: this.newIncident.description.trim(),
        priority: original.priority,
        status: this.toApiStatus(this.newIncident.status),
        notes: original.notes,
      };

      if (!this.isTechnician) {
        request.clientId = this.newIncident.clientId!;
        request.technicianId = this.newIncident.technicianId;
        request.title = this.newIncident.title.trim();
        request.priority = this.toApiPriority(this.newIncident.priority);
      }

      this.saving = true;

      this.incidentApiService
        .updateIncident(this.editingIncidentId, request)
        .subscribe({
          next: () => {
            this.saving = false;
            this.closeForm();
            this.loadData();
          },
          error: error => {
            this.saving = false;
            console.error('Error al actualizar la incidencia:', error);
            alert(
              error.error?.message ?? 'No se pudo actualizar la incidencia.',
            );
          },
        });

      return;
    }

    if (!this.can('incidents.create')) {
      return;
    }

    const request: CreateIncidentRequest = {
      clientId: this.newIncident.clientId!,
      technicianId: this.newIncident.technicianId,
      title: this.newIncident.title.trim(),
      description: this.newIncident.description.trim(),
      priority: this.toApiPriority(this.newIncident.priority),
      notes: null,
    };

    this.saving = true;

    this.incidentApiService.createIncident(request).subscribe({
      next: () => {
        this.saving = false;
        this.closeForm();
        this.loadData();
      },
      error: error => {
        this.saving = false;
        console.error('Error al crear la incidencia:', error);
        alert(error.error?.message ?? 'No se pudo crear la incidencia.');
      },
    });
  }

  private createEmptyIncident(): Omit<Incident, 'id'> & {
    clientId: number | null;
    technicianId: number | null;
  } {
    return {
      title: '',
      description: '',
      clientName: '',
      technician: '',
      clientId: null,
      technicianId: null,
      priority: 'Media',
      status: 'Abierta',
      createdAt: this.getTodayDate(),
    };
  }
}
