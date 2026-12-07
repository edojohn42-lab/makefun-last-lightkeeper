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

/* ---- Night 2: "The Storm Glass" -----------------------------------------------
 * Storm sets, in chain order. `memory: true` marks lines the gull only says because
 * she remembers Night 1 — nights.js records those into state.memoryLines. */

export const N2_OPENING_LINES = [
  { speaker: 'KEEPER', text: 'Night two, and the sky has teeth. The storm is coming straight at the tower.' },
  { speaker: 'KEEPER', text: 'Something is wrong with the light — it stuttered at dusk. Check the Great Lamp first.' },
];

export const N2_LENS_CRACKED_LINES = [
  { speaker: 'KEEPER', text: 'A crack, clean across the Fresnel lens. In this storm a cracked lens throws the beam everywhere and nowhere.' },
  { speaker: 'KEEPER', text: 'There is a spare lens in the stair shelf — if the old shelf still holds it. FIND THE SPARE LENS.' },
];

export const N2_LENS_REMINDER_LINES = [
  { speaker: 'KEEPER', text: 'Cracked clean through. The spare lens is in the stair shelf — down the gallery stairs.' },
];

export const N2_LENS_SWAP_LINES = [
  { speaker: 'KEEPER', text: 'Old lens out, spare lens in — steady hands, old man, the lightning is counting your fingers.' },
  { speaker: 'GULL', text: 'KREE! The gull screams at the thunder and presses herself flat against the warm glass.', memory: true },
  { speaker: 'KEEPER', text: 'There. True glass again. Now the broken gallery window, before the rain gets in.' },
];

export const N2_SHELF_LOCKED_LINES = [
  { speaker: 'KEEPER', text: 'Locked. The little brass shelf-key is not on its hook.' },
  { speaker: 'KEEPER', text: 'The folded note will know. Or the gull will — she collects brass the way storms collect ships.' },
];

export const N2_NOTE_LINES = [
  { speaker: 'KEEPER', text: '"Note to self: the shelf-key hangs in the gull\'s old nest, on the gallery rail. She took a fancy to it. Of course she did."' },
];

export const N2_BELL_LINES = [
  { speaker: 'KEEPER', text: 'The bell rope. One pull for a ship in trouble, two for the keeper himself. Not tonight — not yet.' },
];

export const N2_NEST_GIFT_LINES = [
  { speaker: 'GULL', text: 'YOU REMEMBER THE SARDINES, OLD FRIEND. SO DO I. TAKE THE SHINY — YOU NEED IT MORE THAN THE NEST DOES.', memory: true },
  { speaker: 'KEEPER', text: 'The shelf-key, out of her nest, freely given. Sardines repaid, with interest.' },
];

export const N2_NEST_EMPTY_LINES = [
  { speaker: 'KEEPER', text: 'The old nest — twigs, string, one bottle cap. No key offered, not to a stranger.' },
  { speaker: 'KEEPER', text: 'She trades, though. Gulls always trade. A fresh fish from the cottage pot might open negotiations.' },
];

export const N2_NEST_TRADE_LINES = [
  { speaker: 'GULL', text: 'Kree-kree! A whole fish for a little brass? DONE. The gull drops the shelf-key at your feet.', memory: true },
  { speaker: 'KEEPER', text: 'Fair trade. She eats like a queen; I get my key. Trust, bought honestly, is still trust.' },
];

export const N2_FISH_TAKEN_LINES = [
  { speaker: 'KEEPER', text: 'One good fish from the pot, still cold from the shore. Gull currency, if ever there was.' },
];

export const N2_SHELF_UNLOCK_LINES = [
  { speaker: 'KEEPER', text: 'The little key turns. Inside, wrapped in oilcloth — the spare lens, bright as the day it was ground.' },
];

export const N2_LENS_TAKEN_LINES = [
  { speaker: 'KEEPER', text: 'The spare lens, heavy and perfect. Carry it like a newborn, old man — up to the lamp room.' },
];

export const N2_CHEST_NAILS_LINES = [
  { speaker: 'KEEPER', text: 'The tool chest: hammer, twine — and a fistful of good iron nails. These will hold a patch against any wind.' },
];

export const N2_CLOTH_TAKEN_LINES = [
  { speaker: 'KEEPER', text: 'Sail cloth, coiled by the rail where the last keeper left it. Tough as old boots and twice as honest.' },
];

export const N2_WINDOW_NEED_LINES = [
  { speaker: 'KEEPER', text: 'The gallery window is stove in — rain driving straight through. It wants sail cloth and nails, nothing less.' },
];

export const N2_WINDOW_PATCHED_LINES = [
  { speaker: 'KEEPER', text: 'Cloth stretched, nails driven home. The patch drums in the wind but it HOLDS. The tower is tight again.' },
];

export const N2_TELESCOPE_LINES = [
  { speaker: 'KEEPER', text: 'Through the brass telescope: white water on the rocks, and far out, a ship\'s light — rising, falling, holding on.' },
  { speaker: 'KEEPER', text: 'She is out there depending on this tower. Everything tonight is for her.' },
];

export const N2_RAIL_LINES = [
  { speaker: 'KEEPER', text: 'Rust on the rail, salt on everything. Twenty years this balcony has held me up over the sea. It can hold one more night.' },
];

export const N2_PHOTO_LINES = [
  { speaker: 'KEEPER', text: 'The old photo: this tower, forty years gone, and a keeper with my face and younger eyes. My father, keeping the same light.' },
];

export const N2_AID_LINES = [
  { speaker: 'KEEPER', text: 'The first-aid kit — bandages, salve, a needle already threaded. Best kept ready. Storms write their names on people.' },
];

export const N2_STORM_LIGHT_LINES = [
  { speaker: 'KEEPER', text: 'Oil, wick, spark — in the middle of the worst storm of the year. BURN, old friend. BURN.' },
];

export const N2_ENDING_LINES = [
  { speaker: 'GULL', text: 'Kree… The gull shakes the storm off her feathers and settles INSIDE, by the warm lamp, where she has decided she lives now.', memory: true },
  { speaker: 'KEEPER', text: 'THE LIGHT BURNS IN THE STORM. Out there the ship turns toward us. Two keepers on watch tonight — one of us feathered.' },
];

