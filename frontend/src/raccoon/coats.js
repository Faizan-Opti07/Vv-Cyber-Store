// Fur colours. fur = main coat, dark = mask, paws and tail rings, light = muzzle, brows and belly.
export const COATS = [
  { id: 'classic', label: 'Trash Panda', fur: '#8d93a1', dark: '#2b2e38', light: '#f3f1ea' },
  { id: 'midnight', label: 'Night Shift', fur: '#4a4f78', dark: '#171933', light: '#c9d2ff' },
  { id: 'ember', label: 'Red Panda', fur: '#d9652b', dark: '#4a1c12', light: '#ffe9d2' },
  { id: 'ice', label: 'Ice Cyber', fur: '#7fd0e8', dark: '#12405a', light: '#f2fdff' },
  { id: 'honey', label: 'Honeypot', fur: '#dba94a', dark: '#4d3210', light: '#fff4d6' },
  { id: 'ghost', label: 'Ghost Wire', fur: '#dfe1ec', dark: '#6b6f8c', light: '#ffffff' },
];

export const DEFAULT_PREFS = { enabled: true, coat: 'classic', accent: '#d7ff3f', roam: 'floor' };

export const coatVars = (id, accent) => {
  const coat = COATS.find((c) => c.id === id) || COATS[0];
  return { '--fur': coat.fur, '--fur-dark': coat.dark, '--fur-light': coat.light, '--gear': accent };
};
