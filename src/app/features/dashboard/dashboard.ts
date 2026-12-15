import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { ClientService } from '../../core/services/client.service';
import { InstallationService } from '../../core/services/installation.service';
import { TechnicianApiService } from '../../core/services/technician-api.service';
import {
  IncidentApiService,
  IncidentResource,
} from '../../core/services/incident-api.service';

import { Incident } from '../../shared/models/incident.model';
import { InstallationResource } from '../../shared/models/installation.model';
import { ChangeDetectorRef } from '@angular/core';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  clientTotal = 0;
  activeClients = 0;

  installationTotal = 0;
  scheduledInstallations = 0;

  technicianTotal = 0;
  activeTechnicians = 0;

  incidentTotal = 0;
  pendingIncidents: Incident[] = [];
  recentIncidents: Incident[] = [];

  recentInstallations: {
    id: number;
    clientName: string;
    plan: string;
    status: string;
  }[] = [];

  loading = true;
  error = false;

  constructor(
    private clientService: ClientService,
    private installationService: InstallationService,
    private technicianService: TechnicianApiService,
    private incidentService: IncidentApiService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    console.count('Dashboard ngOnInit');
    this.loadDashboard();
  }

  get criticalIncidents(): number {
    return this.pendingIncidents.filter(
      incident => incident.priority === 'Crítica'
    ).length;
  }

  get incidents(): Incident[] {
    return this.pendingIncidents;
  }

  private loadDashboard(): void {
    forkJoin({
      clients: this.clientService.getDashboardData(),
      installations: this.installationService.getDashboardData(),
      technicians: this.technicianService.getDashboardData(),
      incidents: this.incidentService.getDashboardData(),
    }).subscribe({
      next: data => {
        // Estadísticas de clientes
        this.clientTotal = data.clients.statistics.total;
        this.activeClients = data.clients.statistics.active;

        // Estadísticas de instalaciones
        this.installationTotal = data.installations.statistics.total;
        this.scheduledInstallations =
          data.installations.statistics.scheduled;

        // Estadísticas de técnicos
        this.technicianTotal = data.technicians.statistics.total;
        this.activeTechnicians = data.technicians.statistics.active;

        // Estadísticas de incidencias
        this.incidentTotal = data.incidents.statistics.total;

        // Datos recientes
        this.mapIncidents(
          data.incidents.incidents,
          data.clients.clients,
          data.technicians.technicians
        );

        this.mapInstallations(
          data.installations.installations,
          data.clients.clients
        );

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: error => {
        console.error('Error al cargar el Dashboard:', error);
        this.error = true;
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  private mapIncidents(
    resources: IncidentResource[],
    clients: { id: number; name: string }[],
    technicians: { id: number; name: string }[]
  ): void {
    const mapped: Incident[] = resources.map(resource => ({
      id: resource.id,
      title: resource.title,
      description: resource.description,
      clientName:
        clients.find(client => client.id === resource.clientId)?.name ??
        'Cliente no disponible',
      technician:
        technicians.find(
          technician => technician.id === resource.technicianId
        )?.name ?? 'Sin asignar',
      priority: this.mapPriority(resource.priority),
      status: this.mapIncidentStatus(resource.status),
      createdAt: resource.reportedAt || resource.createdAt,
    }));

    this.pendingIncidents = mapped.filter(
      incident =>
        incident.status !== 'Resuelta' &&
        incident.status !== 'Cerrada'
    );

    this.recentIncidents = this.pendingIncidents.slice(0, 3);
  }

  private mapInstallations(
    installations: InstallationResource[],
    clients: { id: number; name: string }[]
  ): void {
    this.recentInstallations = [...installations]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 3)
      .map(installation => ({
        id: installation.id,
        clientName:
          clients.find(client => client.id === installation.clientId)?.name ??
          'Cliente no disponible',
        plan: installation.plan,
        status: this.mapInstallationStatus(installation.status),
      }));
  }

  private mapPriority(priority: string): Incident['priority'] {
    const priorities: Record<string, Incident['priority']> = {
      low: 'Baja',
      medium: 'Media',
      high: 'Alta',
      critical: 'Crítica',
    };

    return priorities[priority.toLowerCase()] ?? 'Media';
  }

  private mapIncidentStatus(status: string): Incident['status'] {
    const statuses: Record<string, Incident['status']> = {
      open: 'Abierta',
      in_progress: 'En curso',
      resolved: 'Resuelta',
      closed: 'Cerrada',
    };

    return statuses[status.toLowerCase()] ?? 'Abierta';
  }

  private mapInstallationStatus(status: string): string {
    const statuses: Record<string, string> = {
      scheduled: 'Programada',
      in_progress: 'En curso',
      completed: 'Completada',
      cancelled: 'Cancelada',
    };

    return statuses[status.toLowerCase()] ?? status;
  }
}
