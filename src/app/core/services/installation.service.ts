import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
  InstallationResource,
  InstallationStatistics,
  CreateInstallationRequest,
  UpdateInstallationRequest,
} from '../../shared/models/installation.model';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface InstallationDashboardData {
  installations: InstallationResource[];
  statistics: InstallationStatistics;
}

@Injectable({
  providedIn: 'root',
})
export class InstallationService {
  private readonly apiUrl = `${environment.apiUrl}/installations`;

  constructor(private http: HttpClient) {}

  getInstallations(): Observable<InstallationResource[]> {
    return this.http
      .get<ApiResponse<InstallationResource[]>>(this.apiUrl)
      .pipe(
        map(response => response.data ?? [])
      );
  }

  getStatistics(): Observable<InstallationStatistics> {
    return this.http
      .get<ApiResponse<InstallationStatistics>>(
        `${this.apiUrl}/statistics`
      )
      .pipe(
        map(response => response.data)
      );
  }

  getDashboardData(): Observable<InstallationDashboardData> {
    return this.http
      .get<ApiResponse<InstallationDashboardData>>(
        `${this.apiUrl}/dashboard`
      )
      .pipe(
        map(response => response.data)
      );
  }

  getInstallation(id: number): Observable<InstallationResource> {
    return this.http
      .get<ApiResponse<InstallationResource>>(`${this.apiUrl}/${id}`)
      .pipe(
        map(response => response.data)
      );
  }

  addInstallation(
    installation: CreateInstallationRequest
  ): Observable<InstallationResource> {
    return this.http
      .post<ApiResponse<InstallationResource>>(
        this.apiUrl,
        installation
      )
      .pipe(
        map(response => response.data)
      );
  }

  updateInstallation(
    id: number,
    installation: UpdateInstallationRequest
  ): Observable<InstallationResource> {
    return this.http
      .put<ApiResponse<InstallationResource>>(
        `${this.apiUrl}/${id}`,
        installation
      )
      .pipe(
        map(response => response.data)
      );
  }

  deleteInstallation(id: number): Observable<void> {
    return this.http
      .delete<ApiResponse<null>>(`${this.apiUrl}/${id}`)
      .pipe(
        map(() => undefined)
      );
  }
}