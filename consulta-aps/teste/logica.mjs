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

/* ---- busca ---- */
if (SEL && SL) {
  try { roda(path.join(PAG, '..', 'copiloto', 'queixas.js')); roda(path.join(PAG, '..', 'copiloto', 'queixas-aps.js'), ';this.QX=QUEIXAS;'); roda(path.join(PAG, 'quadros.js'), ';this.QD=QUADROS;'); }
  catch (e) { erros.push('carregar quadros/queixas: ' + e.message); }
  const C = { SELETOR: SL, QUADROS: ctx.QD, QUEIXAS: ctx.QX };
  const B = t => SEL.buscar(t, C), ids = l => l.map(x => x.q);
  const vazio = r => !r.faltas.length && !r.achados.length && !r.parecidos.length && !r.guias.length;
  ok('casa: olho não casa molho', SEL.casa('olho', 'molho de tomate') === null);
  ok('casa: olho casa olho amarelo', SEL.casa('olho', 'Pele ou olho amarelo') === 'inteiro');
  ok('casa: dor não casa dormente (3 letras = palavra inteira)', SEL.casa('dor', 'Mancha dormente') === null);
  ok('casa: dor casa Dor de cabeça', SEL.casa('dor', 'Dor de cabeça') === 'inteiro');
  ok('casa: olho vermelho x olho amarelo é parcial', SEL.casa('olho vermelho', 'olho amarelo') === 'parcial');
  ok('casa: CORACAO casa Peito e coração', SEL.casa('CORACAO', 'Peito e coração') === 'inteiro');
  ok('casa: 4 letras vale começo (cora)', SEL.casa('cora', 'Peito e coração') === 'inteiro');
  ok('buscar coceira', B('coceira').achados[0]?.q === 'dermatoses-comuns', JSON.stringify(B('coceira').achados));
  let r = B('olho vermelho');
  ok('buscar olho vermelho: faltas', JSON.stringify(r.faltas) === '["olho vermelho"]', JSON.stringify(r.faltas));
  ok('buscar olho vermelho: achados vazio', r.achados.length === 0, JSON.stringify(r.achados));
  ok('buscar olho vermelho: parecidos tem hepatites', ids(r.parecidos).includes('hepatites-esteatose'));
  r = B('dor');
  ok('buscar dor: sem hanseniase', !ids(r.achados).concat(ids(r.parecidos)).includes('hanseniase'));
  ok('buscar dor: sem falta (frase maior não é a digitada)', r.faltas.length === 0);
  ok('buscar falta de ar: 4 quadros em ordem', ids(B('falta de ar').achados).slice(0, 4).join() === 'asma,dpoc,ic,pneumonia', ids(B('falta de ar').achados).join());
  ok('buscar tosse: os 5 primeiros', ids(B('tosse').achados).slice(0, 5).join() === 'ivas,pneumonia,tosse-cronica,tuberculose,asma', ids(B('tosse').achados).join());
  ok('buscar febre: 3 primeiros', ids(B('febre').achados).slice(0, 3).join() === 'arboviroses,ivas,crianca-doente', ids(B('febre').achados).join());
  r = B('dor no peito');
  ok('buscar dor no peito: falta', r.faltas.includes('dor no peito'), JSON.stringify(r.faltas));
  ok('buscar dor no peito: guia de dor torácica', r.guias.some(g => g.id === 'dor-toracica'), JSON.stringify(r.guias));
  ok('buscar dor no peito: nada em achados (tudo desce para parecidos)', r.achados.length === 0);
  ok('buscar dor no peito: pneumonia desceu para parecidos', ids(r.parecidos).includes('pneumonia'));
  ok('buscar hemograma: anemia', B('hemograma').achados[0]?.q === 'anemia');
  ok('buscar hemoglobina: anemia entre os achados', ids(B('hemoglobina').achados).includes('anemia'));
  ok('buscar dermatie (uma letra a menos): dermatoses-comuns', B('dermatie').achados[0]?.q === 'dermatoses-comuns', JSON.stringify(B('dermatie')));
  ok('buscar caspa: letra errada não traz "casa" quando há casamento exato', ids(B('caspa').achados).join() === 'dermatoses-comuns', ids(B('caspa').achados).join());
  ok('buscar xyzzy: tudo vazio', vazio(B('xyzzy')));
  for (const t of ['de', ' ', '', '(', 'a+b', '\\', '.*', '[', '?', '$^', 'e', 'a'])
    { let rr, lancou = null; try { rr = B(t); } catch (e) { lancou = e.message; }
      ok('buscar ' + JSON.stringify(t) + ': não lança e vem vazio', !lancou && rr && vazio(rr), lancou || JSON.stringify(rr)); }
  ok('sem repetição de quadro entre as listas', ['dor', 'olho vermelho', 'dor no peito', 'tosse', 'febre'].every(t => { const x = B(t), a = ids(x.achados).concat(ids(x.parecidos)); return new Set(a).size === a.length; }));
  ok('achado traz o que casou (por)', B('olho amarelo').achados[0]?.por === 'olho amarelo', JSON.stringify(B('olho amarelo').achados[0]));
  /* correção rodada 1: letra errada na falta, falta contida na frase, parecidos por relevância */
  for (const [t, rot] of [['dor no peiro', 'dor no peito'], ['dor de barrga', 'dor na barriga'], ['queimadira', 'queimadura']]) {
    r = B(t);
    ok('letra errada na falta: «' + t + '» → falta ' + rot, r.faltas.includes(rot), JSON.stringify(r.faltas));
    ok('letra errada na falta: «' + t + '» sem achados', r.achados.length === 0, ids(r.achados).join());
  }
  r = B('olho vermelho com secreção');
  ok('falta contida: olho vermelho com secreção', r.faltas.includes('olho vermelho'), JSON.stringify(r.faltas));
  r = B('dor no peito ao respirar');
  ok('falta contida: dor no peito ao respirar', r.faltas.includes('dor no peito'), JSON.stringify(r.faltas));
  ok('falta contida: dor no peito ao respirar traz o guia de dor torácica', r.guias.some(g => g.id === 'dor-toracica'), JSON.stringify(r.guias));
  ok('falta contida: dor no peito ao respirar sem pneumonia em achados', !ids(r.achados).includes('pneumonia'), ids(r.achados).join());
  r = B('dor');
  ok('buscar dor: achados seguem (14)', r.achados.length === 14 && r.faltas.length === 0, r.achados.length + ' ' + JSON.stringify(r.faltas));
  r = B('estou com dor de cabeça forte');
  ok('parecidos por relevância: cefaleia entre os 3 primeiros', ids(r.achados).includes('cefaleia') || ids(r.parecidos).slice(0, 3).includes('cefaleia'), ids(r.parecidos).join());
  ok('frase longa sem falta por letra errada (forte x corte)', r.faltas.length === 0, JSON.stringify(r.faltas));
  r = B('forte');
  ok('achado exato segura a falta por letra errada (forte x corte)', r.faltas.length === 0 && ids(r.achados).includes('cefaleia'), JSON.stringify([r.faltas, ids(r.achados)]));
  /* correção rodada 2: falta contida só vale para frase de falta de 2 palavras ou mais */
  for (const t of ['mama empedrada', 'sangramento depois do parto', 'queimadura sem sentir', 'corte de cabelo']) {
    r = B(t);
    ok('falta de uma palavra não dispara contida: «' + t + '»', r.faltas.length === 0, JSON.stringify(r.faltas));
    if (t !== 'corte de cabelo') ok('quadro de volta em achados: «' + t + '»', r.achados.length > 0 && r.achados[0].por === t, JSON.stringify(r.achados));
  }
  r = B('dor de barriga com soltura');
  ok('dor de barriga com soltura: falta dor na barriga, diarreia em parecidos', r.faltas.includes('dor na barriga') && ids(r.parecidos).includes('diarreia-aguda') && r.achados.length === 0, JSON.stringify([r.faltas, ids(r.achados)]));
  ok('falta de uma palavra segue pela regra antiga (mama, sangramento)', B('mama').faltas.includes('mama') && B('sangramento').faltas.includes('sangramento'));
  /* tabela de aceite */
  const linhas = fs.readFileSync(path.join(PAG, 'teste', 'aceite.tsv'), 'utf8').split('\n').filter(l => l && !l.startsWith('#'));
  ok('aceite.tsv: 40 linhas ou mais', linhas.length >= 40, String(linhas.length));
  const tipos = { quadro: 0, falta: 0, guia: 0 };
  for (const l of linhas) {
    const [fr, esp] = l.split('\t'); const x = B(fr); let bate, obt;
    if (esp.startsWith('FALTA:')) { tipos.falta++; bate = x.faltas.includes(esp.slice(6)); obt = JSON.stringify(x.faltas); }
    else if (esp.startsWith('GUIA:')) { tipos.guia++; bate = x.achados.length === 0 && x.guias.some(g => g.id === esp.slice(5)); obt = JSON.stringify([ids(x.achados), x.guias.map(g => g.id)]); }
    else { tipos.quadro++; bate = x.achados[0]?.q === esp; obt = ids(x.achados).join(); }
    ok('aceite: «' + fr + '» → ' + esp, bate, 'obtido: ' + obt);
  }
  ok('aceite.tsv: 5+ faltas e 2+ guias', tipos.falta >= 5 && tipos.guia >= 2, JSON.stringify(tipos));
}

