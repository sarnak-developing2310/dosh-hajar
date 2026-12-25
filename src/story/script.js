// The index of everything that is written. Each file holds one long string in the script format (see parse.js).
//   SCENES    [file, text]   chapters, calls, small talk, work: all `== scene` files. Order does not matter; `prio` does.
//   MESSAGES  the telephone     THINGS  the notebook     AMBIENT  overheard lines     QUIPS  lines in the middle of a shift
import ch1 from './ch1.js';
import ch2 from './ch2.js';
import ch3 from './ch3.js';
import ch4 from './ch4.js';
import ch5 from './ch5.js';
import ch6 from './ch6.js';
import ch7 from './ch7.js';
import ch8 from './ch8.js';
import ch9 from './ch9.js';
import ch10 from './ch10.js';
import extra from './extra.js';
import calls from './calls.js';
import { SCENES_A, LINES_A } from './chat_a.js';
import { SCENES_B, LINES_B } from './chat_b.js';
import { SCENES_C, LINES_C } from './chat_c.js';
import messages from './messages.js';
import things1 from './things_1.js';
import things2 from './things_2.js';
import { PAPERS, ADVERTS } from './papers.js';

export const CHAPTERS = {
  1: ['06:38', 'ছ’টা আটত্রিশ', 'Monday, 14 September'],
  2: ['Half a Window', 'আধখানা জানলা', 'A bed, a roof, a thread'],
  3: ['Small Change', 'খুচরো', 'Work, and what it costs'],
  4: ['Water', 'জল', 'Seventy-four millimetres'],
  5: ['Two Hands', 'দুই হাতের লেখা', 'The sky goes up by a mile'],
  6: ['The Seventh', 'সাত তারিখ', 'Wages'],
  7: ['The Eyes', 'চোখ', 'Mahalaya, and after'],
  8: ['Ma', 'মা', 'The 5:50 from Krishnanagar'],
  9: ['A Hundred and Eight', 'একশো আট', 'Ashtami, Navami, Dashami'],
  10: ['Nine Thousand Eight Hundred and Ninety-One', 'ন’হাজার আটশো একানব্বই', 'The quiet after'],
};
export const SCENES = [['ch1', ch1], ['ch2', ch2], ['ch3', ch3], ['ch4', ch4], ['ch5', ch5], ['ch6', ch6], ['ch7', ch7], ['ch8', ch8], ['ch9', ch9], ['ch10', ch10], ['extra', extra], ['calls', calls], ['chat_a', SCENES_A], ['chat_b', SCENES_B], ['chat_c', SCENES_C]];
export const MESSAGES = [['messages', messages]];
export const THINGS = [['things_1', things1], ['things_2', things2]];
export const AMBIENT = [['chat_a', LINES_A], ['chat_b', LINES_B], ['chat_c', LINES_C]];
export const QUIPS = [];
export { PAPERS, ADVERTS };
