// Strangers will read these lines, so the night staff look at each one first.
export const LONGEST = 110;
// Roots that have no business in a suitcase. Checked after undoing the usual disguises.
const ROOTS = /(n[i1]+gg+(?:a|er|uh)|f[a4]gg?ot|\bkikes?\b|\bspics?\b|chinks?\b(?! (?:of|in))|tr[a4]nn(?:y|ie)|ret[a4]rd|\bcoons?\b|p[a4]ki\b|wetback|fuck|sh[i1]t|\bcunt|bitch|whore|slut|\bcock(?:s|sucker\w*)?\b|\bdick(?:s|head)?\b|pussy|porn|\bcum\b|jizz|\bwank|dildo|blowjob|handjob|penis|vagina|\btits\b(?! (?:on|at|in))|boobs|\banal\b|\brap(?:e|ed|ist|ing)\b|pedo|paedo|molest|hitler|\bnazi|heil|holocaust|\bkkk\b|\bkys\b|kill (?:your|ur)self|suicide|incest|bestial)/i;
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };

export function readLine(raw) {
  if (typeof raw !== 'string') return { why: 'The label is empty.' };
  const line = raw.normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}\s]+/gu, ' ').trim();
  if ([...line].length < 4) return { why: 'A few more words. It’s a long way to go with nothing said.' };
  if ([...line].length > LONGEST) return { why: 'One sentence only. The label is small.' };
  if (/https?:|www\.|\S@\S|\b[\w-]{2,}\.(?:com|net|org|io|gg|co|ru|xyz|info|me|tv|app|dev|link)\b|#\w/i.test(line) || (line.match(/\d/g) || []).length > 6) return { why: 'No addresses or numbers, please. Nobody can write back from there.' };
  if (/(\S)\1{5,}/u.test(line) || /[^\p{L}\p{N}\p{P}\p{Zs}♥]/u.test(line) || (line.match(/\p{L}/gu) || []).length < line.length * 0.5) return { why: 'The night staff can’t read that.' };
  const plain = line.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), undone = plain.replace(/[013457@$!]/g, (c) => LEET[c]), spelled = undone.replace(/\b(\w)[\s.*_-]+(?=\w\b)/g, '$1');
  if ([plain, undone, spelled].some((t) => ROOTS.test(t))) return { why: 'The night staff would rather not pass that on. Say it another way.' };
  return { line };
}