/** Logbook entries Night 2 writes as its events happen (ids live in state.logEntries). */
export const N2_LOG_ENTRIES = {
  lens: 'Night 2 — The storm cracked the Fresnel lens clean across. A cracked lens in a storm is a lie told to ships.',
  swap: 'Night 2, later — Spare lens fitted by lamplight and lightning. The beam runs true again.',
  patch: 'Night 2, later — Gallery window patched with sail cloth and good iron nails. The tower is tight against the rain.',
  storm: 'Night 2, last — THE LIGHT BURNED THROUGH THE STORM. The gull shelters inside now. She has moved in, I think.',
  captain: 'Night 2 — THE CAPTAIN’S WARNING. Hale of the mail packet Petrel rowed ashore ahead of the storm: the worst blow of the year is coming, and his ship sails down this beam tonight or onto the rocks. Light early; keep her burning through the peak.',
};

/* ---- Night 2: the mail-ship captain --------------------------------------------
 * Captain Hale of the mail packet Petrel rows ashore at the gallery ahead of the
 * storm. His scene is a visit, not an errand: he gates nothing, changes no flag
 * but his own, and his warning is why the keeper double-checks the lamp before
 * the storm peaks. The middle of the scene reads the tower's state — cracked
 * lens, broken window, or both mended — and answers what it finds. */

export const N2_CAPTAIN_OPEN_LINES = [
  { speaker: 'CAPTAIN', text: 'You will be the keeper, then. Hale — captain of the mail packet Petrel, at your service. I rowed in ahead of the weather, while the rowing was still possible.' },
  { speaker: 'KEEPER', text: 'A captain ashore in a rising storm is either lost or worried, Captain Hale.' },
  { speaker: 'CAPTAIN', text: 'Worried — and I do not mind saying it to the man whose light I steer by.' },
];

/** The captain's report when the lens is still cracked. */
export const N2_CAPTAIN_LENS_LINES = [
  { speaker: 'CAPTAIN', text: 'I glassed your tower on the way in. Your beam stutters, keeper — throws wide, then thin. Cracked glass, if I know the look of it. In tonight’s blow, a beam like that is a rumour, not a road.' },
  { speaker: 'KEEPER', text: 'The lens is cracked clean across. There is a spare in the stair shelf — I am fetching it now.' },
  { speaker: 'CAPTAIN', text: 'Then fetch it like the ship depends on it. She does. I do.' },
];

/** The captain's report when the lens is fitted but the window is still broken. */
export const N2_CAPTAIN_WINDOW_LINES = [
  { speaker: 'CAPTAIN', text: 'I glassed your tower on the way in — the beam runs true again, whatever you have done up there. Good. But I saw daylight through your gallery glass where no daylight should be.' },
  { speaker: 'KEEPER', text: 'The storm stove the window in. Sail cloth and nails will patch it before the rain gets at the works.' },
  { speaker: 'CAPTAIN', text: 'Patch it tight, then. A tower full of rain is a lighthouse the way a sieve is a bucket.' },
];

/** The captain's report when the tower is already mended, lens and window both. */
export const N2_CAPTAIN_READY_LINES = [
  { speaker: 'CAPTAIN', text: 'I glassed your tower on the way in. Beam true, glass whole — you have been busy, keeper, and it shows from the water.' },
  { speaker: 'KEEPER', text: 'Spare lens fitted, window patched. She is as ready as I can make her.' },
  { speaker: 'CAPTAIN', text: 'Then she is readier than most ships I have served on. All that is left is the lighting — and the weather’s opinion of it.' },
];

export const N2_CAPTAIN_CLOSE_LINES = [
  { speaker: 'CAPTAIN', text: 'Hear the wind rising? That is the worst blow of the year coming down the coast, and the Petrel sails straight through its teeth tonight — down YOUR beam, keeper, or onto your rocks.' },
  { speaker: 'CAPTAIN', text: 'So when the glass is whole, light her early and keep her burning through the peak. I will bring my ship down your light like a road. That is the whole of my warning — and my whole trust, besides.' },
  { speaker: 'KEEPER', text: 'Then the light will be lit, Captain. Bring her home.' },
];

/** The captain, revisited on Night 2 after his warning has been given. */
export const N2_CAPTAIN_AGAIN_LINES = [
  { speaker: 'CAPTAIN', text: 'The wind is still rising, keeper. My warning stands, and so does my trust. Light her through the peak, and the Petrel owes you a harbour’s worth of thanks.' },
  { speaker: 'KEEPER', text: 'She will burn, Captain. Mind the rocks on your way back to her.' },
];

/** Talking with Captain Hale on Night 2 — no errand, just two old hands. */
export const CAPTAIN_TALK_LINES = [
  { speaker: 'CAPTAIN', text: 'Twenty years I have run the mail down this coast, in weather that would frighten the tide. Your light has never once lied to me, keeper. See that tonight is not the first time.' },
  { speaker: 'KEEPER', text: 'Twenty years, and you still row ashore to check on an old man and a lamp.' },
  { speaker: 'CAPTAIN', text: 'I row ashore to check on my road home. The old man is a bonus.' },
];

/* ---- Night 3: "The Wreck" -----------------------------------------------------
 * Dawn sets, in chain order. The storm is over; a sailor is alive on the rocks.
 * Two choices branch here — the letter, and the gull's fish — and both are
 * remembered: in the logbook, in the trust, and on Night 4. */

export const N3_OPENING_LINES = [
  { speaker: 'KEEPER', text: 'Dawn, and the storm has spent itself. The sea is flat as glass and gold as a coin.' },
  { speaker: 'KEEPER', text: 'Too quiet, though. After a night like that, the coast always has something to show me. The gallery — look out from the gallery.' },
];

export const N3_WRECK_LINES = [
  { speaker: 'KEEPER', text: 'There — on the rocks below the rail. A fishing boat, broken open like an egg. She came in with the storm and never left.' },
  { speaker: 'KEEPER', text: 'And there — a man, clinging to the mast, waving. ALIVE. Hold on, friend. HOLD ON.' },
  { speaker: 'SAILOR', text: 'Keeper! KEEPER! The rocks have me — I cannot climb, the swell took my leg—' },
  { speaker: 'KEEPER', text: 'I need a rope to reach him, and the first-aid kit for what the rocks have done. REACH HIM — A ROPE AND THE AID KIT.' },
];

export const N3_WRECK_AFTER_LINES = [
  { speaker: 'KEEPER', text: 'The wreck still lies on the rocks, empty now. The sea can keep her. She gave up her sailor.' },
];

export const N3_RAIL_NEED_LINES = [
  { speaker: 'KEEPER', text: 'Too far to jump, too slick to climb. He needs a rope lowered from this rail — and the aid kit for afterwards.' },
  { speaker: 'KEEPER', text: 'The rope coil hangs in the cottage, by the door. The kit too. Fetch both, old man, and be quick about it.' },
];

