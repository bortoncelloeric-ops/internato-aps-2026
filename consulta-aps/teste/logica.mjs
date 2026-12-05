/* Testes da lógica sem tela do seletor (seletor-logica.js) em node puro. Uso: node teste/logica.mjs */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const PAG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = {}; vm.createContext(ctx);
const roda = (arq, fim = '') => vm.runInContext(fs.readFileSync(arq, 'utf8') + fim, ctx, { filename: arq });
let n = 0; const erros = [];
const ok = (nome, cond, det = '') => { n++; if (!cond) erros.push(nome + (det ? ' — ' + det : '')); };

try { roda(path.join(PAG, 'seletor-logica.js'), ';this.SEL=SEL;'); } catch (e) { erros.push('carregar seletor-logica.js: ' + e.message); }
const SEL = ctx.SEL;

if (SEL) {
  const lido = (i, m = '') => SEL.lerIdade(i, m);
  const casos = [
    ['28', '', 'ok', 336, 'lido: 28 anos'], ['28 anos', '', 'ok', 336, 'lido: 28 anos'], ['28a', '', 'ok', 336, 'lido: 28 anos'],
    ['14', '', 'ok', 168, 'lido: 14 anos — adolescente'], ['11', '', 'ok', 132, 'lido: 11 anos — criança'],
    ['8 meses', '', 'ok', 8, 'lido: 8 meses — criança'], ['8m', '', 'ok', 8, 'lido: 8 meses — criança'],
    ['8 MESES', '', 'ok', 8, 'lido: 8 meses — criança'], [' 8 meses. ', '', 'ok', 8, 'lido: 8 meses — criança'],
    ['1 ano e 2 meses', '', 'ok', 14, 'lido: 14 meses — criança'], ['1a 2m', '', 'ok', 14, 'lido: 14 meses — criança'],
    ['2a6m', '', 'ok', 30, 'lido: 2 anos — criança'],
    ['15 dias', '', 'ok', 'frac', 'lido: 15 dias — criança'], ['15d', '', 'ok', 'frac', 'lido: 15 dias — criança'],
    ['3 semanas', '', 'ok', 'frac', 'lido: 21 dias — criança'],
    ['RN', '', 'ok', 0, 'lido: 0 dias — criança'], ['rn', '', 'ok', 0, 'lido: 0 dias — criança'],
    ['', '', 'vazia', null, ''],
  ];
  for (const [i, m, est, mes, eco] of casos) {
    const r = lido(i, m); const nome = `lerIdade(${JSON.stringify(i)})`;
    ok(nome + ' estado', r.estado === est, r.estado);
    ok(nome + ' meses', mes === 'frac' ? (r.meses > 0 && r.meses < 1) : r.meses === mes, String(r.meses));
    ok(nome + ' eco', r.eco === eco, r.eco);
  }
  ok('15 dias = 15/30', Math.abs(lido('15 dias').meses - 0.5) < 1e-9);
  ok('3 semanas = 21/30', Math.abs(lido('3 semanas').meses - 0.7) < 1e-9);
  let r = lido('', '18');
  ok('meses sozinho: ok/usouMeses/18/eco', r.estado === 'ok' && r.usouMeses && !r.ignorouMeses && r.meses === 18 && r.eco === 'lido: 18 meses — criança', JSON.stringify(r));
  r = lido('30', '18');
  ok('dois campos: idade vale, ignorouMeses', r.estado === 'ok' && r.ignorouMeses && !r.usouMeses && r.meses === 360 && r.eco === 'lido: 30 anos', JSON.stringify(r));
  r = lido('28', '');
  ok('idade sozinha: sem flags', !r.usouMeses && !r.ignorouMeses);
  r = lido('', '');
  ok('vazia: meses null, eco vazio', r.estado === 'vazia' && r.meses === null && r.eco === '');
  for (const t of ['oito meses', '1 ano e meio', '1,5', '200', 'bebê de 20 dias']) {
    r = lido(t);
    ok(`lerIdade(${JSON.stringify(t)}) não entendida`, r.estado === 'nao-entendida' && r.meses === null && r.eco === 'não entendi a idade', JSON.stringify(r));
  }

  const I = (t, m) => SEL.lerIdade(t, m || '');
  ok('banda vazia → sem', SEL.banda(I('')) === 'sem');
  ok('banda não entendida → crianca', SEL.banda(I('xyz')) === 'crianca');
  ok('banda 143 → crianca', SEL.banda({ estado: 'ok', meses: 143 }) === 'crianca');
  ok('banda 144 → adolescente', SEL.banda({ estado: 'ok', meses: 144 }) === 'adolescente');
  ok('banda 215 → adolescente', SEL.banda({ estado: 'ok', meses: 215 }) === 'adolescente');
  ok('banda 216 → adulto', SEL.banda({ estado: 'ok', meses: 216 }) === 'adulto');
  const ok_ = m => ({ estado: 'ok', meses: m }); const NE = I('xyz');
  ok('cabe: vazia → true', SEL.cabe([[144, null]], I('')) === true);
  ok('cabe: 143 em [144,∞) → false', SEL.cabe([[144, null]], ok_(143)) === false);
  ok('cabe: 144 em [144,∞) → true', SEL.cabe([[144, null]], ok_(144)) === true);
  ok('cabe: não entendida em [144,∞) → false', SEL.cabe([[144, null]], NE) === false);
  ok('cabe: 59 em [2,60)+[144,∞) → true', SEL.cabe([[2, 60], [144, null]], ok_(59)) === true);
  ok('cabe: 60 em [2,60)+[144,∞) → false', SEL.cabe([[2, 60], [144, null]], ok_(60)) === false);
  ok('cabe: não entendida em [0,36) → true', SEL.cabe([[0, 36]], NE) === true);
  ok('cabe: não entendida em [2,60)+[144,∞) → true', SEL.cabe([[2, 60], [144, null]], NE) === true);
  ok('norm: minúsculas, sem acento, espaços colapsados', SEL.norm('  Dor   de CABEÇA\tÓtima ') === 'dor de cabeca otima', SEL.norm('  Dor   de CABEÇA\tÓtima '));
}

console.log(erros.length ? erros.map(e => ' ✗ ' + e).join('\n') + `\n\n${n - erros.length}/${n} ok` : `logica: ${n}/${n} ok`);
process.exit(erros.length ? 1 : 0);
