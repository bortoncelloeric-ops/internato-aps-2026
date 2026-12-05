/* Testes da lógica sem tela do seletor (seletor-logica.js) em node puro. Uso: node teste/logica.mjs */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const PAG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = {}; vm.createContext(ctx);
const roda = (arq, fim = '') => vm.runInContext(fs.readFileSync(arq, 'utf8') + fim, ctx, { filename: arq });
let n = 0; const erros = [];
const ok = (nome, cond, det = '') => { n++; if (!cond) erros.push(nome + (det ? ' — ' + det : '')); };

try { roda(path.join(PAG, 'seletor-logica.js'), ';this.SEL=SEL;'); } catch (e) { erros.push('carregar seletor-logica.js: ' + e.message); }
try { roda(path.join(PAG, 'seletor.js'), ';this.SL=SELETOR;'); } catch (e) { erros.push('carregar seletor.js: ' + e.message); }
const SEL = ctx.SEL, SL = ctx.SL;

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
  /* faixa de idade por linha de dose (rótulos copiados dos registros do copiloto) */
  const i = m => ({ estado: 'ok', meses: m });
  const temLinha = typeof SEL.linhaVale === 'function' && typeof SEL.faixaLinha === 'function' && Object.prototype.toString.call(SEL.PALAVRA_IDADE) === '[object RegExp]';
  ok('linhaVale, faixaLinha e PALAVRA_IDADE existem', temLinha);
  if (temLinha && SL) {
    const vale = (rot, info, marc = []) => SEL.linhaVale(rot, info, marc, SL);
    const casosL = [
      ['Faringoamigdalite estreptocócica — criança acima de 5 anos, adolescente e adulto (CAB 28)', [84, 168, 360], [36]],
      ['Criança de 2 meses a 5 anos — infecção moderada de garganta (nesta idade vale esta linha, não a do CAB 28)', [36], [84, 1]],
      ['Criança de 6 a 11 anos com asma — dose média', [96], [36, 168]],
      ['Lactente de 29 dias a 8 meses — tratamento (recém-nascido até 28 dias: linha pela idade gestacional)', [4], [0.5, 12]],
      ['Dose usual', [168, 360], [96]],
      ['Adulto (18 anos ou mais) — reação tipo 2 (eritema nodoso hansênico) SEM neurite, orquite ou episclerite', [216], [168]],
    ];
    for (const [rot, sim, nao] of casosL) {
      for (const m of sim) ok(`linhaVale ${m} m: ${rot.slice(0, 40)}`, vale(rot, i(m)) === true);
      for (const m of nao) ok(`linha não vale ${m} m: ${rot.slice(0, 40)}`, vale(rot, i(m)) === false);
    }
    const GEST = 'Gestante sem anemia (Hb de 11 g/dL ou mais) — prevenção';
    ok('gestante: 132 com prenatal vale', vale(GEST, i(132), ['prenatal']) === true);
    ok('gestante: 180 com prenatal vale', vale(GEST, i(180), ['prenatal']) === true);
    ok('gestante: 180 com puerperio vale', vale(GEST, i(180), ['puerperio']) === true);
    ok('gestante: 180 sem prenatal não vale', vale(GEST, i(180), []) === false);
    ok('gestante: 96 com prenatal não vale', vale(GEST, i(96), ['prenatal']) === false);
    const NG = 'Adulto não gestante — anemia ferropriva, tratamento (PCDT)';
    ok('não gestante: 180 sem prenatal vale', vale(NG, i(180), []) === true);
    ok('não gestante: 180 com prenatal não vale', vale(NG, i(180), ['prenatal']) === false);
    const PESO = '30 a 50 kg (criança ou adulto) — PQT-U Infantil, dose mensal supervisionada';
    ok('peso: 36 vale', vale(PESO, i(36)) === true);
    ok('peso: 360 vale', vale(PESO, i(360)) === true);
    ok('peso: idade não entendida vale', vale(PESO, NE) === true);
    for (const rot of [casosL[1][0], casosL[5][0], GEST, NG, 'Dose usual'])
      ok('idade vazia: vale ' + rot.slice(0, 30), vale(rot, I(''), []) === true);
    ok('Dose usual com idade não entendida não vale', vale('Dose usual', NE) === false);
    ok('faixaLinha: fora da tabela é adulto', JSON.stringify(SEL.faixaLinha('Dose usual', SL)) === JSON.stringify({ de: 144, ate: null }));
    ok('PALAVRA_IDADE casa "Criança"', SEL.PALAVRA_IDADE.test(SEL.norm('Criança — giardíase')));
    ok('PALAVRA_IDADE casa "Recém-nascido"', SEL.PALAVRA_IDADE.test(SEL.norm('Recém-nascido (até 28 dias)')));
    ok('PALAVRA_IDADE não casa "Dose usual"', !SEL.PALAVRA_IDADE.test(SEL.norm('Dose usual')));
  }
  ok('norm: minúsculas, sem acento, espaços colapsados', SEL.norm('  Dor   de CABEÇA\tÓtima ') === 'dor de cabeca otima', SEL.norm('  Dor   de CABEÇA\tÓtima '));
}

console.log(erros.length ? erros.map(e => ' ✗ ' + e).join('\n') + `\n\n${n - erros.length}/${n} ok` : `logica: ${n}/${n} ok`);
process.exit(erros.length ? 1 : 0);