export const N3_ROPE_LINES = [
  { speaker: 'KEEPER', text: 'The rope coil, by the cottage door where it has hung for twenty years. Heavy, tarred, honest rope.' },
  { speaker: 'KEEPER', text: 'Now — a knot that will hold a man\'s weight, or this is only string. The folded note on the stair knew a knot, once…' },
];

export const N3_KNOT_LINES = [
  { speaker: 'KEEPER', text: 'The folded note, in my own hand, from younger days: "the lighthouse knot: loop, cross, draw it home. It has never let a man fall."' },
  { speaker: 'KEEPER', text: 'Loop, cross, draw it home. My fingers remember even if I had forgotten. Now — the rail, and the man on the rocks.' },
];

export const N3_KNOT_KNOWN_LINES = [
  { speaker: 'KEEPER', text: '"Loop, cross, draw it home." The lighthouse knot. It is in my fingers now, where it belongs.' },
];

export const N3_ROPE_FAIL_LINES = [
  { speaker: 'KEEPER', text: 'Down she goes — and SLIPS. The knot comes undone like a lie. The sailor grabs at air and goes under for a breathless second—' },
  { speaker: 'SAILOR', text: 'I— I have it, I have— no! Keeper, your knot—' },
  { speaker: 'KEEPER', text: 'He is still holding the mast. Still alive, no thanks to that tangle. The folded note on the stair — it teaches the lighthouse knot. FIND THE KNOT FIRST.' },
];

export const N3_RESCUE_LINES = [
  { speaker: 'KEEPER', text: 'Loop, cross, draw it home. There — the knot sits like it was born there. DOWN TO YOU, FRIEND! TAKE THE ROPE!' },
  { speaker: 'SAILOR', text: 'I have it! Hauling— hauling— the rail, I can see the rail—' },
  { speaker: 'KEEPER', text: 'Hand over hand, old man. Heave him like a fish, heave him like the biggest fish the coast ever gave back—' },
];

export const N3_GULL_APPROVES_LINES = [
  { speaker: 'GULL', text: 'KREE-KREE! The gull circles the rail, screaming approval at the whole wet, saved world. YOU PULLED HIM UP. YOU PULLED HIM UP LIKE ONE OF OURS.', memory: true },
  { speaker: 'KEEPER', text: 'He is over the rail. He is ON the gallery, breathing, bleeding a little, alive entirely. Sit, friend. Sit before you fall.' },
];

export const N3_TREAT_NEED_LINES = [
  { speaker: 'SAILOR', text: 'The leg, keeper. The rocks wrote their names on it. Have you— bandages? Anything?' },
  { speaker: 'KEEPER', text: 'He needs the first-aid kit before anything else — the white box in the cottage, by the door up. Fetch it, then tend him.' },
];

export const N3_TREAT_LINES = [
  { speaker: 'KEEPER', text: 'Sit still. Salve first — it stings like a hornet with a grudge — then the bandage, tight and clean.' },
  { speaker: 'SAILOR', text: 'Aah— gentle, old man, gentle— there. There. That is the first kind hands since the water took the boat.' },
];

export const N3_SAILOR_STORY_LINES = [
  { speaker: 'SAILOR', text: 'Listen, keeper, because the sea nearly kept this: I was not fishing. I was carrying a letter. For YOU.' },
  { speaker: 'SAILOR', text: 'An old woman in the port town gave it me a week past, with coin and one instruction: "Put it in the keeper\'s own hands." She said she once lived in this lighthouse.' },
];

export const N3_PHOTO_RECOGNISE_LINES = [
  { speaker: 'SAILOR', text: 'That photograph you carry — the woman by the tower door. That is HER, keeper. Younger, but her. She is the one who wrote the letter.' },
  { speaker: 'KEEPER', text: 'Her. In my father\'s photograph, and now in a letter on a drowned boat. Forty years, and the coast is still delivering her to my door.' },
];

export const N3_LETTER_PROMPT_LINES = [
  { speaker: 'SAILOR', text: 'The letter is oilskin-wrapped, here, against my heart where the sea could not reach. It is yours, keeper. What will you do?' },
];

export const N3_LETTER_LINES = [
  { speaker: 'SAILOR', text: 'Then hear her, keeper. I read it on the crossing, forgive me — a sailor reads what may be his last errand. She writes: "You kept the light for everyone who passed."' },
  { speaker: 'SAILOR', text: '"I waited one winter for you to come down from that tower. Then I understood: the light WAS you coming down, every night, to all of us. I forgive the winter. Keep the light, my love. I will keep the shore."' },
  { speaker: 'KEEPER', text: 'She waited. She forgave. She asks me to keep the light — as if I could ever do anything else, now. Thank you, friend. The sea sent you; she sent the words.' },
  { speaker: 'GULL', text: 'Kree… The gull watches the keeper\'s face the way she watches the weather, and for once says nothing at all.', memory: true },
];

export const N3_REST_LINES = [
  { speaker: 'KEEPER', text: 'No. Not tonight. You have carried that letter through a shipwreck — rest is the only wage I will take from you now. Sleep, friend. The letter keeps till you are strong.' },
  { speaker: 'SAILOR', text: 'You are— ha. You are exactly as she described you, old man. I will sleep, then. The letter stays against my heart one more night.' },
];

export const N3_SAILOR_RESTING_LINES = [
  { speaker: 'KEEPER', text: 'He rests against the rail, breathing slow and even, the oilskin letter still against his heart. Colour is coming back into him. He will mend.' },
];

export const N3_SAILOR_GRATEFUL_LINES = [
  { speaker: 'SAILOR', text: 'Whatever comes next, keeper — a man does not forget the hands that hauled him off the rocks. Nor the light that showed him where the rocks were not.' },
];

export const N3_GULL_EARLY_LINES = [
  { speaker: 'GULL', text: 'Kree. The gull is hollow-eyed and hungry after the storm, but her eyes are on the rocks below, same as yours.', memory: true },
  { speaker: 'KEEPER', text: 'She sees him too. Everything with wings or a heart on this coast is willing that man to live.' },
];

export const N3_GULL_HUNGRY_LINES = [
  { speaker: 'GULL', text: 'Kree… The gull hops along the rail toward you, thin after the storm, eyeing the fish in your hands the way sailors eye a harbour.', memory: true },
  { speaker: 'KEEPER', text: 'She has eaten nothing since the storm glass broke. One fish — hers by every law of this coast, or mine by the law of my own supper.' },
];

