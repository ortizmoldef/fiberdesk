import { UserRole } from './user.model';

export type Permission =
  | 'dashboard.view'
  | 'clients.view'
  | 'clients.create'
  | 'clients.update'
  | 'clients.delete'
  | 'installations.view'
  | 'installations.create'
  | 'installations.update'
  | 'installations.delete'
  | 'technicians.view'
  | 'technicians.create'
  | 'technicians.update'
  | 'technicians.delete'
  | 'incidents.view'
  | 'incidents.create'
  | 'incidents.update'
  | 'incidents.delete'
  | 'users.view'
  | 'users.create'
  | 'users.update'
  | 'users.delete'
  | 'settings.view'
  | 'settings.manage'
  | 'audit.view';

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  admin: [
    'dashboard.view',
    'clients.view',
    'clients.create',
    'clients.update',
    'clients.delete',
    'installations.view',
    'installations.create',
    'installations.update',
    'installations.delete',
    'technicians.view',
    'technicians.create',
    'technicians.update',
    'technicians.delete',
    'incidents.view',
    'incidents.create',
    'incidents.update',
    'incidents.delete',
    'users.view',
    'users.create',
    'users.update',
    'users.delete',
    'settings.view',
    'settings.manage',
    'audit.view',
  ],

  technician: [
    'dashboard.view',
    'installations.view',
    'incidents.view',
    'incidents.update',
    'settings.view',
  ],

  supervisor: [
    'dashboard.view',
    'clients.view',
    'installations.view',
    'technicians.view',
    'incidents.view',
    'settings.view',
  ],
};
