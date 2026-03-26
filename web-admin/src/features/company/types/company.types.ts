export interface Company {
  id: string;
  razonSocial: string;
  rut: string;
  direccion?: string;
  telefonoCorporativo?: string;
  correoElectronico?: string;
  sitioWeb?: string;
  tipoEmpresa?: string;
  actividadEconomica?: string;
  estado?: 'active' | 'inactive';
  createdAt?: Date;
  updatedAt?: Date;
}

export interface UpdateCompanyDTO {
  razonSocial?: string;
  direccion?: string;
  telefonoCorporativo?: string;
  correoElectronico?: string;
  sitioWeb?: string;
  tipoEmpresa?: string;
  actividadEconomica?: string;
}