export const N3_GULL_GAVE_LINES = [
  { speaker: 'GULL', text: 'KREE-KREE-KREE! A WHOLE FISH, AFTER THE STORM, FROM YOUR OWN HANDS. SHE REMEMBERS EVERY KINDNESS. EVERY SINGLE ONE.', memory: true },
  { speaker: 'KEEPER', text: 'Eat, old friend. We saved a man today; the least the coast can do is feed its gull.' },
];

export const N3_GULL_KEPT_LINES = [
  { speaker: 'GULL', text: 'Kree. Just that. The gull turns her back, neat as a closing door, and looks out at the empty sea.', memory: true },
  { speaker: 'KEEPER', text: 'She will remember this too. That is the trouble with gulls: they remember EVERYTHING, the slight the same as the kindness.' },
];

export const N3_GULL_HINT_LINES = [
  { speaker: 'GULL', text: 'Kree… The gull is hungry after the storm, thin as a winter wire. Her eye goes from you to the cottage, and back to you.', memory: true },
  { speaker: 'KEEPER', text: 'There may be a fish left in the cottage pot, if the storm left us anything. She is too proud to beg. Almost.' },
];

export const N3_GULL_FED_LINES = [
  { speaker: 'GULL', text: 'Kree-kree. Fed, warm, and entirely pleased with the management of this lighthouse.', memory: true },
];

export const N3_GULL_WARY_LINES = [
  { speaker: 'KEEPER', text: 'She keeps her distance on the rail. A hungry gull who was refused is a gull making up her mind about you — for good.' },
];

export const N3_FISH_TAKEN_LINES = [
  { speaker: 'KEEPER', text: 'One good fish left in the pot, cold and silver. After a storm, that is treasure — to a keeper, or to a gull.' },
];

export const N3_PHOTO_LETTER_LINES = [
  { speaker: 'KEEPER', text: 'The old photo: the tower, forty years gone — and there, by the door, a woman laughing at something out of frame. Her. The sailor says the woman in this photograph wrote the letter.' },
  { speaker: 'KEEPER', text: 'All these years I thought this picture was my father\'s. It was hers too. It was always hers too.' },
];

export const N3_LIGHT_LINES = [
  { speaker: 'KEEPER', text: 'Oil, wick, spark — over a calm sea this time, with one more soul safe inside the light\'s reach than last night.' },
];

export const N3_ENDING_LETTER_LINES = [
  { speaker: 'KEEPER', text: 'THE LIGHT IS LIT. Somewhere below, a sailor sleeps safe, and a letter forty years in the writing has come home at last.' },
  { speaker: 'GULL', text: 'Kree! The gull settles by the warm glass. The coast remembers everything tonight — so does she.', memory: true },
];

export const N3_ENDING_REST_LINES = [
  { speaker: 'KEEPER', text: 'THE LIGHT IS LIT. The sailor sleeps below, the letter still against his heart. By dawn he will be gone — and something brass will wait for me on the rail. Sailors pay their debts.' },
  { speaker: 'GULL', text: 'Kree! The gull settles by the warm glass. The coast remembers everything tonight — so does she.', memory: true },
];

export const N3_LAMP_EARLY_LINES = [
  { speaker: 'KEEPER', text: 'The lamp can wait a little. There is a man on the rocks below the gallery who cannot. The light comes after the life — it always has.' },
];

/** Logbook entries Night 3 writes as its events happen (ids live in state.logEntries). */
export const N3_LOG_ENTRIES = {
  wreck: 'Night 3 — THE WRECK. A fishing boat broken on the rocks at dawn, one sailor alive on the mast, waving. He needs a rope, the lighthouse knot, and the aid kit: loop, cross, draw it home.',
  letter: 'Night 3, later — THE LETTER. She waited one winter, forgave it, and asks me to keep the light. Forty years the sea carried her words, and a drowning man delivered them.',
  compass: 'Night 3, last — THE COMPASS. The sailor left before dawn, as sailors do, and left his compass on the rail in payment. It points north. So, now, do I.',
  guest: 'Night 3, evening — A GUEST BY THE STOVE. The sailor sleeps in the cottage tonight, his leg bound, his errand done or kept as he chose. The gull inspected him and approved. The tower is fuller than it has been in years.',
};

/* ---- Night 3, evening: the sailor stays the night -------------------------------
 * After the rescue, the treatment and the letter's business, the sailor comes
 * down to the cottage and rests by the stove. This is his second talk set — his
 * port, the letter's weight, his thanks — and the gull comes down to inspect
 * the guest, which earns her a remembrance of her own. Pure scene: it sets one
 * flag (sailorStayed) and opens Night 4's morning; it touches nothing else. */

export const N3_SAILOR_EVENING_LINES = [
  { speaker: 'SAILOR', text: 'You did not have to give me the stove-side, keeper. A rescued man sleeps where he is put, and thanks the floor for it.' },
  { speaker: 'KEEPER', text: 'A rescued man sleeps where it is warm, in this tower. The stove-side is yours till morning. Rest — that leg wants quiet more than it wants gratitude.' },
  { speaker: 'SAILOR', text: 'Quiet, is it? Then I will talk quiet. My port is Kellwick, three days north — a wife who mends nets and swears better than the harbourmaster, and a boy who thinks the sea is a road that only goes to interesting places.' },
  { speaker: 'SAILOR', text: 'And the letter… it sits lighter now, whichever way you chose with it. A thing carried for someone else is the heaviest cargo there is. Thank you — for the rope, for the bandage, and for not letting the sea keep either of us.' },
  { speaker: 'GULL', text: 'Kree. The gull comes down from the rail to inspect the guest, head cocked, and delivers her verdict to the whole cottage: THE KEEPER SAVES THINGS. IT IS WHAT HE DOES. SHE REMEMBERS EVERY SAVED THING.', memory: true },
  { speaker: 'KEEPER', text: 'You hear that, friend? You have been inspected and approved by the second keeper of this tower. There is no higher honour on this coast. Sleep now.' },
];

/** The sailor by the stove, after the evening's talk is done. */
export const N3_SAILOR_EVENING_AGAIN_LINES = [
  { speaker: 'SAILOR', text: 'Still here, keeper, and warmer than any berth I have paid for. Go on with your night — I will keep the stove company, and the stove will keep me honest.' },
  { speaker: 'KEEPER', text: 'Rest, then. The light and I will manage the dark between us.' },
];

