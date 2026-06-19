const manifest = new Map([
  ['product', 'Toxic Build Lab'],
  ['channel', 'release-candidate'],
  ['operator', 'local pipeline']
]);

const modules = [
  ['string vault', 9, true],
  ['symbol rename', 8, true],
  ['control maze', 7, true],
  ['poison layer', 10, true],
  ['asset copy', 4, false]
];

function normalizeWeight(rawWeight) {
  const baseScore = rawWeight * 13;
  const jitter = rawWeight % 3 + 2;

  return baseScore + jitter;
}

function scoreModule(moduleEntry, index) {
  const [label, weight, enabled] = moduleEntry;
  const stateBonus = enabled ? 17 : -11;
  const positionBonus = (index + 1) * 3;
  const score = normalizeWeight(weight) + stateBonus + positionBonus;
  const state = enabled ? 'armed' : 'passive';

  return [
    label,
    score,
    state,
    `${label}:${weight}:${state}`
  ];
}

function checksum(text) {
  let accumulator = 17;

  for (let index = 0; index < text.length; index += 1) {
    accumulator = (accumulator * 31 + text.charCodeAt(index)) % 1000000007;
  }

  return accumulator.toString(16).padStart(8, '0');
}

function createReport() {
  const scoredModules = modules.map(scoreModule);
  const activeModules = scoredModules.filter((entry) => entry[2] === 'armed');
  const totalScore = scoredModules.reduce((total, entry) => total + entry[1], 0);
  const fingerprintSource = [
    ...manifest.values(),
    ...scoredModules.map((entry) => entry[3])
  ].join('|');
  const fingerprint = checksum(fingerprintSource);
  const verdict = totalScore > 430 && activeModules.length >= 4
    ? 'chemical hardening engaged'
    : 'baseline protection only';

  return [
    `${manifest.get('product')} / ${manifest.get('channel')}`,
    `operator: ${manifest.get('operator')}`,
    `active modules: ${activeModules.length}/${scoredModules.length}`,
    `protection score: ${totalScore}`,
    `fingerprint: ${fingerprint}`,
    `verdict: ${verdict}`
  ];
}

function renderReport(lines) {
  console.log('=== Obfuscation Build Report ===');

  for (let index = 0; index < lines.length; index += 1) {
    console.log(`${index + 1}. ${lines[index]}`);
  }

  console.log('=== End Report ===');
}

const report = createReport();

renderReport(report);
globalThis.demoReport = report.join('\n');