/* ---------- correções da revisão do Grok (faixas de linha de dose; idade não entendida) ---------- */
if (SEL && SL) {
  const M = m => ({ estado: 'ok', meses: m }); const NE2 = SEL.lerIdade('2 anos e meio', '');
  const V = (rot, info, marc) => SEL.linhaVale(rot, info, marc || [], SL);
  const tem = rot => { const t = Object.prototype.hasOwnProperty.call(SL.linhas, rot); if (!t) ok('grok: rótulo existe na tabela: ' + rot, false); return t; };
  const faixa = (nome, rot, fora, dentro, marc) => {
    if (!tem(rot)) return;
    for (const m of fora) ok(`${nome} — não vale aos ${m} meses`, V(rot, M(m), marc) === false, JSON.stringify(SL.linhas[rot]));
    for (const m of dentro) ok(`${nome} — vale aos ${m} meses`, V(rot, M(m), marc) === true, JSON.stringify(SL.linhas[rot]));
  };
  for (const rot of [
    'Adulto — crise grave de asma, até a remoção (vale também para o adolescente com puberdade iniciada)',
    'Adulto — anafilaxia que persiste depois da adrenalina (segunda linha; vale também para o adolescente com puberdade iniciada)',
    'Adulto — anafilaxia (vale também para o adolescente com puberdade iniciada)',
    'Adulto — hipoglicemia grave (não engole, confuso, convulsionando ou inconsciente; vale também para o adolescente com puberdade iniciada)',
  ]) faixa('grok 1: ' + rot.slice(0, 40), rot, [96, 143], [144, 200]);
  const molde = Object.keys(SL.linhas).filter(r => /^Adulto/.test(r) && /puberdade iniciada/.test(r));
  ok('grok 1: toda linha "Adulto … puberdade iniciada" começa aos 144 (são 4)', molde.length === 4 && molde.every(r => SL.linhas[r].de === 144 && SL.linhas[r].ate === null && !SL.linhas[r].peso), JSON.stringify(molde.map(r => SL.linhas[r])));
  ok('grok 1: glucagon "8 anos ou mais" segue em 96', Object.keys(SL.linhas).filter(r => SL.linhas[r].de === 96).length === 1, JSON.stringify(Object.keys(SL.linhas).filter(r => SL.linhas[r].de === 96)));
  for (const rot of ['Manutenção — acima de 60 kg', 'Manutenção — abaixo de 60 kg (fonte BR)']) {
    faixa('grok 2: acamprosato ' + rot, rot, [24, 143], [144]);
    if (tem(rot)) ok('grok 2: acamprosato ' + rot + ' — não vale com idade não entendida', V(rot, NE2) === false);
  }
  let g = SEL.lerIdade('2 anos e meio', '30');
  ok('grok 3: idade não entendida + meses com texto → ignorouMeses', g.estado === 'nao-entendida' && g.ignorouMeses === true && g.meses === null && g.usouMeses === false, JSON.stringify(g));
  g = SEL.lerIdade('2 anos e meio', '');
  ok('grok 3: idade não entendida + meses vazio → sem ignorouMeses', g.estado === 'nao-entendida' && g.ignorouMeses === false, JSON.stringify(g));
  g = SEL.lerIdade('', 'abc');
  ok('grok 3: só meses, não entendido → sem ignorouMeses', g.estado === 'nao-entendida' && g.ignorouMeses === false, JSON.stringify(g));
  const O8 = 'Adulto e criança acima de 10 anos (mais de 30 kg) — vômitos persistentes no plano B';
  faixa('grok 4: ondansetrona 6 meses a 2 anos', 'Criança de 6 meses a 2 anos — vômitos persistentes no plano B', [5, 24, 35], [6, 23]);
  faixa('grok 4: ondansetrona 2 a 10 anos', 'Criança de 2 a 10 anos (até 30 kg) — vômitos persistentes no plano B', [23, 120, 131], [24, 119]);
  faixa('grok 4: ondansetrona 8 mg', O8, [119], [120, 180]);
  faixa('grok 4: ondansetrona 8 mg com pré-natal marcado', O8, [120, 180], [], ['prenatal']);
  faixa('grok 5: nistatina 4 a 6 mL', 'Adulto e criança — candidíase orofaríngea', [8, 23], [24, 150]);
  faixa('grok 5: nistatina do bebê segue', 'Bebê — candidíase oral (sapinho)', [24], [0, 8, 23]);
  faixa('grok 6: salbutamol PCDT', 'Exacerbação leve a moderada de asma — spray com espaçador (a linha do PCDT não separa idade) — criança de até 5 anos: conferir com a preceptora (a AIDPI usa 2 a 4 jatos por dose)', [1, 59], [60, 150]);
  for (const rot of [
    'Gestante e mulher que planeja engravidar — prevenção de defeito do tubo neural (rotina)',
    'Epilepsia em uso de anticonvulsivante — pré-concepção e gestação',
    'Trombofilia, inclusive síndrome antifosfolípide — gestação planejada',
  ]) faixa('grok 7: ácido fólico ' + rot.slice(0, 30), rot, [120, 132, 143], [144, 200]);
  faixa('grok 8: albendazol tricuríase', 'Tricuríase (SBP, guia pediátrico; sem linha do MS)', [6, 23], [24, 215]);
  const IR = 'ILTB — menor de 14 anos ou abaixo de 30 kg';
  faixa('grok 9: isoniazida-rifapentina menor de 14 anos', IR, [168, 180], [0, 167]);
  if (tem(IR)) ok('grok 9: isoniazida-rifapentina menor de 14 — não vale com idade não entendida', V(IR, NE2) === false);
}

