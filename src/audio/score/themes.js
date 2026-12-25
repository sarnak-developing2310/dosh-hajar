// The tunes. Degrees of the major scale; numbers after ":" are units (eighths).
//
// The purse counts down from ten thousand, the notebook counts up. So Arko's tune falls in steps, long-short-long, like the words
// "dosh ha-jar"; T.'s tune climbs in steps, short-short-long, like the call of the titir, the bird she is named after.
// They were written over the same chords, half a bar apart: when one moves the other rests. The score keeps them apart
// (hers in `book`, his in `title`, both but never together in `nearmiss`) until `meeting`, where they are played at once and end on the same note.

export const ARKO = {
  a: "1':2 7:1 5:3 | 6:2 5:1 3:3 | 4:2 3:1 1:3 | 2:2 3:1 5:3",        // asks; its last three notes are already hers
  b: "1':2 7:1 5:3 | 6:2 1':1 3':3 | 2':2 1':1 6:2 5:1 | 5:6",        // looks up
  c: "1':2 7:1 5:3 | 6:2 5:1 3:3 | 4:2 3:1 2:3 | 1:6",                // comes home
  bridge: "3':3 2':2 1':1 | 2':3 7:3 | 1':3 7:2 6:1 | 7:2 5:1 2':3 | 6:2 7:1 1':3 | 2':2 3':1 5':3 | 4':2 3':1 2':2 1':1 | 2':3 7:3",
  // the same in four-four, for walking
  a4: "1':3 7:1 5:4 | 6:3 5:1 3:4 | 4:3 3:1 1:4 | 2:2 3:2 5:4", b4: "1':3 7:1 5:2 5:1 7:1 | 6:2 1':2 3':4 | 2':3 1':1 6:2 5:2 | 5:8", c4: "1':3 7:1 5:4 | 6:3 5:1 3:2 3:1 5:1 | 4:3 3:1 2:3 1:1 | 1:8",
  a4run: "1':3 7:1 5:2 5:1 7:1 | 6:3 5:1 3:2 3:1 5:1 | 4:3 3:1 1:2 1:1 3:1 | 2:2 3:2 5:4",
};
export const HARM = {
  a: 'D | Bm7 | Gmaj7 | A7sus4:3 A:3', b: 'D/F# | Gmaj7 | Em7:3 A7:3 | Dadd9', c: 'D/F# | Bm7 | Em7:3 A7:3 | Dadd9',
  dusk: 'Gmaj7 | F#m7 | Em7 | A9sus4', // the same tune remembered
  bridge: 'Bm7 | F#m7 | Gmaj7:3 A/G:3 | F#m7:3 A7:3 | Bm7 | D/F# | G:3 Em7:3 | A7sus4:3 A7:3',
};
// Her tune, in its own bars. Played with his, it starts on the fourth eighth.
export const TITIR = { up: "1:1 2:1 3:4 | 2:1 3:1 5:4 | 3:1 5:1 6:4 | 5:1 6:1 1':4", turn: "6:1 5:1 3:4 | 5:1 6:1 1':4 | 2':1 1':1 6:4 | 6:1 7:1 1':4", harm: 'D | Bm7 | Gmaj7 | A7sus4 | F#m7 | Gmaj9 | Em7 | A7:2 D:4' };
// Ma's lullaby, in G: the flat seventh comes down like a hand on the hair.
export const MA = { a: "5:3 3:2 2:1 | 3:2 2:1 1:3 | 2:2 1:1 6,:3 | 5,:3 1:3 | 5:3 3:2 2:1 | 3:2 5:1 6:3 | 5:2 3:1 2:2 3:1 | 1:6", b: "1':3 b7:2 6:1 | 5:3 6:3 | 5:2 4:1 3:3 | 2:4 5:2 | 1':3 b7:2 6:1 | 5:2 6:1 3:3 | 4:2 3:1 2:2 1:1 | 1:6", ha: 'G | Em7 | Cadd9 | G/B | G | G/B:3 C:3 | G/D:3 D7:3 | G', hb: 'G7/F | C/E | G/D | D7sus4:3 D7:3 | G7/F | C/E:3 G/D:3 | Cm6:3 D7:3 | G' };
export const WALK = { a: "5,:1 1:1 2:1 3:3 2:1 1:1 | 2:3 5:1 3:4 | 5:1 6:1 5:1 3:3 2:1 1:1 | 2:6 _:2", b: "5,:1 1:1 2:1 3:3 5:1 6:1 | 1':3 6:1 5:4 | 4:1 3:1 2:1 1:2 2:1 7,:1 5,:1 | 1:6 _:2", ha: 'G | Em7 | Cmaj7 | D7sus4', hb: 'G/B | Cmaj7 | Am7:4 D7:4 | G' };
export const TRAM = { a: "3:2 4:1 5:3 | 6:2 5:1 3:3 | 2:2 3:1 4:3 | 3:6 | 3:2 4:1 5:3 | 1':2 7:1 6:3 | 5:2 3:1 2:3 | 1:6", ha: 'G | Cadd9 | D7 | G/B | G | Cmaj7 | D7sus4:3 D7:3 | G' };
export const PUJA = { a: "5:2 6:1 1':3 | 2':2 1':1 6:3 | 5:2 6:1 5:2 3:1 | 2:2 3:1 5:3 | 5:2 6:1 1':2 2':1 | 3':2 2':1 1':3 | 6:2 1':1 2':2 1':1 | 1':6", b: "3':1 3':1 2':1 1':2 6:1 | 1':1 1':1 6:1 5:3 | 3:1 5:1 6:1 1':2 6:1 | 5:6 | 3':1 3':1 2':1 1':2 6:1 | 1':1 2':1 1':1 6:3 | 5:1 6:1 1':1 2':2 1':1 | 1':6", ha: 'D | G | D/F# | A | D | Bm | G:3 A:3 | D', hb: 'D | G | Bm | A | D | G | Em:3 A:3 | D' };
