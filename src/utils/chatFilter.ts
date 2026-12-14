// Profanity filter & short table bubble formatter for in-game chat

const BAD_STEMS = [
  'puta',
  'puto',
  'putita',
  'putito',
  'mierda',
  'carajo',
  'cojudo',
  'cojuda',
  'huevon',
  'huevona',
  'webon',
  'weon',
  'weona',
  'imbecil',
  'idiota',
  'estupido',
  'estupida',
  'tarado',
  'tarada',
  'baboso',
  'babosa',
  'pendejo',
  'pendeja',
  'cabron',
  'cabrona',
  'culero',
  'culera',
  'maricon',
  'marica',
  'malparido',
  'malparida',
  'gonorrea',
  'concha',
  'conchetumare',
  'conchatumadre',
  'ctm',
  'ptm',
  'hdp',
  'verga',
  'pinga',
  'chucha',
  'pinche',
  'chinga',
  'chingada',
  'zorra',
  'perra',
  'bastardo',
  'bastarda',
  'fuck',
  'fucking',
  'shit',
  'bitch',
  'asshole',
  'dick',
  'cunt',
  'retard',
  'nigger',
  'faggot',
];

function normalizeToken(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/4/g, 'a')
    .replace(/3/g, 'e')
    .replace(/1/g, 'i')
    .replace(/0/g, 'o')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's')
    .replace(/[^a-z]/g, '');
}

function isBadWord(token: string): boolean {
  const norm = normalizeToken(token);
  if (!norm || norm.length < 3) return false;
  for (const stem of BAD_STEMS) {
    if (norm === stem) return true;
    if (stem.length >= 4 && (norm.startsWith(stem) || norm.endsWith(stem))) {
      return true;
    }
  }
  return false;
}

export function maskProfanity(input: string): string {
  const cleaned = input.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';

  return cleaned
    .split(/(\s+)/)
    .map((segment) => {
      if (/^\s+$/.test(segment)) return segment;
      // Preserve leading/trailing punctuation while checking inner word
      const match = segment.match(/^([^a-zA-Z0-9áéíóúüñÁÉÍÓÚÜÑ@$]*)(.+?)([^a-zA-Z0-9áéíóúüñÁÉÍÓÚÜÑ@$]*)$/);
      if (!match) return segment;
      const [, prefix, core, suffix] = match;
      if (isBadWord(core)) {
        const stars = '*'.repeat(Math.max(3, Math.min(8, core.length)));
        return `${prefix}${stars}${suffix}`;
      }
      return segment;
    })
    .join('');
}

export function formatTableBubbleText(input: string, maxWords = 4, maxChars = 24): string {
  const safe = maskProfanity(input);
  if (!safe) return '';
  const words = safe.split(' ');
  const tooManyWords = words.length > maxWords;
  let snippet = words.slice(0, maxWords).join(' ');
  let truncated = tooManyWords;

  if (snippet.length > maxChars) {
    snippet = snippet.slice(0, maxChars).trimEnd();
    truncated = true;
  }

  return truncated ? `${snippet}…` : snippet;
}
