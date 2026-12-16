import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import {
  Observable,
  map,
  switchMap,
  tap,
  catchError,
  throwError,
  of,
  finalize,
} from 'rxjs';

import { User, UserRole } from '../../shared/models/user.model';
import { Permission } from '../../shared/models/permission.model';
import { environment } from '../../../environments/environment';

interface LoginResponse {
  token: string;
  tokenType: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresIn: number;
  user: {
    id: number;
    name: string;
    email: string;
    createdAt: string;
    company: {
      companyId: number;
      role: {
        slug: string;
      };
      active: boolean;
    };
  };
}

interface CurrentUserResponse {
  user: LoginResponse['user'];
  permissions: string[];
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly tokenKey = 'fiberdesk_token';
  private readonly refreshTokenKey = 'fiberdesk_refresh_token';
  private readonly userKey = 'fiberdesk_user';
  private readonly permissionsKey = 'fiberdesk_permissions';

  private readonly apiUrl = `${environment.apiUrl}/auth`;

  private permissions: string[] = [];

  constructor(
    private http: HttpClient,
    private router: Router,
  ) {
    this.loadPermissions();
  }

  login(email: string, password: string): Observable<User> {
    this.clearSession();

    return this.http
      .post<LoginResponse>(`${this.apiUrl}/login`, {
        email: email.trim(),
        password,
      })
      .pipe(
        tap((response) => {
          localStorage.setItem(this.tokenKey, response.token);
          localStorage.setItem(
            this.refreshTokenKey,
            response.refreshToken,
          );
        }),
        switchMap(() => this.loadCurrentUser()),
        catchError((error) => {
          this.clearSession();
          return throwError(() => error);
        }),
      );
  }

  changePassword(request: ChangePasswordRequest): Observable<void> {
    return this.http.post<void>(
      `${this.apiUrl}/change-password`,
      request,
    );
  }

  loadCurrentUser(): Observable<User> {
    return this.http
      .get<CurrentUserResponse>(`${this.apiUrl}/me`)
      .pipe(
        map((response) => {
          const user = this.mapUser(response.user);

          this.permissions = response.permissions ?? [];

          localStorage.setItem(this.userKey, JSON.stringify(user));
          localStorage.setItem(
            this.permissionsKey,
            JSON.stringify(this.permissions),
          );

          return user;
        }),
      );
  }

  getToken(): string | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    return localStorage.getItem(this.tokenKey);
  }

  getRefreshToken(): string | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    return localStorage.getItem(this.refreshTokenKey);
  }

  getCurrentUser(): User | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    const token = this.getToken();
    const storedUser = localStorage.getItem(this.userKey);

    if (!token || !storedUser) {
      return null;
    }

    try {
      const user: unknown = JSON.parse(storedUser);

      if (!this.isValidUser(user)) {
        this.clearSession();
        return null;
      }

      return user;
    } catch {
      this.clearSession();
      return null;
    }
  }

  isAuthenticated(): boolean {
    return this.getToken() !== null;
  }

  hasRole(role: UserRole): boolean {
    return this.getCurrentUser()?.role === role;
  }

  hasPermission(permission: Permission): boolean {
    return this.permissions.includes(permission);
  }

  private mapUser(user: LoginResponse['user']): User {
    const roleMap: Record<string, UserRole> = {
      admin: 'admin',
      supervisor: 'supervisor',
      technician: 'technician',
    };

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: roleMap[user.company.role.slug] ?? 'technician',
      active: user.company.active,
      createdAt: user.createdAt,
    };
  }

  private isValidUser(value: unknown): value is User {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const user = value as Partial<User>;

    return (
      Number.isInteger(user.id) &&
      typeof user.name === 'string' &&
      typeof user.email === 'string' &&
      ['admin', 'supervisor', 'technician'].includes(
        user.role as string,
      ) &&
      typeof user.active === 'boolean' &&
      typeof user.createdAt === 'string'
    );
  }

  private loadPermissions(): void {
    if (typeof localStorage === 'undefined') {
      return;
    }

    try {
      const stored = JSON.parse(
        localStorage.getItem(this.permissionsKey) ?? '[]',
      );

      this.permissions = Array.isArray(stored) ? stored : [];
    } catch {
      this.permissions = [];
    }
  }

  private clearSession(): void {
    if (typeof localStorage === 'undefined') {
      return;
    }

    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.refreshTokenKey);
    localStorage.removeItem(this.userKey);
    localStorage.removeItem(this.permissionsKey);

    this.permissions = [];
  }

  logout(): void {
    const refreshToken = this.getRefreshToken();

    if (!refreshToken) {
      this.clearSession();
      void this.router.navigate(['/login']);
      return;
    }

    this.http
      .post<void>(`${this.apiUrl}/logout`, { refreshToken })
      .pipe(
        catchError(() => of(undefined)),
        finalize(() => {
          this.clearSession();
          void this.router.navigate(['/login']);
        }),
      )
      .subscribe();
  }
}
