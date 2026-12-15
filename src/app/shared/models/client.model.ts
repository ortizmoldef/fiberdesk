export type ClientStatus = 'ACTIVE' | 'INACTIVE';

export interface Client {
  id: number;
  companyId: number;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  plan: string | null;
  status: ClientStatus;
  installationDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateClientRequest {
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  plan: string | null;
  installationDate: string | null;
}

export interface UpdateClientRequest {
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  plan: string;
  installationDate: string | null;
}

export interface ClientStatistics {
  total: number;
  active: number;
  pending: number;
  suspended: number;
  deleted: number;
  activePercentage: number;
}