/* ---- Night 4: "The Last Night" -------------------------------------------------
 * The last mail ship of the season comes tonight. The wick is worn, the trimmer is
 * missing, and at the lighting the keeper must choose: keep the light, or take the
 * ship. The ending is computed from the whole campaign's deeds (see nights.js). */

export const N4_OPENING_LINES = [
  { speaker: 'KEEPER', text: 'The last night of the season. Tonight the mail ship comes for the final time before the winter ice — and every soul aboard trusts this light to bring her in.' },
  { speaker: 'KEEPER', text: 'One more lighting, old man. The best one. READY THE LAMP BEFORE THE SHIP COMES.' },
];

export const N4_LAMP_WICK_LINES = [
  { speaker: 'KEEPER', text: 'The wick — worn down to a blackened thread. Another hour of this and the flame would gutter and die mid-channel, with the ship watching.' },
  { speaker: 'KEEPER', text: 'It wants trimming. And the trimmer… is not on its hook. Last I saw it, it lay out on the gallery rail, bright in the sun. Bright things, on that rail, have a way of travelling.' },
];

export const N4_LAMP_REMINDER_LINES = [
  { speaker: 'KEEPER', text: 'The wick still wants trimming, and the trimmer is still missing. It was last seen on the gallery rail — where bright things go to be collected.' },
];

export const N4_GULL_EARLY_LINES = [
  { speaker: 'GULL', text: 'Kree. The gull is calm tonight, feathers smooth, watching the horizon the way you watch it. She knows a ship is coming. She always knows.' },
  { speaker: 'KEEPER', text: 'Easy, old friend. One more night, and we will have kept them all.' },
];

export const N4_GULL_FETCH_LINES = [
  { speaker: 'KEEPER', text: 'Old friend — the trimmer. Bright steel, this long, last seen on your rail. The lamp cannot burn tonight without it. Will you—' },
  { speaker: 'GULL', text: 'KREEE! No hesitation, no haggling, no price named. She is off the rail and gone over the dark water like she has been waiting four nights to be asked.', memory: true },
];

export const N4_GULL_RETURN_LINES = [
  { speaker: 'GULL', text: 'Kree-kree! Back over the rail, and there — the trimmer, bright in her beak, dropped into your open hand like a coin into a well.' },
  { speaker: 'KEEPER', text: 'She remembers every night. Every kindness. Four nights of them, and she has paid back every single one.' },
];

export const N4_GULL_LOYAL_LINES = [
  { speaker: 'GULL', text: 'Kree! She settles close, shoulder-warm, and watches the lamp room with the air of a partner in the firm.', memory: true },
  { speaker: 'KEEPER', text: 'Whatever tonight decides, old friend — we kept this light together. All four nights of it.' },
];

export const N4_GULL_ABSENT_LINES = [
  { speaker: 'KEEPER', text: 'The rail is empty. No gull, no bright eye, no greeting. A hungry gull who was refused keeps her distance — and a gull\'s distance, once chosen, is forever.' },
  { speaker: 'KEEPER', text: 'Then I find the trimmer myself. The cottage chest, under everything else I own. Alone is slower. Alone is what I have earned.' },
];

export const N4_CHEST_SEARCH_LINES = [
  { speaker: 'KEEPER', text: 'The tool chest. Hammer, twine, spare wicks, a lifetime of almost-useful things — and no trimmer on top. Of course not. Nothing I need is ever on top.' },
  { speaker: 'KEEPER', text: 'Under the false bottom, then. Everything in this cottage has a second place. Even me, once.' },
];

export const N4_CHEST_FOUND_LINES = [
  { speaker: 'KEEPER', text: 'There. The spare trimmer, oiled and wrapped, where a younger keeper put it against exactly this night. Thank you, younger man. You were wiser than you knew.' },
  { speaker: 'KEEPER', text: 'No wings brought it. No friend carried it. But it is in my hand, and the lamp can still be readied. That will have to be enough.' },
];

export const N4_CHEST_DONE_LINES = [
  { speaker: 'KEEPER', text: 'Hammer, twine, spare wicks — and one empty oilcloth wrap. The chest has given what it had.' },
];

export const N4_TRIM_LINES = [
  { speaker: 'KEEPER', text: 'Snip — steady — there. The wick stands clean and even, the way my father taught me, the way his taught him. A trimmed wick burns true and does not smoke.' },
  { speaker: 'KEEPER', text: 'Now the oil. A lamp is a promise, and oil is how you keep it.' },
];

export const N4_OIL_LINES = [
  { speaker: 'KEEPER', text: 'Oil, full to the mark, sloshing soft in the can my own hands carried up. Wick trimmed, oil full, glass clean. She is ready.' },
  { speaker: 'KEEPER', text: 'And listen — listen. Out on the water, low and long: a horn. THE SHIP. She is coming down the channel now, looking for this light.' },
];

export const N4_HATCH_OIL_LINES = [
  { speaker: 'KEEPER', text: 'The stores hatch — and there, one last can of oil, kept against the season\'s end like everything else in this tower. Take it. The lamp drinks first tonight.' },
];

export const N4_SHIP_LINES = [
  { speaker: 'KEEPER', text: 'There she is in the window glass — lights strung fore and aft, nearer than a ship should be before the light is lit. She is trusting me to be ready. Light her, old man. LIGHT HER NOW.' },
];

export const N4_CHOICE_PROMPT_LINES = [
  { speaker: 'KEEPER', text: 'The match is struck. The ship is in the channel. And the choice I have put off for twenty years is standing in the lamp room with me: this light, or that ship. Stay — or go.' },
];

export const N4_ENDING_ENDURES_LINES = [
  { speaker: 'KEEPER', text: 'I stay. The letter said keep the light — and she was right, she was always right. This tower is not my prison. It is my post, and I am not done standing it.' },
  { speaker: 'GULL', text: 'Kree! The gull lands on your shoulder as the flame catches, warm as a coal, and the great beam swings out over the water — and the ship, seeing it, turns safe and sure toward home.', memory: true },
];

export const N4_ENDING_REMEMBERS_STAY_LINES = [
  { speaker: 'KEEPER', text: 'I stay — though some page of this story was never read aloud, and some answer never came. A keeper does not need every answer. He needs a light, and a coast, and one more night.' },
  { speaker: 'KEEPER', text: 'The beam swings out. The ship turns safe. Whatever the coast remembers of me, let it remember this: the light was lit.' },
];

