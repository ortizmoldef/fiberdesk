import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { TechnicianStatistics } from '../../shared/models/technician.model';

export interface TechnicianResource {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export interface TechnicianOption {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export interface CreateTechnicianRequest {
  name: string;
  email: string;
  password: string;
}

export interface UpdateTechnicianRequest {
  name: string;
  email: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface TechnicianDashboardData {
  technicians: TechnicianResource[];
  statistics: TechnicianStatistics;
}

@Injectable({
  providedIn: 'root',
})
export class TechnicianApiService {
  private readonly apiUrl = `${environment.apiUrl}/technicians`;

  constructor(private http: HttpClient) {}

  getActiveTechnicians(): Observable<TechnicianResource[]> {
    return this.http
      .get<ApiResponse<TechnicianResource[]>>(this.apiUrl)
      .pipe(map(response => response.data ?? []));
  }

  getInactiveTechnicians(): Observable<TechnicianResource[]> {
    return this.http
      .get<ApiResponse<TechnicianResource[]>>(`${this.apiUrl}/inactive`)
      .pipe(map(response => response.data ?? []));
  }

  getTechnician(id: number): Observable<TechnicianResource> {
    return this.http
      .get<ApiResponse<TechnicianResource>>(`${this.apiUrl}/${id}`)
      .pipe(map(response => response.data));
  }

  getStatistics(): Observable<TechnicianStatistics> {
    return this.http
      .get<ApiResponse<TechnicianStatistics>>(`${this.apiUrl}/statistics`)
      .pipe(map(response => response.data));
  }

  getDashboardData(): Observable<TechnicianDashboardData> {
    return this.http
      .get<ApiResponse<TechnicianDashboardData>>(`${this.apiUrl}/dashboard`)
      .pipe(map(response => response.data));
  }

  createTechnician(
    request: CreateTechnicianRequest
  ): Observable<TechnicianResource> {
    return this.http
      .post<ApiResponse<TechnicianResource>>(this.apiUrl, request)
      .pipe(map(response => response.data));
  }

  updateTechnician(
    id: number,
    request: UpdateTechnicianRequest
  ): Observable<TechnicianResource> {
    return this.http
      .put<ApiResponse<TechnicianResource>>(`${this.apiUrl}/${id}`, request)
      .pipe(map(response => response.data));
  }

  deactivateTechnician(id: number): Observable<void> {
    return this.http
      .delete<ApiResponse<never>>(`${this.apiUrl}/${id}`)
      .pipe(map(() => undefined));
  }

  reactivateTechnician(id: number): Observable<void> {
    return this.http
      .patch<ApiResponse<never>>(`${this.apiUrl}/${id}/reactivate`, {})
      .pipe(map(() => undefined));
  }
}
