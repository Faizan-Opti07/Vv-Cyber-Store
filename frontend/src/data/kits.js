// Ready-made starter kits. A kit is just a list of product ids, so prices and stock always come from the catalogue.
export const KITS = [
  {
    id: 'soc',
    name: 'Home SOC Starter',
    level: 'Beginner',
    pitch: 'Watch your own network and spot trouble as it happens.',
    products: [7, 9, 15],
    steps: ['Mirror your traffic with the lab switch', 'Let the sensor kit watch for alerts', 'Look up your response in the manual'],
  },
  {
    id: 'malware',
    name: 'Malware Lab',
    level: 'Intermediate',
    pitch: 'Take suspicious files apart without risking your own machine.',
    products: [16, 1, 11],
    steps: ['Build the isolated lab from the guide', 'Triage samples on the write-blocked stick', 'Keep your reports on the encrypted drive'],
  },
  {
    id: 'privacy',
    name: 'Everyday Privacy',
    level: 'Beginner',
    pitch: 'Lock down your accounts, phone and laptop in one evening.',
    products: [6, 10, 12, 13],
    steps: ['Protect your logins with the security key', 'Charge safely in public places', 'Cover your cameras and shield your phone'],
  },
];
