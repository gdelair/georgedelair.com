// A 5 × 7 pixel font. Each glyph is five columns, with the lowest bit at the top.
const columns = {
  ' ':'0000000000','!':'00005F0000',"'":'0008070300','(':'001C224100',')':'0041221C00',
  '+':'08083E0808',',':'0080703000','-':'0808080808','.':'0000606000','/':'2010080402',
  0:'3E5149453E',1:'00427F4000',2:'7249494946',3:'2141494D33',4:'1814127F10',
  5:'2745454539',6:'3C4A494931',7:'4121110907',8:'3649494936',9:'464949291E',
  ':':'0000140000',';':'0040340000','=':'1414141414','>':'0041221408','?':'0201590906',
  '[':'007F414141',']':'004141417F','\\':'0204081020',
  A:'7C1211127C',B:'7F49494936',C:'3E41414122',D:'7F4141413E',E:'7F49494941',
  F:'7F09090901',G:'3E41415173',H:'7F0808087F',I:'00417F4100',J:'2040413F01',
  K:'7F08142241',L:'7F40404040',M:'7F021C027F',N:'7F0408107F',O:'3E4141413E',
  P:'7F09090906',Q:'3E4151215E',R:'7F09192946',S:'2649494932',T:'03017F0103',
  U:'3F4040403F',V:'1F2040201F',W:'3F4038403F',X:'6314081463',Y:'0304780403',Z:'6159494D43'
};
const glyphs = new Map(Object.entries(columns).map(([character, hex]) =>
  [character, hex.match(/../g).map(pair => parseInt(pair, 16))]));

export const printable = character => glyphs.has(character);

export function write(context, text, x, y, size) {
  for (const character of text) {
    (glyphs.get(character) || glyphs.get('?')).forEach((column, i) => {
      for (let row = 0; row < 8; row++) {
        if (column & (1 << row)) context.fillRect(x + i * size, y + row * size, size, size);
      }
    });
    x += size * 6;
  }
  return x;
}
