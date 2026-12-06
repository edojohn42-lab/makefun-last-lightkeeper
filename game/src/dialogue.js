// Every spoken line in the game, and the gull's memory: the lines the gull gives depend on
// what the player has already done, so a gift given earlier changes what it says later.
// The gull never repeats its first-meeting wariness once it has been fed, and once it has
// fetched the key it speaks as an old friend. Lines are { speaker, text, memory } — memory
// marks a line the gull only says because it remembers the player.

export const DIALOGUE_LINE = 'YOU REMEMBER THE SARDINES, OLD FRIEND.';

/** The keeper's opening line, spoken when the game begins. */
export const OPENING_LINES = [
  { speaker: 'KEEPER', text: 'The lamp is cold. The mail ship comes tonight, and without the light she will miss the rocks.' },
  { speaker: 'KEEPER', text: 'The logbook knows what I have lost. The gull knows where it went. Talk to them both.' },
];

/** What the gull says the first time the keeper approaches it, before any gift. */
export const GULL_WARY_LINES = [
  { speaker: 'GULL', text: 'Kree! The gull eyes you sideways, one yellow eye fixed on your coat pocket.' },
  { speaker: 'KEEPER', text: 'She remembers the winter I forgot her. Gulls do not forget a kindness — or a slight.' },
];

/** The moment the sardines are offered: the line the whole game turns on. */
export const GULL_FED_LINES = [
  { speaker: 'GULL', text: DIALOGUE_LINE, memory: true },
  { speaker: 'KEEPER', text: 'There she goes — off to the old nest. She always pays a kindness back. Always.' },
];

/** After the gift, before the key is fetched: the gull speaks as a friend. */
export const GULL_FRIEND_LINES = [
  { speaker: 'GULL', text: 'Kree-kree! She circles the railing, bright-eyed, waiting to be useful.', memory: true },
  { speaker: 'KEEPER', text: 'She remembers the sardines. A gull that trusts you will carry the whole sky for you.' },
];

/** After the key is fetched and taken: the gull is loyal for the rest of the night. */
export const GULL_LOYAL_LINES = [
  { speaker: 'GULL', text: 'Kree! She settles on your shoulder, warm as a coal, and watches the lamp with you.', memory: true },
  { speaker: 'KEEPER', text: 'Old friend. When the light burns again, half of it will be yours.' },
];

/** The gull's cry as it flies off to fetch the key. */
export const GULL_FETCH_LINES = [
  { speaker: 'GULL', text: 'KREEE! She dives from the rail and is gone over the dark water — then back, something brass in her beak.', memory: true },
];

export const LAMP_COLD_LINES = [
  { speaker: 'KEEPER', text: 'Cold glass, cold wick. A lamp without oil is only a very expensive window.' },
  { speaker: 'KEEPER', text: 'The oil is in the stores hatch, down in the floor. It is locked — and the key is missing.' },
];

export const LAMP_OIL_LINES = [
  { speaker: 'KEEPER', text: 'Oil in the lamp, wick trimmed. One spark, and the whole coast wakes up.' },
];

export const HATCH_LOCKED_LINES = [
  { speaker: 'KEEPER', text: 'Locked fast. The brass key hung on the rail peg — until the gull took a fancy to it.' },
  { speaker: 'KEEPER', text: 'She hides shiny things in the old nest, out on the gallery. She will trade it for sardines. Gulls always trade.' },
];

export const HATCH_OPEN_LINES = [
  { speaker: 'KEEPER', text: 'The wheel turns! There — the oil can, where I left it last autumn. Take it, and the lamp can burn.' },
];

export const KEY_TAKEN_LINES = [
  { speaker: 'KEEPER', text: 'The brass key, warm from her beak. She remembers — and now she has paid me back in full.' },
];

export const OIL_TAKEN_LINES = [
  { speaker: 'KEEPER', text: 'Heavy, and it sloshes. Enough oil to burn till dawn and past it.' },
];

export const ENDING_LINES = [
  { speaker: 'KEEPER', text: 'THE LIGHT IS LIT. Out there, the mail ship turns toward us — safe passage, safe harbour.' },
  { speaker: 'GULL', text: 'Kree! The gull remembers. And so, tonight, does the whole coast.', memory: true },
];

/** The ship's logbook, read in full when the keeper opens it. Its last entry changes once the gull has been fed. */
export function logbookText(state) {
  const lines = [
    "SHIP'S LOG — LIGHTHOUSE OF THE LAST KEEPER",
    '',
    '12th — Wind from the east. The lamp burned all night. The mail ship passed close and sounded her horn twice.',
    '',
    '13th — The lamp is out. The oil ran dry at dawn and the stores hatch will not open: the brass key is gone from its peg.',
    '',
    '14th — I saw the gull carry something brass toward the old nest on the gallery. She likes shiny things. She also likes sardines.',
  ];
  if (state.fedGull) {
    lines.push('');
    lines.push('Tonight — I gave her sardines, and she remembered me. She is fetching the key now. A gull never forgets a kindness.');
  }
  if (state.lampLit) {
    lines.push('');
    lines.push('Tonight, later — THE LIGHT BURNS AGAIN. The mail ship is safe. The gull sleeps on my shoulder.');
  }
  return lines;
}
