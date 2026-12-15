import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { TechnicianStatistics } from '../../shared/models/technician.model';

export interface TechnicianOption {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface TechnicianDashboardData {
  technicians: TechnicianOption[];
  statistics: TechnicianStatistics;
}

@Injectable({
  providedIn: 'root',
})
export class TechnicianApiService {
  private readonly apiUrl = `${environment.apiUrl}/technicians`;

  constructor(private http: HttpClient) {}

  getActiveTechnicians(): Observable<TechnicianOption[]> {
    return this.http
      .get<ApiResponse<TechnicianOption[]>>(this.apiUrl)
      .pipe(
        map(response => response.data ?? [])
      );
  }

  getStatistics(): Observable<TechnicianStatistics> {
    return this.http
      .get<ApiResponse<TechnicianStatistics>>(
        `${this.apiUrl}/statistics`
      )
      .pipe(
        map(response => response.data)
      );
  }

  getDashboardData(): Observable<TechnicianDashboardData> {
    return this.http
      .get<ApiResponse<TechnicianDashboardData>>(
        `${this.apiUrl}/dashboard`
      )
      .pipe(
        map(response => response.data)
      );
  }
}
