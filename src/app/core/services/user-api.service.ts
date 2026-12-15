import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { User, UserRole } from '../../shared/models/user.model';
import { environment } from '../../../environments/environment';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface UserApiResource {
  id: number;
  name: string;
  email: string;
  createdAt: string;
  roleId: number;
  role: UserRole;
  active: boolean;
}

interface UserPage {
  content: UserApiResource[];
  totalElements: number;
  totalPages: number;
}

interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
  roleId: number;
}

interface UpdateUserRequest {
  name: string;
  email: string;
  roleId: number;
}

@Injectable({
  providedIn: 'root',
})
export class UserApiService {
  private readonly apiUrl = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient) {}

  getUsers(page = 0, size = 10): Observable<User[]> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('sortBy', 'id')
      .set('direction', 'asc');

    return this.http
      .get<ApiResponse<UserPage>>(this.apiUrl, { params })
      .pipe(
        map(response =>
          response.data.content.map(user => this.mapUser(user)),
        ),
      );
  }

  getUserById(id: number): Observable<User> {
    return this.http
      .get<ApiResponse<any>>(`${this.apiUrl}/${id}`)
      .pipe(
        map(response => {
          const user = response.data;
          const company = user.company;

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            createdAt: user.createdAt,
            role: company.role.slug as UserRole,
            active: company.active,
          };
        }),
      );
  }

  createUser(data: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
  }): Observable<ApiResponse<UserApiResource>> {
    const request: CreateUserRequest = {
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      password: data.password,
      roleId: this.getRoleId(data.role),
    };

    return this.http.post<ApiResponse<UserApiResource>>(
      this.apiUrl,
      request,
    );
  }

  updateUser(
    id: number,
    data: {
      name: string;
      email: string;
      role: UserRole;
    },
  ): Observable<ApiResponse<UserApiResource>> {
    const request: UpdateUserRequest = {
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      roleId: this.getRoleId(data.role),
    };

    return this.http.put<ApiResponse<UserApiResource>>(
      `${this.apiUrl}/${id}`,
      request,
    );
  }

  deactivateUser(id: number): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(
      `${this.apiUrl}/${id}`,
    );
  }

  reactivateUser(id: number): Observable<ApiResponse<null>> {
    return this.http.patch<ApiResponse<null>>(
      `${this.apiUrl}/${id}/reactivate`,
      {},
    );
  }

  private mapUser(user: UserApiResource): User {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      active: user.active,
      createdAt: user.createdAt,
    };
  }

  private getRoleId(role: UserRole): number {
    const roleIds: Record<UserRole, number> = {
      admin: 1,
      supervisor: 2,
      technician: 3,
    };

    return roleIds[role];
  }
}