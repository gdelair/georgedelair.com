import { printable } from './font.js';

const boot = ['DELAIR/01', '', 'PRIVACY ....... ON', 'TRACKERS ....... 0', 'COFFEE ........ OK', '', 'HELLO.'];
const replies = {
  HELP: ['WORK  DEMO  CALL', 'APPS  DAY  NIGHT', 'HI'],
  HI: ['HI! GEORGE BUILT', 'ME. NICE TYPING.'],
  APPS: ['OPENING APPS...'],
  WORK: ['THIS WAY...'],
  DEMO: ['TO THE BIKE SHOP!'],
  CALL: ['GOOD IDEA.'],
  DAY: ['GOOD MORNING.'],
  NIGHT: ['GOOD NIGHT.']
};
const aliases = { HELLO: 'HI', HEY: 'HI', '?': 'HELP', LIGHT: 'DAY', DARK: 'NIGHT', CONSULTING: 'WORK', BOOK: 'CALL', APP: 'APPS' };

// Decides what the screen shows at a given moment. `act` runs recognised commands.
export function makeTerminal(act) {
  let booted = Infinity, text = '', reply, idle = 0;
  const bootTime = 2500;

  return {
    boot(now) { booted = now; },
    skip() { booted = -Infinity; },
    get writing() { return text.length > 0; },
    type(character, now) {
      if (now - booted < bootTime) booted = -Infinity;
      if (!printable(character)) return false;
      if (reply) { reply = null; text = ''; }
      if (text.length < 15) text += character;
      idle = now + 6000;
      return true;
    },
    erase(now) { text = text.slice(0, -1); idle = now + 3000; },
    enter(now) {
      const word = text.trim();
      if (!word) return;
      const command = aliases[word] || word;
      reply = { asked: text, rows: replies[command] || ['I ONLY KNOW A FEW', 'WORDS. TRY HELP.'] };
      text = '';
      idle = now + 4200;
      if (replies[command]) act(command);
    },
    clear() { text = ''; reply = null; },
    // Returns a picture, and when the next change is due in milliseconds.
    view(now) {
      const age = now - booted;
      // Schedule the first spark even when there's no mouse or scroll input.
      if (age < 0) return [{ mode: 'off' }, -age];
      if (age < 260) return [{ mode: 'spark', at: Math.round(age / 20) / 13 }, 0];
      if (age < bootTime) {
        const shown = Math.min(boot.length, 1 + Math.floor((age - 260) / 230));
        return [{ mode: 'lines', rows: boot.slice(0, shown), cursor: true }, 60];
      }
      if (now > idle) { text = ''; reply = null; }
      if (reply) return [{ mode: 'lines', rows: ['> ' + reply.asked, '', ...reply.rows] }, idle - now];
      if (text) return [{ mode: 'lines', rows: ['> ' + text], cursor: now % 900 < 520 }, 120];
      return [null];
    }
  };
}
