import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpClient,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  Observable,
  catchError,
  finalize,
  map,
  shareReplay,
  switchMap,
  tap,
  throwError,
} from 'rxjs';

import { environment } from '../../../environments/environment';

interface RefreshResponse {
  token: string;
  tokenType: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresIn: number;
}

let refreshRequest$: Observable<string> | null = null;

const TOKEN_KEY = 'fiberdesk_token';
const REFRESH_TOKEN_KEY = 'fiberdesk_refresh_token';

function clearSession(): void {
  if (typeof localStorage === 'undefined') {
    return;
  }

  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem('fiberdesk_user');
  localStorage.removeItem('fiberdesk_permissions');
}

function refreshAccessToken(
  http: HttpClient,
  refreshToken: string,
): Observable<string> {
  if (!refreshRequest$) {
    refreshRequest$ = http
      .post<RefreshResponse>(
        `${environment.apiUrl}/auth/refresh`,
        { refreshToken },
      )
      .pipe(
        tap((response) => {
          localStorage.setItem(TOKEN_KEY, response.token);
          localStorage.setItem(
            REFRESH_TOKEN_KEY,
            response.refreshToken,
          );
        }),
        map((response) => response.token),
        catchError((error) => {
          clearSession();
          return throwError(() => error);
        }),
        finalize(() => {
          refreshRequest$ = null;
        }),
        shareReplay(1),
      );
  }

  return refreshRequest$;
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const http = inject(HttpClient);
  const router = inject(Router);

  const isApiRequest =
    req.url.startsWith(environment.apiUrl) ||
    req.url.startsWith('/api/');

  const isAuthEndpoint = [
    '/auth/login',
    '/auth/refresh',
    '/auth/logout',
  ].some((endpoint) => req.url.includes(endpoint));

  if (!isApiRequest) {
    return next(req);
  }

  const token =
    typeof localStorage !== 'undefined'
      ? localStorage.getItem(TOKEN_KEY)
      : null;

  const authReq =
    token && !isAuthEndpoint
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
          },
        })
      : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (
        !(error instanceof HttpErrorResponse) ||
        error.status !== 401 ||
        isAuthEndpoint
      ) {
        return throwError(() => error);
      }

      const currentToken = localStorage.getItem(TOKEN_KEY);

      // Otra petición ya ha renovado el token.
      if (token && currentToken && token !== currentToken) {
        return next(
          req.clone({
            setHeaders: {
              Authorization: `Bearer ${currentToken}`,
            },
          }),
        );
      }

      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);

      if (!refreshToken) {
        clearSession();
        router.navigateByUrl('/login');
        return throwError(() => error);
      }

      return refreshAccessToken(http, refreshToken).pipe(
        switchMap((newToken) =>
          next(
            req.clone({
              setHeaders: {
                Authorization: `Bearer ${newToken}`,
              },
            }),
          ),
        ),
        catchError((refreshError) => {
          clearSession();
          router.navigateByUrl('/login');
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};
