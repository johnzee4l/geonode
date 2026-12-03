import type { User } from '@/types/domain';

export const SEEDED_ACCESS_PHRASE = 'Marinduque2026!';

export const USERS: User[] = [
  {
    id: 'u-admin',
    name: 'Josefina R. Salcedo',
    email: 'josefina.salcedo@denr.gov.ph',
    role: 'admin',
    flags: ['analyst', 'fieldValidator', 'projectManager'],
    office: 'Office of the PENR Officer, Marinduque',
    language: 'en',
    active: true,
  },
  {
    id: 'u-analyst',
    name: 'Marisol D. Revilla',
    email: 'marisol.revilla@denr.gov.ph',
    role: 'denr',
    flags: ['analyst'],
    office: 'Environmental Analysis Section, PENRO Marinduque',
    language: 'en',
    active: true,
  },
  {
    id: 'u-gis',
    name: 'Paolo M. Natividad',
    email: 'paolo.natividad@denr.gov.ph',
    role: 'denr',
    flags: ['analyst'],
    office: 'Geospatial Unit, PENRO Marinduque',
    language: 'en',
    active: true,
  },
  {
    id: 'u-validator',
    name: 'Rodel B. Manguera',
    email: 'rodel.manguera@denr.gov.ph',
    role: 'denr',
    flags: ['fieldValidator'],
    office: 'Protected Area Management and Biodiversity Section',
    language: 'en',
    active: true,
  },
  {
    id: 'u-project',
    name: 'Engr. Aileen T. Fabregas',
    email: 'aileen.fabregas@denr.gov.ph',
    role: 'denr',
    flags: ['projectManager'],
    office: 'Project Monitoring Unit, PENRO Marinduque',
    language: 'en',
    active: true,
  },
  {
    id: 'u-project-2',
    name: 'Dennis O. Malabanan',
    email: 'dennis.malabanan@denr.gov.ph',
    role: 'denr',
    flags: ['fieldValidator', 'projectManager'],
    office: 'Community Environment and Natural Resources Office, Boac',
    language: 'tl',
    active: true,
  },
];

export const OFFICES = [
  'Office of the PENR Officer, Marinduque',
  'Environmental Analysis Section, PENRO Marinduque',
  'Geospatial Unit, PENRO Marinduque',
  'Protected Area Management and Biodiversity Section',
  'Project Monitoring Unit, PENRO Marinduque',
  'Community Environment and Natural Resources Office, Boac',
];