export const N4_ENDING_REMEMBERS_GO_LINES = [
  { speaker: 'KEEPER', text: 'I go. But not into darkness — the sailor I pulled from the rocks takes my keys at the dock, and his hand is steady, and the light will burn behind me in younger hands.' },
  { speaker: 'KEEPER', text: 'The gull goes with the ship a little way, the way she once went for a brass key. Some things she carries. Some things she escorts home.' },
];

export const N4_ENDING_DARK_STAY_LINES = [
  { speaker: 'KEEPER', text: 'I stay. The light burns — I kept that much. But the rail outside is empty, and will stay empty, and a light kept alone is a colder thing than I ever meant to keep.' },
  { speaker: 'KEEPER', text: 'The ship turns safe in the beam. She never knows what it cost. That is the keeper\'s bargain, and tonight I pay it in full.' },
];

export const N4_ENDING_DARK_GO_LINES = [
  { speaker: 'KEEPER', text: 'I go. The ship takes me down the dark channel, and behind us the light I did not stay to tend gutters, steadies — and goes out.' },
  { speaker: 'KEEPER', text: 'No gull follows. No gull was ever going to. The water behind the ship is very dark, and it remembers nothing at all.' },
];

/** Ending-screen narration per ending id (2–3 lines each, shown on the end screen). */
export const N4_ENDING_NARRATION = {
  endures: [
    'The keeper stays. The gull stays. The light stays.',
    'And forty years of waiting come home at last, in a beam of light over safe water.',
  ],
  remembers: [
    'The light changes hands, but it does not go out.',
    'The coast keeps what it was given — and remembers who gave it.',
  ],
  dark: [
    'The light burns, but the rail is empty.',
    'Some kindnesses, once refused, do not come back with the tide.',
  ],
};

/** Logbook entries Night 4 writes as its events happen. */
export const N4_LOG_ENTRIES = {
  wick: 'Night 4 — THE WICK IS WORN to a thread on the last night of the season, and the trimmer is missing from its hook. Last seen bright on the gallery rail, where bright things travel.',
  ship: 'Night 4, later — THE SHIP IS IN THE CHANNEL, lights strung fore and aft, trusting this tower to be ready. Wick trimmed, oil full. The match is struck.',
  morning: 'Night 4, dawn — THE SAILOR DEPARTED. He left on the morning boat, leg bound, waving from the deck until the point hid him. The cottage is quiet again. The last night begins.',
  captain: 'Night 4 — THE CAPTAIN, AGAIN. Hale of the Petrel climbed the tower before the last sailing of the season. His ship comes down the channel tonight with every soul aboard trusting this beam. Light her true, he said. Truer than ever.',
};

/* ---- Night 4, dawn: the sailor's morning ---------------------------------------
 * When the sailor stayed the night (Night 3's evening by the stove), the last
 * night opens in the cottage at dawn: one conversation, then the morning boat
 * takes him, and the keeper climbs to the lamp room to begin the last night
 * proper. His knot talk is a HINT AND A MEMORY ONLY — he speaks of the folded
 * note on the stair from his own sailing days; nothing here teaches, unlocks
 * or alters the knot, which was Night 3's gate and stays exactly as it was. */

export const N4_SAILOR_MORNING_LINES = [
  { speaker: 'KEEPER', text: 'Dawn of the last day. And my guest is awake before me — leg bound, boots on, looking out at the water like a man reading a letter from an old friend.' },
  { speaker: 'SAILOR', text: 'The morning boat comes with the tide, keeper, and I mean to be on it — a passenger this time, which will make a change. The leg will mend. Sailors mend the way rope does: spliced, and stronger at the join.' },
  { speaker: 'SAILOR', text: 'One thing before I go, from my sailing days to your tower: that knot of yours — loop, cross, draw it home — my first captain taught it off a note pinned in a stairwell just like yours. Keep that note, keeper. Notes on stairs have saved more men than sermons.' },
  { speaker: 'KEEPER', text: 'The note stays, friend. So does the knot. Travel safe — and when you pass this light tonight, know it burns a little steadier for having hauled you out of its shadow.' },
  { speaker: 'SAILOR', text: 'Then I will wave from the deck, and you will pretend not to see, the way keepers do. Goodbye, keeper. The sea gave me back, and you are the reason it had to.' },
];

/* ---- Night 4: the captain returns ------------------------------------------------
 * Hale of the Petrel climbs to the gallery before the last sailing. His scene
 * reads the campaign — the letter read, the compass left, or neither — and
 * answers it; it changes no deed, no trust and no part of the ending matrix. */

export const N4_CAPTAIN_OPEN_LINES = [
  { speaker: 'CAPTAIN', text: 'Keeper. Hale, of the Petrel — you remember an old captain’s face, I hope. I came up the path while there is still light to climb by.' },
  { speaker: 'KEEPER', text: 'The last night of the season, and the mail captain climbs my tower. To check on your road home again, Captain?' },
];

/** The captain, when the sailor's letter was read aloud on Night 3. */
export const N4_CAPTAIN_LETTER_LINES = [
  { speaker: 'CAPTAIN', text: 'Partly. And partly — a certain sailor signed onto my crew at dawn, and he would not stop talking about this tower. A letter carried forty years, he said, and a keeper who read it standing in the wind like a man hearing mass.' },
  { speaker: 'KEEPER', text: 'He carried it through a shipwreck, Captain. The least I could do was hear it standing up.' },
  { speaker: 'CAPTAIN', text: 'She wrote it, whoever she was, to a man she believed would keep the light. From what my new hand tells me, she chose her keeper well.' },
];

/** The captain, when the sailor rested instead and left his compass behind. */
export const N4_CAPTAIN_COMPASS_LINES = [
  { speaker: 'CAPTAIN', text: 'Partly. And partly — a certain sailor signed onto my crew at dawn, and left a compass behind him on your rail, I hear. Sailors do not part with compasses, keeper. Not living ones who mean to sail again.' },
  { speaker: 'KEEPER', text: 'He rested instead of talking, and paid for his rest with the thing he steered by. It points north from my shelf now.' },
  { speaker: 'CAPTAIN', text: 'Then he will steer by your light instead, same as the rest of us. Fair exchange, I would say.' },
];

/** The captain, when the campaign left him only the rescue to go on. */
export const N4_CAPTAIN_BASE_LINES = [
  { speaker: 'CAPTAIN', text: 'Partly. And partly — a certain sailor signed onto my crew at dawn, full of a tale about a rope, a knot, and a keeper who hauls men out of the sea before breakfast.' },
  { speaker: 'KEEPER', text: 'He exaggerates, Captain. It was after breakfast.' },
  { speaker: 'CAPTAIN', text: 'Ha! Then the tale is true in every part that matters.' },
];

