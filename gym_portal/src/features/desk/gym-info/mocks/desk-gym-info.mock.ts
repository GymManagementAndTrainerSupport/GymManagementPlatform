// ⚠️ DEVELOPMENT MOCK DATA — strictly for local development and demonstration while
// backend Receptionist Gym & Branch Information endpoints are not yet implemented in gym_services.
// Never imported directly by UI components; consumed only via desk-gym-info.service.ts.
import type { DeskGymInformationData } from '../types/desk-gym-info.types';

export function createMockDeskGymInformationDataset(
  options: {
    receptionistId?: string;
    receptionistName?: string;
    gymId?: string;
    gymName?: string;
    branchId?: string;
    referenceDate?: Date;
  } = {}
): DeskGymInformationData {
  const now = options.referenceDate ?? new Date();
  const gymId = options.gymId ?? 'mock-gym-a';
  const receptionistId = options.receptionistId ?? 'demo-user-receptionist';
  const receptionistName = options.receptionistName ?? 'Hana Receptionist';
  const isSecondaryGym = gymId === 'mock-gym-b';

  if (isSecondaryGym) {
    return {
      generatedAt: now.toISOString(),
      receptionist: {
        id: receptionistId,
        fullName: receptionistName,
        branchId: 'branch-b-piassa',
        branchName: 'Piassa Branch',
      },
      gym: {
        id: gymId,
        name: options.gymName ?? 'Sample Gym B',
        logoUrl: null,
        logoAlt: 'Sample Gym B emblem',
        description:
          'Weightlifting and conditioning club serving the Piassa area with structured strength programs.',
        phone: '+251 11 155 3200',
        email: 'contact@samplegymb.example',
        websiteUrl: null,
        websiteLabel: null,
        address: 'Churchill Road, Arada Sub-City, Addis Ababa',
        status: 'ACTIVE',
      },
      branch: {
        id: 'branch-b-piassa',
        gymId,
        name: 'Piassa Branch',
        address: '2nd Floor, Piassa Plaza, Churchill Road',
        locationLabel: 'Arada Sub-City, Addis Ababa',
        phone: '+251 11 155 3210',
        email: 'piassa@samplegymb.example',
        status: 'ACTIVE',
        openingHours: {
          timeZone: 'Africa/Addis_Ababa',
          weekly: {
            mon: [
              { open: '06:00', close: '10:00' },
              { open: '16:00', close: '21:00' },
            ],
            tue: [
              { open: '06:00', close: '10:00' },
              { open: '16:00', close: '21:00' },
            ],
            wed: [
              { open: '06:00', close: '10:00' },
              { open: '16:00', close: '21:00' },
            ],
            thu: [
              { open: '06:00', close: '10:00' },
              { open: '16:00', close: '21:00' },
            ],
            fri: [
              { open: '06:00', close: '10:00' },
              { open: '16:00', close: '21:00' },
            ],
            sat: [{ open: '08:00', close: '13:00' }],
            sun: [],
          },
        },
        facilities: ['Barbells & racks', 'Kettlebells', 'Rowing machines', 'Changing lockers'],
        services: ['Personal training', 'Technique coaching'],
        specialHours: [],
      },
      contacts: {
        gymManagement: {
          id: 'cnt-b-mgmt',
          roleLabel: 'Gym Management',
          name: 'Tadesse Hailu',
          phone: '+251 11 155 3201',
          email: 'management@samplegymb.example',
        },
        branchManager: {
          id: 'cnt-b-branch',
          roleLabel: 'Branch Manager',
          name: 'Kidist Kebede',
          phone: '+251 11 155 3212',
          email: 'piassa.manager@samplegymb.example',
        },
        emergency: {
          id: 'cnt-b-emerg',
          roleLabel: 'Emergency & Building Security',
          name: 'Piassa Plaza Security Desk',
          phone: '+251 911 404 911',
          email: null,
          note: 'Available during building operating hours.',
        },
      },
      source: 'mock',
    };
  }

  const assignedToKazanchis = options.branchId === 'branch-a-kazanchis';

  const branch: DeskGymInformationData['branch'] = assignedToKazanchis
    ? {
        id: 'branch-a-kazanchis',
        gymId,
        name: 'Kazanchis Branch',
        address: 'Ground & Mezzanine Floor, Kazanchis Business Center',
        locationLabel: 'Kirkos Sub-City, Addis Ababa',
        phone: '+251 11 550 8820',
        email: 'kazanchis@samplegyma.example',
        status: 'ACTIVE',
        openingHours: {
          timeZone: 'Africa/Addis_Ababa',
          weekly: {
            mon: [{ open: '06:30', close: '21:30' }],
            tue: [{ open: '06:30', close: '21:30' }],
            wed: [{ open: '06:30', close: '21:30' }],
            thu: [{ open: '06:30', close: '21:30' }],
            fri: [{ open: '06:30', close: '21:30' }],
            sat: [{ open: '07:30', close: '19:30' }],
            sun: [],
          },
        },
        facilities: [
          'Free-weight & dumbbell zone',
          'Functional turf track',
          'Cardio rowers & bikes',
          'Lockers & showers',
        ],
        services: ['Personal training', 'Group conditioning', 'Mobility sessions'],
        specialHours: [],
      }
    : {
        id: 'branch-a-bole',
        gymId,
        name: 'Bole Main Branch',
        address: 'Cameroon Street, Near Edna Mall, Bole',
        locationLabel: 'Bole Sub-City, Addis Ababa',
        phone: '+251 11 662 4410',
        email: 'bole@samplegyma.example',
        status: 'ACTIVE',
        openingHours: {
          timeZone: 'Africa/Addis_Ababa',
          weekly: {
            mon: [{ open: '06:00', close: '22:00' }],
            tue: [{ open: '06:00', close: '22:00' }],
            wed: [{ open: '06:00', close: '22:00' }],
            thu: [{ open: '06:00', close: '22:00' }],
            fri: [{ open: '06:00', close: '22:00' }],
            sat: [{ open: '07:00', close: '20:00' }],
            sun: [],
          },
        },
        facilities: [
          'Power racks & Olympic platforms',
          'Dumbbell & cable machines',
          'Treadmills & rowing bay',
          'Lockers, showers & stretching zone',
        ],
        services: ['Personal training', 'Group classes', 'Body composition assessment'],
        specialHours: [
          {
            id: 'sh-a-1',
            title: 'Public Holiday Adjusted Hours',
            dateLabel: '7 Jan',
            kind: 'SPECIAL_HOURS',
            hoursLabel: '08:00 – 15:00',
            note: 'Open-floor training only; evening group classes paused.',
          },
          {
            id: 'sh-a-2',
            title: 'Scheduled Cardio Bay Maintenance',
            dateLabel: '14 Jan',
            kind: 'TEMPORARY_CLOSURE',
            hoursLabel: 'Closed 13:00 – 16:00',
            note: 'Temporary afternoon closure for electrical inspection.',
          },
        ],
      };

  return {
    generatedAt: now.toISOString(),
    receptionist: {
      id: receptionistId,
      fullName: receptionistName,
      branchId: branch.id,
      branchName: branch.name,
    },
    gym: {
      id: gymId,
      name: options.gymName ?? 'Sample Gym A',
      logoUrl: '/images/mock/gym-sites/logo-a.svg',
      logoAlt: 'Sample Gym A logo',
      description:
        'Strength, conditioning, and guided coaching gym operating across Bole and Kazanchis.',
      phone: '+251 11 662 4400',
      email: 'info@samplegyma.example',
      websiteUrl: '/sites/sample-gym-a',
      websiteLabel: 'sample-gym-a',
      address: 'Cameroon Street, Bole Sub-City, Addis Ababa',
      status: 'ACTIVE',
    },
    branch,
    contacts: {
      gymManagement: {
        id: 'cnt-a-mgmt',
        roleLabel: 'Gym Management',
        name: 'Dawit Bekele',
        phone: '+251 11 662 4401',
        email: 'management@samplegyma.example',
      },
      branchManager: {
        id: 'cnt-a-branch',
        roleLabel: `${branch.name} Manager`,
        name: assignedToKazanchis ? 'Tigist Assefa' : 'Selamawit Bekele',
        phone: assignedToKazanchis ? '+251 11 550 8822' : '+251 11 662 4412',
        email: assignedToKazanchis
          ? 'kazanchis.mgr@samplegyma.example'
          : 'bole.mgr@samplegyma.example',
      },
      emergency: {
        id: 'cnt-a-emerg',
        roleLabel: 'Emergency & First Aid Desk',
        name: 'On-Site Security & Medical Line',
        phone: '+251 911 220 911',
        email: null,
        note: 'Call immediately for member medical incidents or building emergencies.',
      },
    },
    source: 'mock',
  };
}