/* ---------- marcaCit: citação curta na linha do "Não perder" (a completa vai a um toque) ---------- */
{
  const F = 'MS/UFRGS — Protocolos de encaminhamento da APS para a atenção especializada, vol. 16: Neurologia adulto, 2022';
  const M = (f, fb) => typeof SEL.marcaCit === 'function' ? SEL.marcaCit(f, fb) : 'SEM FUNÇÃO';
  const caso = (nome, got, exp) => ok('marcaCit: ' + nome, got === exp, JSON.stringify(got) + ' ≠ ' + JSON.stringify(exp));
  caso('mesma obra → só a página', M(F + ', p. 19', F), 'p. 19');
  caso('outra obra → obra curta + página', M('MS — CAB nº 28, vol. II, Queixas mais comuns na Atenção Básica, 2012, p. 32 e 38', F), 'CAB nº 28, p. 32 e 38');
  caso('obra longa → o trecho que distingue + ano', M('TelessaúdeRS-UFRGS — Resumo clínico: Cefaleia, 2016', F), 'Cefaleia, 2016');
  /* revisão do Grok, achado 1: obras diferentes do mesmo quadro não podem ter a mesma marca */
  const PN = 'TelessaúdeRS-UFRGS/SES-RS — Protocolo de encaminhamento: Pneumologia adulto, 2023', OT = 'TelessaúdeRS-UFRGS/SES-RS — Protocolo de encaminhamento: Otorrinolaringologia adulto, 2023';
  ok('marcaCit (grok 1): pneumologia ≠ otorrino na tosse crônica', M(PN, 'X') !== M(OT, 'X'), M(PN, 'X') + ' = ' + M(OT, 'X'));
  ok('marcaCit (grok 1): hipertireoidismo ≠ hipotireoidismo', M('TelessaúdeRS-UFRGS — TeleCondutas: Hipertireoidismo, 2021', 'X') !== M('TelessaúdeRS-UFRGS — TeleCondutas: Hipotireoidismo, 2020', 'X'));
  caso('igual à fonte do bloco, sem página → "fonte"', M(F, F), 'fonte');
  caso('sem citação → vazio', M('', F), '');
  caso('sem fonte do bloco', M('X, p. 4', null), 'X, p. 4');
}

console.log(erros.length ? erros.map(e => ' ✗ ' + e).join('\n') + `\n\n${n - erros.length}/${n} ok` : `logica: ${n}/${n} ok`);
process.exit(erros.length ? 1 : 0);
