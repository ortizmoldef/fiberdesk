import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  Client,
  ClientStatistics,
  CreateClientRequest,
  UpdateClientRequest,
} from '../../shared/models/client.model';

import { environment } from '../../../environments/environment';

export interface ClientDashboardData {
  clients: Client[];
  statistics: ClientStatistics;
}

@Injectable({
  providedIn: 'root',
})
export class ClientService {
  private readonly apiUrl = `${environment.apiUrl}/clients`;

  constructor(private http: HttpClient) {}

  getClients(): Observable<Client[]> {
    return this.http.get<Client[]>(this.apiUrl);
  }

  getStatistics(): Observable<ClientStatistics> {
    return this.http.get<ClientStatistics>(`${this.apiUrl}/statistics`);
  }

  getDashboardData(): Observable<ClientDashboardData> {
    return this.http.get<ClientDashboardData>(
      `${this.apiUrl}/dashboard`
    );
  }

  getClient(id: number): Observable<Client> {
    return this.http.get<Client>(`${this.apiUrl}/${id}`);
  }

  addClient(client: CreateClientRequest): Observable<Client> {
    return this.http.post<Client>(this.apiUrl, client);
  }

  updateClient(
    id: number,
    client: UpdateClientRequest
  ): Observable<Client> {
    return this.http.put<Client>(`${this.apiUrl}/${id}`, client);
  }

  deleteClient(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}