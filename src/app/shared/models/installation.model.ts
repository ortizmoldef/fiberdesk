export type InstallationStatus =
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface Installation {
  id: number;
  clientId: number;
  technicianId: number | null;
  clientName: string;
  address: string;
  technician: string;
  date: string;
  status: InstallationStatus;
  plan: string;
  notes: string | null;
}

export interface InstallationResource {
  id: number;
  companyId: number;
  clientId: number;
  technicianId: number | null;
  address: string;
  plan: string;
  scheduledAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  status: InstallationStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateInstallationRequest {
  clientId: number;
  technicianId: number | null;
  address: string;
  plan: string;
  scheduledAt: string | null;
  notes: string | null;
}

export interface UpdateInstallationRequest
  extends CreateInstallationRequest {
  status: InstallationStatus;
}

export interface InstallationStatistics {
  total: number;
  scheduled: number;
  inProgress: number;
  completed: number;
  cancelled: number;
  deleted: number;
  completionPercentage: number;
}