export const N4_CAPTAIN_CLOSE_LINES = [
  { speaker: 'CAPTAIN', text: 'Tonight is the last sailing before the ice, and the Petrel comes down the channel in the dark with every soul aboard trusting your beam. Light her true tonight, keeper — truer than ever you have.' },
  { speaker: 'KEEPER', text: 'She will be lit, Captain. Bring her home one more time.' },
  { speaker: 'CAPTAIN', text: 'One more time, then. And keeper — whatever you decide when the match is struck, decide it as the man my sailor described. That man does not choose wrong.' },
];

/** The captain, revisited on Night 4 after his visit is done. */
export const N4_CAPTAIN_AGAIN_LINES = [
  { speaker: 'CAPTAIN', text: 'The Petrel waits on the tide and the light, keeper — in that order on every other night of the year. Tonight, I confess, it is the other way round.' },
];

/** Talking with Captain Hale on Night 4 — two old hands, one last sailing. */
export const CAPTAIN_TALK_N4_LINES = [
  { speaker: 'CAPTAIN', text: 'If you ever tire of the tower, keeper, there is a berth on the Petrel with your name on it. Though I suspect the tower would follow you. Towers like this one generally do.' },
  { speaker: 'KEEPER', text: 'And if you ever tire of the sea, Captain, there is a chair by my stove. Though I suspect the sea would follow you the same way.' },
];

/** The final logbook entry, auto-written per ending (the 'go' variants record the handover/departure). */
export const N4_FINAL_LOG_ENTRIES = {
  endures: 'Night 4, last — THE LIGHT ENDURES. I stayed, as the letter asked. The gull sleeps on my shoulder, the ship passed safe, and the light burns on — kept, as it was always meant to be kept.',
  remembersStay: 'Night 4, last — THE COAST REMEMBERS. I stayed, though not every page of the story was read. The ship passed safe, the light burns on, and the coast keeps what it was given.',
  remembersGo: 'Night 4, last — THE COAST REMEMBERS. I took the ship, and left the light in the sailor\'s steady hands — the man the sea gave back to this tower. The beam burned behind me all the way down the channel.',
  darkStay: 'Night 4, last — THE DARK WATER. I stayed, and the light burned, but the gull did not return. A keeper can keep a light alone. He cannot make it warm.',
  darkGo: 'Night 4, last — THE DARK WATER. I took the ship and left the light untended; it went out behind me on the black water. The gull did not follow. This is the last entry in this book.',
};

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
  // Campaign accumulation: entries written by later nights' events ride in
  // state.logEntries (full texts, in the order they happened) and append here.
  if (Array.isArray(state.logEntries)) {
    for (const entry of state.logEntries) {
      lines.push('');
      lines.push(entry);
    }
  }
  return lines;
}

/* ---- The memory gallery's index -------------------------------------------------
 * MEMORY_LINE_TOTAL is the count of `memory: true` lines defined in this file
 * (recount it whenever a memory line is added or removed — the gallery footer
 * reads "X OF Y REMEMBRANCES" against it). MEMORY_LINE_GROUPS maps every memory
 * line's text to the night that earns it, so the gallery can group by night. */

export const MEMORY_LINE_TOTAL = 23;

function memoryTexts(...sets) {
  const out = [];
  for (const set of sets) {
    for (const line of set) {
      if (line.memory && !out.includes(line.text)) out.push(line.text);
    }
  }
  return out;
}

/* ---- Verb bar: LOOK lines -------------------------------------------------------
 * Examining is not using: these lines describe, they never act. Looking at the
 * logbook does not open it, looking at the lamp does not light it, and none of
 * them move the puzzle an inch — they only give the keeper a moment to notice
 * what his hands already know. No memory lines here: a look is a look. */

/** Looking at the Great Lamp while it is still cold (Night 1). */
export const LOOK_LAMP_COLD_LINES = [
  { speaker: 'KEEPER', text: 'Great Lamp, they call her. Cold glass, tall as a man, and every ship on this coast trusting her to wake up.' },
  { speaker: 'KEEPER', text: 'The lens is clean. The wick is sound. All she lacks is oil — and a reason the hatch will not give it.' },
];

/** Looking at the Great Lamp once it is lit (Night 1, and later nights). */
export const LOOK_LAMP_LIT_LINES = [
  { speaker: 'KEEPER', text: 'Look at her burn. Steady, warm, turning slow as a planet. Twenty years and she still makes the room feel smaller than the light.' },
];

/** Night 1 lamp-room looks, by hotspot id (the lamp itself has the two sets above). */
export const LOOK_LINES = {
  logbook: [
    { speaker: 'KEEPER', text: 'The ship\'s logbook, bound in oilcloth, swollen with salt air. Every night I ever kept is in there — the good ones in ink, the bad ones in blots.' },
  ],
  hatch: [
    { speaker: 'KEEPER', text: 'The iron hatch to the stores, set flush in the floor. Cold iron, a good lock, and not a scratch on it. Whatever is wrong tonight, it is not the hatch.' },
  ],
  gull: [
    { speaker: 'KEEPER', text: 'The gull. White chest, yellow eye, opinions about everything. She has watched this tower longer than most keepers ever stay.' },
  ],
  key: [
    { speaker: 'KEEPER', text: 'The brass key, bright on the rail where she dropped it. Small thing to hold a whole night\'s light in it.' },
  ],
  oil: [
    { speaker: 'KEEPER', text: 'The oil can, squat and heavy in the hatch. Lamp oil, clean and pale. Enough in there to argue with the dark till dawn.' },
  ],
};

