import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { IncidentStatistics } from '../../shared/models/incident.model';

export interface IncidentResource {
  id: number;
  companyId: number;
  clientId: number;
  technicianId: number | null;
  title: string;
  description: string;
  priority: string;
  status: string;
  reportedAt: string;
  resolvedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface CreateIncidentRequest {
  clientId: number;
  technicianId: number | null;
  title: string;
  description: string;
  priority: string;
  notes: string | null;
}

export interface UpdateIncidentRequest extends CreateIncidentRequest {
  status: string;
}

export interface IncidentDashboardData {
  incidents: IncidentResource[];
  statistics: IncidentStatistics;
}

@Injectable({
  providedIn: 'root',
})
export class IncidentApiService {
  private readonly apiUrl = `${environment.apiUrl}/incidents`;

  constructor(private http: HttpClient) {}

  getIncidents(): Observable<IncidentResource[]> {
    return this.http
      .get<ApiResponse<IncidentResource[]>>(this.apiUrl)
      .pipe(map(response => response.data ?? []));
  }

  getIncident(id: number): Observable<IncidentResource> {
    return this.http
      .get<ApiResponse<IncidentResource>>(`${this.apiUrl}/${id}`)
      .pipe(map(response => response.data));
  }

  getStatistics(): Observable<IncidentStatistics> {
    return this.http
      .get<ApiResponse<IncidentStatistics>>(
        `${this.apiUrl}/statistics`
      )
      .pipe(map(response => response.data));
  }

  getDashboardData(): Observable<IncidentDashboardData> {
    return this.http
      .get<ApiResponse<IncidentDashboardData>>(
        `${this.apiUrl}/dashboard`
      )
      .pipe(map(response => response.data));
  }

  createIncident(
    request: CreateIncidentRequest
  ): Observable<IncidentResource> {
    return this.http
      .post<ApiResponse<IncidentResource>>(this.apiUrl, request)
      .pipe(map(response => response.data));
  }

  updateIncident(
    id: number,
    request: UpdateIncidentRequest
  ): Observable<IncidentResource> {
    return this.http
      .put<ApiResponse<IncidentResource>>(
        `${this.apiUrl}/${id}`,
        request
      )
      .pipe(map(response => response.data));
  }

  deleteIncident(id: number): Observable<void> {
    return this.http
      .delete<ApiResponse<never>>(`${this.apiUrl}/${id}`)
      .pipe(map(() => undefined));
  }

  restoreIncident(id: number): Observable<void> {
    return this.http
      .patch<ApiResponse<never>>(
        `${this.apiUrl}/${id}/restore`,
        {}
      )
      .pipe(map(() => undefined));
  }
}
