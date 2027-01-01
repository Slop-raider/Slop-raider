// Whole numbers packed into letters. Small numbers take few of them.
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export class Writer {
  constructor() { this.out = ''; }
  num(n) {
    if (!(n >= 0 && n < 1e9) || n % 1) throw Error('cannot pack ' + n);
    do { const low = n % 32; n = Math.floor(n / 32); this.out += ABC[low + (n ? 32 : 0)]; } while (n);
  }
  signed(n) { this.num(n < 0 ? -n * 2 - 1 : n * 2); }
}
export class Reader {
  constructor(text) { this.text = text; this.at = 0; }
  get more() { return this.at < this.text.length; }
  num() {
    let n = 0, k = 1;
    for (let i = 0; i < 6; i++) {
      const c = this.more ? ABC.indexOf(this.text[this.at++]) : -1;
      if (c < 0) throw Error('torn tape');
      n += (c % 32) * k; k *= 32;
      if (c < 32) return n;
    }
    throw Error('torn tape');
  }
  signed() { const n = this.num(); return n % 2 ? -(n + 1) / 2 : n / 2; }
}