/** Campaign looks (Nights 2–4), by hotspot id, for everywhere beyond Night 1's lamp room. */
export const LOOK_LINES_NIGHT = {
  nest: [
    { speaker: 'KEEPER', text: 'The gull\'s old nest: twigs, string, a bottle cap, and whatever bright thing she is currently negotiating with the world about.' },
  ],
  rail: [
    { speaker: 'KEEPER', text: 'The iron rail, rust at the joints, salt on everything. It has held keepers, gulls, and one very determined cat. It will hold me.' },
  ],
  telescope: [
    { speaker: 'KEEPER', text: 'The brass telescope, cold to the eye. Through it the sea stops pretending to be empty — every wave has a face.' },
  ],
  sailcloth: [
    { speaker: 'KEEPER', text: 'Coiled sail cloth by the rail, left by the last keeper and kept by this one. Tough as old boots, and it smells of tar and weather.' },
  ],
  window: [
    { speaker: 'KEEPER', text: 'The gallery window. From here the weather arrives first and apologises never. The glass has seen more storms than the logbook has pages.' },
  ],
  lensShelf: [
    { speaker: 'KEEPER', text: 'The lens shelf on the stair, where the tower keeps its spare eyes. A keeper who breaks a lens without a spare is just a man in a tall house.' },
  ],
  bellRope: [
    { speaker: 'KEEPER', text: 'The bell rope, hemp worn smooth by two generations of hands. One pull for a ship in trouble, two for the keeper himself.' },
  ],
  note: [
    { speaker: 'KEEPER', text: 'A folded note, in handwriting that looks suspiciously like mine on a younger, cleverer day.' },
  ],
  chest: [
    { speaker: 'KEEPER', text: 'The tool chest. Hammer, twine, spare wicks, and forty years of things too useful to throw away and too odd to name.' },
  ],
  pot: [
    { speaker: 'KEEPER', text: 'The kitchen pot, blackened kind and honest. Whatever the shore gave up today is in there, becoming supper.' },
  ],
  photo: [
    { speaker: 'KEEPER', text: 'The framed photo by the cottage wall: this tower, forty years gone, and faces that still stop me mid-step some evenings.' },
  ],
  aidKit: [
    { speaker: 'KEEPER', text: 'The first-aid kit, white box, red cross faded to rust. Bandages, salve, a needle already threaded. Best kept ready, best left shut.' },
  ],
  ropecoil: [
    { speaker: 'KEEPER', text: 'The rope coil by the cottage door. Tarred, heavy, honest rope — the kind that has opinions about knots and keeps them.' },
  ],
  sailor: [
    { speaker: 'KEEPER', text: 'The sailor, hauled out of the sea and not yet sure the land means to keep him. Wet through, breathing, alive entirely. That will do.' },
  ],
  captain: [
    { speaker: 'KEEPER', text: 'Captain Hale of the mail packet Petrel: oilskin black as a wet road, beard white as the foam he sails through, and eyes that have read forty years of weather the way I read the logbook.' },
  ],
  gull: [
    { speaker: 'KEEPER', text: 'The gull, riding out the night the way she rides out everything: close to the lamp, watching me work, supervising.' },
  ],
};

/** Looking at any way out: doors, stairs and passages share one keeper shrug. */
export const LOOK_EXIT_LINES = [
  { speaker: 'KEEPER', text: 'A way through, worn by my own boots. This tower has four rooms and I have walked every board of it ten thousand times.' },
];

/** A look at anything without its own lines still deserves a keeper's eye. */
export const LOOK_FALLBACK_LINES = [
  { speaker: 'KEEPER', text: 'I look it over, the way a keeper looks at everything: twice, and once more for luck. Nothing here I have not already promised to keep.' },
];

/* ---- Verb bar: TALK and TAKE lines ----------------------------------------------
 * Pure conversation: talking changes nothing but the air. These sets carry no
 * choices, no gifts and no errands — the choice-bearing gull conversations stay
 * on the Use path, exactly where they were. */

/** Talking with the gull on Night 3, with no errand attached — just two survivors. */
export const N3_GULL_TALK_LINES = [
  { speaker: 'GULL', text: 'Kree. The gull talks back in gull, which is mostly weather reports and strong opinions about fish.' },
  { speaker: 'KEEPER', text: 'We have an understanding, her and I. She says kree, I say quite right, and the coast goes on turning.' },
];

/** Talking with the gull on Night 4 — and on quieter nights, the same old friend. */
export const N4_GULL_TALK_LINES = [
  { speaker: 'GULL', text: 'Kree-kree. Soft, for her. The gull settles her feathers and talks the way old friends do when the work is nearly done.' },
  { speaker: 'KEEPER', text: 'Four nights we have kept together. Whatever I say to her now, she heard the shape of it long ago.' },
];

/** Talking with the rescued sailor on Night 3, once he can spare the breath. */
export const SAILOR_TALK_LINES = [
  { speaker: 'SAILOR', text: 'Keeper. Still here, then. The land takes some getting used to — it does not move under a man the way it should.' },
  { speaker: 'KEEPER', text: 'Rest easy, friend. The rocks had their say. The light has the last word tonight.' },
];

/** The keeper, talking to a world that does not answer back. */
export const TALK_FALLBACK_LINES = [
  { speaker: 'KEEPER', text: 'I say my piece to it, out of keeper\'s habit. It says nothing back, which in this tower counts as agreement.' },
];

/** Trying to take something that is part of the tower itself. */
export const CANT_TAKE_LINES = [
  { speaker: 'KEEPER', text: 'No. That is fixed, fitted, or part of the tower — and the tower keeps what is hers. My hands stay empty.' },
];

export const MEMORY_LINE_GROUPS = [
  {
    night: 1,
    label: 'NIGHT 1 · THE LIGHT IS LIT',
    texts: memoryTexts(GULL_FED_LINES, GULL_FRIEND_LINES, GULL_LOYAL_LINES, GULL_FETCH_LINES, ENDING_LINES),
  },
  {
    night: 2,
    label: 'NIGHT 2 · THE STORM GLASS',
    texts: [
      ...memoryTexts(N2_LENS_SWAP_LINES, N2_NEST_GIFT_LINES, N2_NEST_TRADE_LINES, N2_ENDING_LINES),
      // The one memory line defined inline in nights.js (the lamp-room gull, Night 2).
      'Kree! She rides out the storm talk the way she rides out everything: close to the lamp, watching you work.',
    ],
  },
  {
    night: 3,
    label: 'NIGHT 3 · THE WRECK',
    texts: memoryTexts(
      N3_GULL_APPROVES_LINES, N3_LETTER_LINES, N3_GULL_EARLY_LINES, N3_GULL_HUNGRY_LINES,
      N3_GULL_GAVE_LINES, N3_GULL_KEPT_LINES, N3_GULL_HINT_LINES, N3_GULL_FED_LINES,
      N3_ENDING_LETTER_LINES, N3_ENDING_REST_LINES, N3_SAILOR_EVENING_LINES,
    ),
  },
  {
    night: 4,
    label: 'NIGHT 4 · THE LAST NIGHT',
    texts: memoryTexts(N4_GULL_FETCH_LINES, N4_GULL_LOYAL_LINES, N4_ENDING_ENDURES_LINES),
  },
];
