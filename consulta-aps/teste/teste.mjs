/* e2e da consulta-aps via Chrome DevTools Protocol, no app real em file://.
   Uso: Chrome headless na porta CDP_PORT (padrão 9337) e `node teste/teste.mjs`.
   Os quadros são percorridos pelos DADOS (QUADROS), não por id fixo: quadro novo
   entra no teste sozinho. */
import fs from 'node:fs';
const SP = new URL('.', import.meta.url).pathname;
const BASE = new URL('..', import.meta.url).pathname;
const PORTA = process.env.CDP_PORT || 9337;
const APP = 'file://' + BASE + 'index.html';
const alvo = await (await fetch(`http://127.0.0.1:${PORTA}/json/list`)).json();
const ws = new WebSocket(alvo.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); const erros = []; const dialogos = [];
ws.onmessage = e => { const m = JSON.parse(e.data);
  if (m.method === 'Page.javascriptDialogOpening') { dialogos.push(m.params.message); send('Page.handleJavaScriptDialog', { accept: true }); }
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') erros.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  /* o Chrome headless registra como "erro" a intervenção que bloqueia o aviso de saída (beforeunload) ao navegar
     sem gesto do usuário — é o aviso funcionando, não erro de JavaScript */
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/beforeunload/.test(m.params.entry.text)) erros.push(m.params.entry.text + ' ' + (m.params.entry.url || ''));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') erros.push('console.error: ' + m.params.args.map(a => a.value).join(' '));
};
const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result?.result?.value; };
const espera = ms => new Promise(r => setTimeout(r, ms));
let nav = 0;
const vai = async (hash = '') => { await send('Page.navigate', { url: APP + '?n=' + (++nav) + hash }); await espera(900); };
const tudo = () => ev(`window.__consulta.gerarTexto()`);
const campo = c => ev(`window.__consulta.textoCampo(${JSON.stringify(c)})`);
const clica = async sel => { const r = await ev(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}); if(!b) return 'NAO ACHOU'; b.click(); return 'ok';})()`);
  if (r !== 'ok') ok('ajudante achou ' + sel, false); return r; };
const digita = async (sel, v) => { const r = await ev(`(()=>{const i=document.querySelector(${JSON.stringify(sel)}); if(!i) return 'NAO ACHOU'; i.value=${JSON.stringify(v)}; i.dispatchEvent(new Event('input',{bubbles:true})); return 'ok';})()`);
  if (r !== 'ok') ok('ajudante achou ' + sel, false); return r; };
const tela = async (w, h, mobile, scale) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: scale, mobile });
let n = 0, falhas = 0, pulos = 0;
const ok = (nome, cond, info = '') => { n++; if (!cond) falhas++; console.log((cond ? '  ok   ' : ' FALHA ') + nome + (cond ? '' : '  → ' + info)); };
const pula = nome => { pulos++; console.log('  --   ' + nome + ' (pulado: nenhum quadro tem isso)'); };

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await tela(1280, 2600, false, 1);

/* ---------- carga ---------- */
await vai();
ok('dados do copiloto, códigos e quadros carregaram',
  await ev(`typeof QUEIXAS!=='undefined' && typeof FARMACOS_APS!=='undefined' && typeof PSICOFARMACOS!=='undefined' && typeof CODIGOS!=='undefined' && Array.isArray(QUADROS) && QUADROS.length>0`));
ok('ficha vazia → texto vazio', (await tudo()) === '');
ok('os cinco campos do sistema aparecem, cada um vazio', await ev(`[...document.querySelectorAll('#saida [data-campo]')].map(x=>x.dataset.campo).join(',')`) === 'qp,anamnese,ef,conduta,codigos');

/* ---------- ficha base: intocado fica FORA; ✗ é "nega"; caixa alta ---------- */
await clica('[data-tri="alergia"][data-v="nao"]');
let a = await campo('anamnese');
ok('alergia ✗ → "NEGA ALERGIA MEDICAMENTOSA."', a === 'NEGA ALERGIA MEDICAMENTOSA.', a);
ok('base intocada não vira "não avaliado"', !/AVALIADO/.test(await tudo()));
await clica('[data-tri="alergia"][data-v="nao"]');
ok('✗ clicado de novo desfaz', (await campo('anamnese')) === '');
await clica('[data-esc="sexo"][data-v="F"]'); await digita('[data-txt="idade"]', '50');
await clica('[data-tri="comorb"][data-v="sim"]'); await digita('[data-txt="comorb.d"]', 'HAS');
await clica('[data-tri="alergia"][data-v="nao"]');
await clica('[data-tri="etilismo"][data-v="sim"]'); await digita('[data-txt="etilismo.d"]', 'social');
await clica('[data-tri="tabagismo"][data-v="nao"]'); await clica('[data-esc="atfis"][data-v="sed"]');
a = await campo('anamnese');
ok('estilo da preceptora: linha de identificação', a.split('\n')[0] === 'PACIENTE DE 50 ANOS, PORTADORA DE HAS, NEGA ALERGIA MEDICAMENTOSA.', a);
ok('estilo da preceptora: linha HV', a.split('\n')[1] === 'HV: ETILISMO SOCIAL, NEGA TABAGISMO, SEDENTÁRIA.', a);
await clica('[data-esc="sexo"][data-v="M"]');
ok('sexo masculino muda a concordância (portador, não "portadoro")', /PORTADOR DE HAS/.test(await campo('anamnese')) && /SEDENTÁRIO/.test(await campo('anamnese')), await campo('anamnese'));
ok('comorbidade ✓ sem detalhe não deixa "de" pendurado', await (async () => {
  await digita('[data-txt="comorb.d"]', ''); const t = await campo('anamnese'); await digita('[data-txt="comorb.d"]', 'HAS'); return /REFERE COMORBIDADES/.test(t) && !/PORTADOR DE[ ,.]/.test(t); })());
await digita('[data-txt="hf"]', 'irmã com HAS; nega AVC ou infarto na família');
ok('HF entra com prefixo', /\nHF: IRMÃ COM HAS; NEGA AVC OU INFARTO NA FAMÍLIA\./.test(await campo('anamnese')), await campo('anamnese'));
await clica('[data-tri="meduso"][data-v="sim"]');
await digita('[data-row="meduso|0|nome"]', 'Losartana'); await digita('[data-row="meduso|0|dose"]', '50 mg (1-0-0)');
await clica('[data-add="meduso"]');
await digita('[data-row="meduso|1|nome"]', 'Hidroclorotiazida'); await digita('[data-row="meduso|1|dose"]', '25 mg (1-0-0)');
ok('medicação em uso no formato "EM USO: A / B"', /\nEM USO: LOSARTANA 50 MG \(1-0-0\) \/ HIDROCLOROTIAZIDA 25 MG \(1-0-0\)\./.test(await campo('anamnese')), await campo('anamnese'));
await digita('textarea[data-txt="exames"]', 'USG abdome total: esteatose grau 1\nLab: Hb 11,1 / Ht 35,3');
a = await campo('anamnese');
ok('exames trazidos: uma linha por linha digitada, a 1ª com "AOS EXAMES:"', /\nAOS EXAMES: USG ABDOME TOTAL: ESTEATOSE GRAU 1\.\nLAB: HB 11,1 \/ HT 35,3\./.test(a), a);
ok('texto inteiro em caixa alta', (await tudo()) === (await tudo()).toLocaleUpperCase('pt-BR'));

/* ---------- exame físico: medidas ---------- */
await digita('[data-txt="sv.pa"]', '150x95 mmHg'); await digita('[data-txt="sv.fc"]', '78');
await digita('[data-txt="med.peso"]', '70'); await digita('[data-txt="med.alt"]', '1,65');
const e1 = await campo('ef');
ok('sinais vitais sem unidade repetida', /^PA 150X95 MMHG, FC 78 BPM\./.test(e1), e1);
ok('IMC calculado e altura na unidade digitada', /PESO 70 KG, ALTURA 1,65 M, IMC 25,7 KG\/M²\./.test(e1), e1);
ok('nenhum sinal vital vazio vira "não aferido"', !/AFERID/.test(e1));
await vai();
await clica('[data-esc="sexo"][data-v="F"]'); await digita('[data-txt="idade"]', '8 meses');
await digita('[data-txt="med.peso"]', '8,65'); await digita('[data-txt="med.alt"]', '76');
const e2 = await campo('ef');
ok('criança: escore-z da OMS por idade (mesmos números dos testes do copiloto)',
  /PESO 8,65 KG \(Z \+0,69\), COMPRIMENTO 76 CM \(Z \+3,05\), IMC 15,0 KG\/M² \(Z −1,33\)/.test(e2), e2);

/* ---------- conduta: prescrição com chip do registro, e "outro" ---------- */
await vai();
const comChip = await ev(`(()=>{ for (const R of [FARMACOS_APS, PSICOFARMACOS]) for (const c of R.classes) for (const f of c.farmacos)
  if (!f.v && (f.dose||[]).some(d=>/[0-9]/.test(d.val) && /\\b(mg|mcg|UI|mL|g)\\b/i.test(d.val))) return f.id; return null; })()`);
await ev(`(()=>{const s=document.querySelector('select[data-presc-f]'); s.value=${JSON.stringify(comChip)}; s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
ok('fármaco do registro mostra referências de dose como botão, com fonte', await ev(`document.querySelectorAll('.chip').length>0 && [...document.querySelectorAll('.chip small')].every(s=>s.textContent.trim().length>5)`));
await clica('.chip');
const dChip = await ev(`document.querySelector('input[data-presc="dose"]').value`);
ok('o chip preenche a posologia', !!dChip && /[0-9]/.test(dChip), dChip);
let c1 = await campo('conduta');
ok('prescrição: "PRESCREVO:" e uma linha por fármaco', /^PRESCREVO:\n.+ .*[0-9]/.test(c1), c1);
await clica('[data-presc-add="1"]');
await ev(`(()=>{const s=document.querySelectorAll('select[data-presc-f]')[1]; s.value='__outro'; s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
await digita('input[data-presc="nome"][data-i="1"]', 'Omeprazol');
c1 = await campo('conduta');
ok('fármaco fora do registro entra digitado, com dose vazia "___"', /\nOMEPRAZOL ___$/.test(c1), c1);
await digita('[data-txt="oriento"]', 'dieta e atividade física'); await clica('[data-esc="orientgerais"][data-v="og"]');
await digita('[data-txt="retorno"]', 'em 30 dias com exames');
c1 = await campo('conduta');
ok('conduta no formato da preceptora', /^ORIENTO SOBRE DIETA E ATIVIDADE FÍSICA\./.test(c1) && /\nORIENTAÇÕES GERAIS\./.test(c1) && /\nRETORNO EM 30 DIAS COM EXAMES\.$/.test(c1), c1);
/* APS II: com o quadro do climatério marcado, a fluoxetina põe primeiro a linha do fogacho (a `linha` do guia) */
await vai();
const qClima = await ev(`(QUADROS.find(q=>/climat/i.test(q.id))||{}).id`);
await clica(`[data-esc="quadros"][data-v="${qClima}"]`);
await ev(`(()=>{const s=document.querySelector('select[data-presc-f]'); s.value='fluoxetina'; s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
const climaFluox = await ev(`(document.querySelector('.chip b')||{}).textContent`);
ok('quadro Climatério → fluoxetina: o 1º botão de dose é "Climatério — fogacho"', /^Climatério — fogacho/.test(climaFluox), climaFluox);

/* ---------- seletor: Idade no topo, quatro gavetas, botão de sintoma, Marcados (innerText vem vazio em <details> fechado: textContent) ---------- */
await vai();
const SELD = await ev(`SELETOR.gavetas.map(g=>({id:g.id, sub:g.sub, v:new Set([].concat(...g.grupos.map(gr=>[].concat(...gr.botoes.map(b=>b.q?[b.q]:b.qs))))).size}))`);
const GAV = await ev(`[...document.querySelectorAll('#q-miolo details.gaveta')].map(d=>({id:d.dataset.gaveta, open:d.open,
  s:d.querySelector('summary').textContent, cont:d.querySelector('.cont').textContent}))`);
ok('seletor: quatro gavetas na ordem', GAV.map(g => g.id).join() === 'rotina,queixa,cronico,exame', GAV.map(g => g.id).join());
ok('seletor: o summary de cada gaveta traz o subtítulo do dado', GAV.length === 4 && GAV.every((g, i) => g.s.includes(SELD[i].sub)), JSON.stringify(GAV.map(g => g.s)));
ok('seletor: todas fechadas na carga', GAV.every(g => !g.open));
ok('seletor: contador conta quadros distintos', GAV.map(g => g.cont.trim()).join('|') === '10 de 10|33 de 33|15 de 15|14 de 14', GAV.map(g => g.cont).join('|'));
const dvs = await ev(`[...new Set([...document.querySelectorAll('#q-miolo [data-esc="quadros"][data-v]')].map(b=>b.dataset.v))].sort().join()`);
const idsQ = await ev(`QUADROS.map(q=>q.id).sort().join()`);
ok('seletor: todo quadro tem botão no DOM com idade vazia', dvs === idsQ, dvs);
const aberto = g => ev(`document.querySelector('details[data-gaveta="${g}"]').open`);
await clica(`details[data-gaveta="exame"] > summary`); await espera(80);
ok('seletor: um toque abre a gaveta', await aberto('exame'));
await clica(`details[data-gaveta="exame"] [data-esc="quadros"][data-v="has-dm"]`); await espera(80);
const blocoDm = await ev(`(()=>{const it=Object.values(QUADROS.find(q=>q.id==='has-dm').blocos)[0].itens.find(i=>i.id);
  return !!document.querySelector('#secoes [data-bloco="'+it.id+'"]');})()`);
ok('seletor: marcar põe o bloco do quadro na ficha', blocoDm);
ok('gaveta: marcar fecha a gaveta onde se marcou', !(await aberto('exame')));
const pres = await ev(`[...document.querySelectorAll('#q-miolo [data-esc="quadros"][data-v="has-dm"]')].map(b=>b.getAttribute('aria-pressed'))`);
ok('seletor: marcado num lugar aparece marcado nos outros', pres.length >= 3 && pres.every(x => x === 'true'), pres.join());
ok('gaveta: com marcado, nenhuma abre sozinha', !(await aberto('queixa')) && !(await aberto('cronico')));
const sumQ = g => ev(`document.querySelector('details[data-gaveta="${g}"] > summary').textContent`);
ok('gaveta: summary conta marcados (has-dm em queixa, crônico e exame)', (await Promise.all(['queixa','cronico','exame'].map(sumQ))).every(t => t.includes('· 1 marcado')), (await sumQ('queixa')));
ok('gaveta: sem marcado, summary sem contador', !(await sumQ('rotina')).includes('marcad'));
const marc = await ev(`document.getElementById('q-marcados').textContent`);
ok('seletor: Marcados mostra o nome do quadro', /HAS \/ DM/.test(marc), marc);
await clica(`#q-marcados [data-marcado="has-dm"]`); await espera(80);
ok('seletor: "×" de quadro sem resposta desmarca', (await ev(`(S=>JSON.stringify(window.__consulta.estado().quadros||[]))()`)) === '[]');
/* marcar pelo rótulo "Açúcar alto no exame" e responder algo: o × pede confirmação */
await ev(`[...document.querySelectorAll('details[data-gaveta="exame"] [data-esc="quadros"]')].find(b=>b.textContent.indexOf('Açúcar alto no exame')===0).click()`); await espera(80);
ok('seletor: marcar pelo rótulo "Açúcar alto no exame" põe HAS / DM em Marcados', /HAS \/ DM/.test(await ev(`document.getElementById('q-marcados').textContent`)));
await ev(`(()=>{const q=QUADROS.find(q=>q.id==='has-dm'); const it=Object.values(q.blocos)[0].itens.find(i=>i.tipo==='tri'); document.querySelector('#secoes [data-tri="'+it.id+'"][data-v="sim"]').click();})()`); await espera(80);
const dlgM = dialogos.length;
await clica(`#q-marcados [data-marcado="has-dm"]`); await espera(80);
ok('seletor: "×" de quadro com resposta pede confirmação', dialogos.length === dlgM + 1, dialogos.slice(dlgM).join());
await vai();
await clica(`details[data-gaveta="rotina"] > summary`); await clica(`details[data-gaveta="exame"] > summary`); await espera(80);
await clica(`details[data-gaveta="rotina"] [data-esc="quadros"][data-v="rastreamento"]`); await espera(80);
ok('gaveta: marcar fecha todas', !(await ev(`[...document.querySelectorAll('details.gaveta')].some(d=>d.open)`)));
await clica(`details[data-gaveta="queixa"] > summary`); await espera(80);
await clica(`#q-marcados [data-marcado="rastreamento"]`); await espera(80);
ok('gaveta: desmarcar não fecha', await aberto('queixa'));
await clica(`details[data-gaveta="exame"] > summary`); await espera(80);
await clica(`details[data-gaveta="exame"] [data-esc="quadros"][data-v="anemia"]`); await espera(80);
await clica(`details[data-gaveta="queixa"] > summary`); await clica(`details[data-gaveta="queixa"] > summary`); await espera(80);
await clica(`#q-marcados [data-marcado="anemia"]`); await espera(80);
ok('seletor: gaveta fechada à mão continua fechada quando a tela redesenha', !(await aberto('queixa')));
/* foco da revisão 1: segundo quadro, por gaveta reaberta e pela busca */
await vai(); await digita('[data-txt="idade"]', '45');
await clica(`details[data-gaveta="queixa"] > summary`); await clica(`details[data-gaveta="queixa"] [data-esc="quadros"][data-v="cefaleia"]`); await espera(80);
await clica(`details[data-gaveta="cronico"] > summary`); await clica(`details[data-gaveta="cronico"] [data-esc="quadros"][data-v="has-dm"]`); await espera(80);
ok('gaveta: 2º quadro fecha de novo e os dois ficam em Marcados', !(await ev(`[...document.querySelectorAll('details.gaveta')].some(d=>d.open)`)) &&
  (await ev(`[...document.querySelectorAll('#q-marcados [data-marcado]')].map(b=>b.dataset.marcado).sort().join()`)) === 'cefaleia,has-dm');
ok('gaveta: summary com dois marcados', (await sumQ('queixa')).includes('· 2 marcados'), await sumQ('queixa'));
await digita('#q-busca', 'coceira'); await espera(80);
await clica('#q-resultados [data-esc="quadros"][data-v="dermatoses-comuns"]'); await espera(80);
ok('gaveta: marcar pela busca devolve as gavetas fechadas', (await ev(`document.querySelectorAll('details.gaveta').length`)) === 4 && !(await ev(`[...document.querySelectorAll('details.gaveta')].some(d=>d.open)`)));
ok('etiqueta: idade 45 sem "adulto"', (await ev(`[...document.querySelectorAll('#q-miolo .etq')].filter(e=>e.textContent==='adulto').length`)) === 0);
ok('etiqueta: idade 45, climatério mantém "≥ 40 a"', (await ev(`[...document.querySelectorAll('#q-miolo [data-v="climaterio"] .etq')].map(e=>e.textContent).join()`)).includes('≥ 40 a'));
await digita('[data-txt="idade"]', '14'); await espera(80);
ok('etiqueta: idade 14 com "adulto"', (await ev(`[...document.querySelectorAll('#q-miolo [data-v="cefaleia"] .etq')].some(e=>e.textContent==='adulto')`)));
await vai();
const SINT = await ev(`(()=>{const d=document.querySelector('details.sint[data-sintoma="tosse"]'); if(!d) return null;
  return [...d.querySelectorAll('[data-esc="quadros"]')].map(b=>({v:b.dataset.v, g:(b.nextElementSibling||{}).textContent||''}));})()`);
ok('seletor: sintoma abre os candidatos (tosse tem 5, cada um com o nome do guia)', SINT && SINT.length === 5 && SINT.every(x => x.g.trim().length > 0), JSON.stringify(SINT));
const idadeN = await ev(`[document.querySelectorAll('[data-txt="idade"]').length, !!document.querySelector('#q-cabeca [data-txt="idade"]')].join()`);
ok('seletor: Idade só no topo', idadeN === '1,true', idadeN);
await clica('[data-esc="quadros"][data-v="has-dm"]'); await espera(80);
const ordem = await ev(`(()=>{const rf=document.querySelector('#q-miolo details.rf'), g=document.querySelector('#q-miolo details.gaveta');
  return !!rf && !!(rf.compareDocumentPosition(g) & Node.DOCUMENT_POSITION_FOLLOWING);})()`);
ok('seletor: Não perder vem antes das gavetas', ordem);
await ev(`document.querySelector('details[data-gaveta="rotina"]').open=true`); await espera(50);
await clica('#bt-limpar'); await espera(80);
ok('seletor: Nova consulta fecha as gavetas', (await ev(`[...document.querySelectorAll('#q-miolo details.gaveta')].every(d=>!d.open)`)));
/* ---------- filtro pela idade: esconde com rastro e avisa ---------- */
const idade = v => digita('[data-txt="idade"]', v);
const visivel = id => ev(`[...document.querySelectorAll('#q-miolo [data-esc="quadros"][data-v="${id}"]')].filter(b=>!b.classList.contains('fora') && !b.closest('#q-marcados')).length`);
const tcont = sel => ev(`(document.querySelector(${JSON.stringify(sel)})||{}).textContent||'NAO ACHOU'`);
const revela = async sel => { await clica(sel); await espera(80); };
const foras = id => ev(`(()=>{const b=document.querySelector('#q-miolo button.fora[data-v="${id}"]'); if(!b) return null;
  const w=b.parentElement; return {txt:w.textContent, botoes:[...w.querySelectorAll('button[data-esc="quadros"]')].map(x=>x.dataset.v).filter(v=>v!=='${id}')};})()`);
const MC = '[data-grupo="cabeca"] > .pills > [data-mostrar]';
await vai(); await idade('6'); await espera(80);
ok('idade 6: cefaleia não visível', (await visivel('cefaleia')) === 0);
ok('idade 6: rastro do grupo cabeca', (await tcont(MC)).trim() === '4 quadros escondidos pela idade (6 anos) — mostrar', await tcont(MC));
await revela(MC);
ok('idade 6: mostrar revela 4 botões .fora', await ev(`document.querySelectorAll('[data-grupo="cabeca"] button.fora').length`) === 4);
const fc = await foras('cefaleia');
ok('idade 6: aviso de cefaleia (roteiro + sem quadro de criança)', fc && fc.txt.includes('roteiro escrito para 12 anos ou mais') && fc.txt.includes('ainda não há quadro de criança para esta queixa'), JSON.stringify(fc));
ok('idade 6: ivas e pneumonia visíveis, crianca-2-10 visível', (await visivel('ivas')) > 0 && (await visivel('pneumonia')) > 0 && (await visivel('crianca-2-10')) > 0);
ok('idade 6: .cont da Queixa = 2 de 33', (await tcont('details[data-gaveta="queixa"] .cont')).trim() === '2 de 33', await tcont('details[data-gaveta="queixa"] .cont'));
await vai(); await idade('3'); await revela('[data-grupo="barriga"] > .pills > [data-mostrar]');
const fd = await foras('diarreia-aguda');
await revela(MC); const fh = await foras('cefaleia');
ok('idade 3: diarreia-aguda indica o AIDPI (botão que marca crianca-doente)', fd && fd.botoes.join() === 'crianca-doente', JSON.stringify(fd));
ok('idade 3: cefaleia sem botão AIDPI, com texto de perigo', fh && fh.botoes.length === 0 && fh.txt.includes('sinais gerais de perigo: Criança doente (AIDPI)'), JSON.stringify(fh));
await vai(); await idade('1 mes'); await revela(MC);
const f1 = await foras('cefaleia');
ok('idade 1 mes: cefaleia → menor de 2 meses, marca puericultura, sem AIDPI', f1 && f1.txt.includes('não há roteiro de queixa para esta idade') && f1.botoes.join() === 'puericultura', JSON.stringify(f1));
/* revisão do Grok, item 15: menor de 2 meses em quadro que começa aos 2 meses (ivas, pneumonia) */
{ const abreTudo = async () => { for (let t = 0; t < 60; t++) { const m = await ev(`(()=>{const b=[...document.querySelectorAll('[data-mostrar][aria-expanded="false"]')][0]; if(!b) return 0; b.click(); return 1;})()`); if (!m) break; } };
  await abreTudo();
  for (const qid of ['pneumonia', 'ivas', 'climaterio']) { const fp = await foras(qid);
    ok(`grok 15: idade 1 mes, ${qid} revelado → "não há roteiro de queixa… referir" e botão de puericultura`,
      fp && fp.txt.includes('não há roteiro de queixa para esta idade; com sinal do Não perder, referir') && fp.botoes.join() === 'puericultura', JSON.stringify(fp)); }
  await vai(); await idade('3'); await abreTudo(); const fcl = await foras('climaterio');
  ok('grok 15: idade 3, climatério revelado segue só com o aviso da faixa (sem puericultura)', fcl && fcl.txt.includes('roteiro escrito para 40 anos ou mais') && fcl.botoes.length === 0, JSON.stringify(fcl)); }
await vai(); await idade('14'); await espera(80);
ok('idade 14: cefaleia e prenatal visíveis', (await visivel('cefaleia')) > 0 && (await visivel('prenatal')) > 0);
ok('idade 14: aviso do topo', (await tcont('#q-aviso-idade')).trim() === '12 a 17 anos: quadros de adulto — conferir a dose', await tcont('#q-aviso-idade'));
ok('idade 14: eco', (await tcont('#q-eco')).trim() === 'lido: 14 anos — adolescente', await tcont('#q-eco'));
/* revisão do Grok, item 17: semAvisoAdol tira o aviso do topo quando só há pré-natal/puerpério marcado */
{ const topo = () => ev(`document.getElementById('q-aviso-idade').textContent.trim()`);
  const ADOL = '12 a 17 anos: quadros de adulto — conferir a dose';
  await clica('[data-esc="quadros"][data-v="prenatal"]'); await espera(80);
  ok('grok 17: idade 14, só pré-natal marcado → sem o aviso de quadros de adulto', (await topo()) === '', await topo());
  await clica('[data-esc="quadros"][data-v="puerperio"]'); await espera(80);
  ok('grok 17: idade 14, pré-natal + puerpério → sem o aviso', (await topo()) === '', await topo());
  await clica('[data-esc="quadros"][data-v="cefaleia"]'); await espera(80);
  ok('grok 17: idade 14, pré-natal + cefaleia → aviso volta', (await topo()) === ADOL, await topo());
  await idade('15'); await espera(80);
  ok('grok 17: idade trocada com cefaleia marcada → aviso segue', (await topo()) === ADOL, await topo());
  for (const q of ['cefaleia', 'puerperio']) { await clica(`#q-miolo [data-esc="quadros"][data-v="${q}"]`); await espera(80); }
  await idade('16'); await espera(80);
  ok('grok 17: de volta a só pré-natal, idade redigitada → sem o aviso', (await topo()) === '', await topo());
  await clica('#q-miolo [data-esc="quadros"][data-v="prenatal"]'); await espera(80);
  ok('grok 17: nenhum quadro marcado → aviso volta', (await topo()) === ADOL, await topo()); }
await vai(); await idade('45'); await espera(80);
ok('idade 45: idoso escondido com rastro', (await visivel('idoso')) === 0 && await ev(`!!document.querySelector('[data-grupo="rotina"] > .pills > [data-mostrar]')`));
await revela('[data-grupo="rotina"] > .pills > [data-mostrar]');
const fi = await foras('idoso');
ok('idade 45: idoso revelado avisa 60 anos ou mais', fi && fi.txt.includes('roteiro escrito para 60 anos ou mais'), JSON.stringify(fi));
await vai(); await idade('oito meses'); await espera(80);
ok('idade não entendida: eco', (await tcont('#q-eco')).trim() === 'não entendi a idade');
ok('idade não entendida: cefaleia escondida, rastro diz (idade não entendida)', (await visivel('cefaleia')) === 0 && /\(idade não entendida\) — mostrar/.test(await tcont(MC)), await tcont(MC));
await vai(); await idade('30'); await idade(''); await espera(80);
ok('idade vazia: todos visíveis, cefaleia com etiqueta adulto', (await ev(`document.querySelectorAll('#q-miolo [data-mostrar]').length`)) === 0 && (await visivel('cefaleia')) > 0 &&
  /adulto/.test(await ev(`document.querySelector('#q-miolo [data-v="cefaleia"]').textContent`)));
await vai(); await idade('30'); await clica('[data-esc="quadros"][data-v="cefaleia"]'); await idade('6'); await espera(80);
ok('quadro marcado sobrevive à idade que não cabe', await ev(`window.__consulta.estado().quadros.indexOf('cefaleia')>-1`) && await ev(`!!document.querySelector('#q-marcados [data-marcado="cefaleia"]')`));
ok('quadro marcado fora da faixa: aviso junto do título do bloco na Anamnese', await ev(`!!document.querySelector('#s-anamnese .rotulo + .aviso-faixa')`));
await vai();
await ev(`document.querySelector('[data-txt="idade"]').focus()`);
await digita('[data-txt="idade"]', '2'); const f2a = await ev(`document.activeElement.dataset.txt`);
await digita('[data-txt="idade"]', '28'); const f2b = await ev(`document.activeElement.dataset.txt`);
ok('foco: o campo de idade continua em foco depois de digitar', f2a === 'idade' && f2b === 'idade', f2a + ',' + f2b);
await vai(); await clica('[data-esc="quadros"][data-v="cefaleia"]');
let sujo = false;
for (const v of ['6', '14', 'oito meses']) { await idade(v); await espera(40); if (/ROTEIRO|AINDA NÃO HÁ|CONFERIR|NÃO ENTENDI/.test(await tudo())) sujo = true; }
ok('aviso de idade não entra no texto gerado', !sujo);
await vai(); await ev(`SELETOR.quadros.cefaleia.crianca = 'crianca-2-10'`); await idade('6'); await revela(MC);
const fg = await foras('cefaleia');
ok('gancho do projeto B: cefaleia.crianca marca crianca-2-10 e não diz "ainda não há"', fg && fg.botoes.join() === 'crianca-2-10' && !fg.txt.includes('ainda não há quadro de criança'), JSON.stringify(fg));
await vai(); await idade('8'); await espera(80);
await clica('details.sint[data-sintoma="falta-de-ar"] > summary'); await espera(80);
ok('foco da revisão 2: falta de ar aos 8 anos tem rastro dentro do sintoma', await ev(`!!document.querySelector('details.sint[data-sintoma="falta-de-ar"] [data-mostrar]')`));
await vai(); await idade('6'); await revela(MC);
await idade('30'); await espera(80);
ok('foco da revisão 3: idade corrigida limpa os "mostrar" (nenhum .fora)', await ev(`document.querySelectorAll('#q-miolo .fora').length`) === 0);
await idade('6'); await espera(80);
ok('foco da revisão 3: idade 6 de novo exige "mostrar"', await ev(`document.querySelectorAll('#q-miolo .fora').length`) === 0 && /mostrar$/.test((await tcont(MC)).trim()));
/* ---------- "Idade em meses" (campo dentro do bloco da puericultura) no filtro e nos avisos ---------- */
const meses = v => digita('[data-txt="meses"]', v);
const naoUsado = () => ev(`(()=>{const i=document.querySelector('#secoes [data-txt="meses"]'); const n=i && i.parentElement.querySelector('.nao-usado'); return n ? n.textContent : 'NAO ACHOU';})()`);
const avisoBloco = id => ev(`(()=>{const r=document.querySelector('#secoes [data-aviso-q="${id}"]'); const n=r && r.nextElementSibling; return n && n.classList.contains('aviso-faixa') ? n.textContent : '';})()`);
await vai(); await clica('[data-esc="quadros"][data-v="puericultura"]'); await espera(80);
ok('meses: sem nada digitado, não há "não usado no filtro"', (await naoUsado()) === '', await naoUsado());
await idade('30'); await espera(80); await meses('18'); await espera(80);
ok('meses: idade 30 + meses 18 → "não usado no filtro" ao lado do item meses', (await naoUsado()) === 'não usado no filtro', await naoUsado());
ok('meses: com os dois preenchidos o filtro segue a idade do topo (eco 30 anos, cefaleia visível)', (await tcont('#q-eco')).trim() === 'lido: 30 anos' && (await visivel('cefaleia')) > 0, await tcont('#q-eco'));
await meses(''); await espera(80);
ok('meses: apagado, o "não usado no filtro" some', (await naoUsado()) === '', await naoUsado());
await meses('18'); await idade(''); await espera(80);
ok('meses: idade apagada, o "não usado no filtro" some e o meses passa a valer', (await naoUsado()) === '' && (await tcont('#q-eco')).trim() === 'lido: 18 meses — criança', (await naoUsado()) + ' | ' + await tcont('#q-eco'));
await idade('30'); await espera(80);
ok('meses: idade digitada depois do meses → "não usado no filtro" volta', (await naoUsado()) === 'não usado no filtro', await naoUsado());
ok('meses: "não usado no filtro" não entra no texto gerado', !/USADO NO FILTRO/i.test(await tudo()));
await vai(); await clica('[data-esc="quadros"][data-v="puericultura"]'); await clica('[data-esc="quadros"][data-v="cefaleia"]'); await espera(80);
ok('meses: antes de digitar, o bloco da cefaleia não tem aviso', (await avisoBloco('cefaleia')) === '');
await meses('18'); await espera(80);
ok('meses: idade vazia + meses 18 → eco "lido: 18 meses — criança"', (await tcont('#q-eco')).trim() === 'lido: 18 meses — criança', await tcont('#q-eco'));
ok('meses: o filtro age como 18 meses (cefaleia escondida com rastro, puericultura visível)', (await visivel('cefaleia')) === 0 && (await visivel('puericultura')) > 0 &&
  (await tcont(MC)).trim() === '4 quadros escondidos pela idade (18 meses) — mostrar', await tcont(MC));
ok('meses: o bloco da cefaleia marcada ganha o aviso de faixa, o da puericultura não', (await avisoBloco('cefaleia')).includes('roteiro escrito para 12 anos ou mais') && (await avisoBloco('puericultura')) === '', await avisoBloco('cefaleia'));
await meses('200'); await espera(80);
ok('meses: 200 meses → aviso do topo de adolescente; aviso troca de bloco (sai da cefaleia, entra na puericultura)', (await tcont('#q-aviso-idade')).trim() === '12 a 17 anos: quadros de adulto — conferir a dose' &&
  (await avisoBloco('cefaleia')) === '' && (await avisoBloco('puericultura')).includes('roteiro escrito para do nascimento aos 2 anos'), (await tcont('#q-aviso-idade')) + ' | ' + await avisoBloco('puericultura'));
ok('meses: um aviso só por bloco depois de várias digitações', await ev(`(()=>{const t=document.querySelectorAll('#secoes [data-aviso-q="puericultura"]').length; return t > 0 && document.querySelectorAll('#secoes .aviso-faixa').length === t;})()`));
await meses(''); await espera(80);
ok('meses: apagado → eco, aviso do topo e avisos dos blocos somem', (await tcont('#q-eco')).trim() === 'NAO ACHOU' && (await tcont('#q-aviso-idade')).trim() === 'NAO ACHOU' && (await avisoBloco('cefaleia')) === '' && (await avisoBloco('puericultura')) === '');
await vai(); await clica('[data-esc="quadros"][data-v="puericultura"]'); await espera(80);
await ev(`(window.__cm = document.querySelector('#secoes [data-txt="meses"]')).focus()`);
await meses('1'); const fm1 = await ev(`document.activeElement === window.__cm && document.activeElement.dataset.txt`);
await meses('18'); const fm2 = await ev(`document.activeElement === window.__cm && document.activeElement.dataset.txt`);
await idade('30'); await ev(`(window.__cm = document.querySelector('#secoes [data-txt="meses"]')).focus()`);
await meses('19'); const fm3 = await ev(`document.activeElement === window.__cm && document.activeElement.dataset.txt`);
ok('foco: o campo meses continua em foco (o mesmo nó) depois de digitar, com e sem idade no topo', fm1 === 'meses' && fm2 === 'meses' && fm3 === 'meses', [fm1, fm2, fm3].join());
ok('foco: o valor digitado em meses fica no campo', await ev(`window.__cm.value`) === '19');
await vai(); await idade('30'); await clica('details[data-gaveta="queixa"] > summary'); await espera(80);
await clica('details.sint[data-sintoma="tosse"] > summary'); await espera(80);
await clica('details.sint[data-sintoma="tosse"] [data-esc="quadros"][data-v="tosse-cronica"]'); await espera(80);
ok('sintoma: marcar um candidato fecha o sintoma e a gaveta', !(await ev(`document.querySelector('details.sint[data-sintoma="tosse"]').open`)) && !(await ev(`document.querySelector('details[data-gaveta="queixa"]').open`)));
await clica('#bt-limpar'); await espera(80);
await clica('details[data-gaveta="queixa"] > summary'); await espera(80);
ok('Nova consulta fecha os sintomas abertos', await ev(`[...document.querySelectorAll('details.sint')].every(d=>!d.open)`));
await vai();   // os testes de código começam sem quadro marcado

/* ---------- prescrição por idade: botões de dose pela faixa de cada linha ---------- */
const farm = id => ev(`(()=>{const s=document.querySelector('select[data-presc-f]'); s.value=${JSON.stringify(id)}; s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
const chips = () => ev(`[...document.querySelectorAll('.presc .chip b')].map(b=>b.textContent)`);
const avisosDose = () => ev(`[...document.querySelectorAll('.aviso-dose')].map(p=>p.textContent.trim())`);
const marca = async qid => { await clica(`[data-esc="quadros"][data-v="${qid}"]`); await espera(60); };
const comIdade = async (idd, quadros, fid) => { await vai(); for (const q of quadros) await marca(q); await idade(idd); await espera(80); if (fid) { await farm(fid); await espera(60); } };
const DOSE_ADULTO = 'sem idade: as doses incluem as de adulto';
const DOSE_CRIANCA = 'criança: não há linha de dose para esta idade neste cartão; calcular pelo peso de hoje';
const DOSE_ADOL = 'adolescente: conferir no cartão se o fármaco e a dose valem para a idade e o peso';
let cs;
await comIdade('7', ['ivas'], 'penicilina-benzatina'); cs = await chips();
ok('idade 7, ivas, penicilina benzatina: fica "acima de 5 anos (CAB 28)", some "2 meses a 5 anos"',
  cs.some(t => t.endsWith('criança acima de 5 anos, adolescente e adulto (CAB 28)')) && !cs.some(t => t.startsWith('Criança de 2 meses a 5 anos')), JSON.stringify(cs));
{ const tocada = cs.find(t => t.includes('acima de 5 anos'));
  const dl = await ev(`(()=>{for (const R of [FARMACOS_APS, PSICOFARMACOS]) for (const c of R.classes) for (const f of c.farmacos) if (f.id==='penicilina-benzatina') return f.dose.filter(d=>d.rot===${JSON.stringify(tocada)}).map(d=>d.val); return null;})()`);
  await ev(`[...document.querySelectorAll('.presc .chip')].find(b=>b.querySelector('b').textContent.includes('acima de 5 anos')).click()`);
  const esperado = dl[0].split(' — ')[0].replace(/,\s+(para|porque|pois)\s[\s\S]*$/i, '');
  ok('o toque no chip grava a linha certa (índice em f.dose, não na lista filtrada)', await ev(`document.querySelector('input[data-presc="dose"]').value`) === esperado, esperado); }
await comIdade('3', ['ivas'], 'beclometasona'); cs = await chips();
ok('idade 3, ivas, beclometasona: nenhum chip "6 a 11 anos"', !cs.some(t => t.includes('6 a 11 anos')), JSON.stringify(cs));
await comIdade('6', ['cefaleia'], 'ibuprofeno');
ok('idade 6, cefaleia, ibuprofeno: 0 chips e aviso "criança"', (await chips()).length === 0 && (await avisosDose()).join('|') === DOSE_CRIANCA, JSON.stringify([await chips(), await avisosDose()]));
await farm('talidomida');
ok('idade 6, fármaco de "Outros fármacos": 0 chips e aviso "criança"', (await chips()).length === 0 && (await avisosDose()).join('|') === DOSE_CRIANCA, JSON.stringify([await chips(), await avisosDose()]));
ok('idade 6, cefaleia marcada: optgroup do quadro leva "(escrito para adulto)"', await ev(`[...document.querySelectorAll('select[data-presc-f] optgroup')].some(g=>g.label.includes('(escrito para adulto)'))`));
await comIdade('8', [], null);
{ for (let t = 0; t < 40; t++) { const m = await ev(`(()=>{const b=[...document.querySelectorAll('[data-mostrar][aria-expanded="false"]')][0]; if(!b) return 0; b.click(); return 1;})()`); if (!m) break; }
  ok('idade 8, asma revelada: o botão tem .tem-dose "tem dose para esta idade"', await ev(`(()=>{const b=document.querySelector('button.fora[data-v="asma"]'); const t=b&&b.querySelector('.tem-dose'); return !!t && t.textContent.trim()==='tem dose para esta idade';})()`));
  ok('idade 8: botão fora da faixa sem fármaco com linha para a idade não leva .tem-dose', await ev(`[...document.querySelectorAll('button.fora')].some(b=>!b.querySelector('.tem-dose'))`));
  await clica('button.fora[data-v="asma"]'); await espera(80); await farm('beclometasona'); cs = await chips();
  ok('idade 8, asma marcada, beclometasona: só chips "6 a 11 anos"', cs.length > 0 && cs.every(t => t.includes('6 a 11 anos')), JSON.stringify(cs)); }
await comIdade('1 mes', ['puericultura'], null);
{ const ids = await ev(`(()=>{const o=[]; for (const R of [FARMACOS_APS, PSICOFARMACOS]) for (const c of R.classes) for (const f of c.farmacos) o.push(f.id); return o;})()`);
  /* o brief pedia 0 chips, mas a tabela tem linhas de criança desde 0 meses ("Criança abaixo de 10 anos…", violência sexual por peso):
     o que vale é que nenhum chip tenha faixa que exclua 1 mês */
  let tot = 0; const ruins = [];
  for (const fid of ids) { await farm(fid); for (const rot of await chips()) { tot++;
    const fx = await ev(`SEL.faixaLinha(${JSON.stringify(rot)}, SELETOR)`);
    if (!(fx.peso || (fx.de <= 1 && (fx.ate === null || fx.ate > 1)))) ruins.push(fid + ': ' + rot); } }
  ok('idade "1 mes", puericultura: todo chip tem faixa que inclui 1 mês (nenhum de 2 meses+, gestante ou adulto)', tot > 0 && ruins.length === 0, ruins.slice(0, 3).join(' | ') + ' (' + tot + ' chips)'); }
for (const idd of ['11', '15']) {
  await comIdade(idd, ['prenatal'], 'sulfato-ferroso'); cs = await chips();
  ok(`pré-natal aos ${idd}, sulfato ferroso: há "Gestante sem anemia" e nenhum "não gestante"`, cs.some(t => t.startsWith('Gestante sem anemia')) && !cs.some(t => /não gestante/i.test(t)), JSON.stringify(cs));
}
await comIdade('15', [], 'sulfato-ferroso'); cs = await chips();
ok('idade 15, sem Pré-natal marcado: nenhum chip começa por "Gestante"', !cs.some(t => t.startsWith('Gestante')), JSON.stringify(cs));
await comIdade('14', ['cefaleia'], 'ibuprofeno');
ok('idade 14, cefaleia, ibuprofeno: há chips e aviso "adolescente"', (await chips()).length > 0 && (await avisosDose()).join('|') === DOSE_ADOL, JSON.stringify([await chips(), await avisosDose()]));
await comIdade('15', ['hanseniase'], 'talidomida'); cs = await chips();
ok('idade 15, hanseníase, talidomida: nenhum chip "18 anos ou mais"', !cs.some(t => t.includes('18 anos ou mais')), JSON.stringify(cs));
await comIdade('', ['cefaleia'], 'paracetamol'); await ev(`document.querySelector('.presc .chip').click()`); await espera(60);
{ const d0 = await ev(`document.querySelector('input[data-presc="dose"]').value`);
  await idade('9'); await espera(80);
  const d1 = await ev(`document.querySelector('input[data-presc="dose"]').value`), av = (await avisosDose()).join('|'), tx = await tudo();
  ok('dose antes da idade: o campo mantém o valor', !!d0 && d1 === d0, d0 + ' → ' + d1);
  ok('dose antes da idade: aviso "dose escolhida antes da idade: conferir"', av.includes('dose escolhida antes da idade: conferir'), av);
  ok('dose antes da idade: o texto gerado tem a dose e nenhum "CONFERIR"', tx.includes(d0.toLocaleUpperCase('pt-BR')) && !/CONFERIR/.test(tx), tx); }
await comIdade('', [], 'paracetamol');
{ const total = await ev(`(()=>{for (const R of [FARMACOS_APS, PSICOFARMACOS]) for (const c of R.classes) for (const f of c.farmacos) if (f.id==='paracetamol') return f.dose.filter(d=>/[0-9]/.test(d.val) && /\\b(mg|mcg|UI|mL|g)\\b/i.test(d.val)).length; return -1;})()`);
  ok('idade vazia: aviso "sem idade" e todos os chips do paracetamol', (await avisosDose()).join('|') === DOSE_ADULTO && (await chips()).length === total && total > 0, JSON.stringify([await avisosDose(), (await chips()).length, total])); }
await comIdade('30', [], 'paracetamol');
ok('idade 30: nenhum .aviso-dose', (await avisosDose()).length === 0 && (await chips()).length > 0);
await comIdade('6', [], null); await farm('__outro');
ok('idade 6, fármaco "outro": sem erro e sem aviso de falta de linha', (await avisosDose()).length === 0 && await ev(`!!document.querySelector('input[data-presc="nome"]')`));
{ const fv = await ev(`(()=>{for (const R of [FARMACOS_APS, PSICOFARMACOS]) for (const c of R.classes) for (const f of c.farmacos) if (f.v) return f.id; return null;})()`);
  if (fv) { await farm(fv);
    ok('idade 6, cartão VERIFICAR: "dose não exibida" e sem aviso "criança"', (await tcont('.presc')).includes('dose não exibida') && (await avisosDose()).length === 0, JSON.stringify(await avisosDose())); }
  else pula('cartão VERIFICAR com idade de criança'); }
await comIdade('6', [], 'paracetamol');
ok('idade de criança: placeholder do campo de dose é "dose e posologia"', await ev(`document.querySelector('input[data-presc="dose"]').placeholder`) === 'dose e posologia');
await vai();

/* ---------- CID/CIAP: só da tabela ---------- */
const Q = await ev(`QUADROS.map(q=>({id:q.id, ciap:q.ciap||[], cid:q.cid||[]}))`);
const qc = Q.find(q => q.ciap.length);
if (qc) {
  await clica(`[data-esc="quadros"][data-v="${qc.id}"]`);
  await clica(`[data-esc="cod.ciap"][data-v="${qc.ciap[0]}"]`);
  const k = await campo('codigos');
  ok('código sugerido pelo quadro sai com a descrição da tabela', new RegExp('^CIAP-2: ' + qc.ciap[0] + ' — [A-ZÀ-Ü]').test(k), k);
} else pula('código sugerido pelo quadro');
await digita('input[data-cod="cid"]', 'z999'); await clica('[data-cod-add="cid"]');
ok('código fora da tabela sai VERIFICAR', /CID-10: Z99\.9 \(VERIFICAR: CÓDIGO FORA DA TABELA\)/.test(await campo('codigos')), await campo('codigos'));
await digita('input[data-cod="cid"]', 'I10 — Hipertensão essencial (primária)'); await clica('[data-cod-add="cid"]');
ok('código buscado na tabela entra pela lista', /CID-10: I10 — HIPERTENSÃO ESSENCIAL \(PRIMÁRIA\)/.test(await campo('codigos')), await campo('codigos'));

/* ---------- quadros: um por um, pelos dados ---------- */
const QS = await ev(`QUADROS.map(q=>q.id)`);
let semNaoPerder = [], lixo = [], lacuna = [], baseNaLacuna = [];
for (const qid of QS) {
  await vai();
  await clica(`[data-esc="quadros"][data-v="${qid}"]`);
  if (!(await ev(`!!document.querySelector('details.rf[data-rf="${qid}"] li')`))) semNaoPerder.push(qid);
  // intocado: "não avaliado" só com itens do quadro
  const t0 = await tudo();
  if (!/NÃO AVALIADO: /.test(t0)) lacuna.push(qid);
  if (/NÃO AVALIADO: [^\n]*(COMORBIDADES|ALERGIA|ETILISMO|TABAGISMO|ESTADO GERAL)/.test(t0)) baseNaLacuna.push(qid);
  // tudo ✓ (e cada detalhe/sub que abrir), depois tudo ✗
  for (const lado of ['sim', 'nao']) {
    await vai(); await clica(`[data-esc="quadros"][data-v="${qid}"]`);
    for (let volta = 0; volta < 3; volta++) await ev(`document.querySelectorAll('[data-bloco] .tri button[data-v="${lado}"][aria-pressed="false"]').forEach(b=>b.click())`);
    /* cada clique redesenha o bloco: guardar as chaves antes e buscar o botão de novo a cada clique */
    await ev(`[...document.querySelectorAll('#ficha section:not(#s-quadros) .pill[aria-pressed="false"]')].filter(b=>!b.closest('[data-bloco="cod"]'))
      .map(b=>[b.dataset.esc, b.dataset.v]).forEach(([k,v])=>{ const b=document.querySelector('.pill[data-esc="'+k+'"][data-v="'+v+'"][aria-pressed="false"]'); if(b) b.click(); })`);
    const t = await tudo();
    if (/undefined|null|\{a\}|\{ao\}|\{d\}|\[|\]|NaN/.test(t)) lixo.push(qid + '/' + lado + ': ' + (t.match(/.*(undefined|null|\{a\}|\{ao\}|\{d\}|\[|\]|NaN).*/) || [''])[0]);
  }
}
ok('todo quadro mostra o "Não perder" da queixa', !semNaoPerder.length, semNaoPerder.join(', '));
ok('quadro intocado → "NÃO AVALIADO:" com os itens dele', !lacuna.length, lacuna.join(', '));
ok('"NÃO AVALIADO:" nunca lista item da ficha base', !baseNaLacuna.length, baseNaLacuna.join(', '));
ok('tudo ✓ e tudo ✗ em cada quadro: sem undefined, token ou colchete no texto', !lixo.length, lixo.join(' | '));

/* sub-item só com o pai ✓ */
const comSub = await ev(`(()=>{for(const q of QUADROS) for(const s of Object.keys(q.blocos||{})) for(const it of q.blocos[s].itens) if(it.sub) return {q:q.id, it:it.id, sub:it.sub[0].id}; return null;})()`);
if (comSub) {
  await vai(); await clica(`[data-esc="quadros"][data-v="${comSub.q}"]`);
  await clica(`[data-tri="${comSub.it}"][data-v="nao"]`);
  ok('sub-item some com o pai ✗ e não vira lacuna', await ev(`!document.querySelector('[data-tri="${comSub.sub}"]')`) &&
     !new RegExp(await ev(`(QUADROS.find(q=>q.id==='${comSub.q}').blocos[Object.keys(QUADROS.find(q=>q.id==='${comSub.q}').blocos).find(s=>QUADROS.find(q=>q.id==='${comSub.q}').blocos[s].itens.some(i=>i.id==='${comSub.it}'))].itens.find(i=>i.id==='${comSub.it}').sub[0].na || QUADROS.find(q=>q.id==='${comSub.q}').blocos[Object.keys(QUADROS.find(q=>q.id==='${comSub.q}').blocos).find(s=>QUADROS.find(q=>q.id==='${comSub.q}').blocos[s].itens.some(i=>i.id==='${comSub.it}'))].itens.find(i=>i.id==='${comSub.it}').sub[0].rot).toUpperCase()`)).test(await tudo()));
} else pula('sub-item');

/* DUM → IG e DPP */
const comDum = await ev(`(()=>{for(const q of QUADROS) for(const s of Object.keys(q.blocos||{})) for(const it of q.blocos[s].itens) if(it.tipo==='data'&&it.calc==='dpp') return {q:q.id, it:it.id}; return null;})()`);
if (comDum) {
  await vai(); await clica(`[data-esc="quadros"][data-v="${comDum.q}"]`);
  await ev(`(()=>{const i=document.querySelector('[data-txt="${comDum.it}"]'); i.value='2026-01-10'; i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  ok('DUM → IG e DPP de Näegele (DPP 17/10/2026, o mesmo teste do copiloto)', /DUM 10\/01\/2026, IG \d+ SEMANAS E \d+ DIAS, DPP 17\/10\/2026/.test(await tudo()), await tudo());
} else pula('DUM → IG e DPP');

/* desmarcar quadro com resposta pede confirmação */
await vai(); await clica(`[data-esc="quadros"][data-v="${QS[0]}"]`);
await ev(`document.querySelector('[data-bloco] .tri button[data-v="sim"]') && [...document.querySelectorAll('#ficha .rotulo + .bloco .tri button[data-v="sim"]')].slice(-1)[0].click()`);
const dlg0 = dialogos.length; await clica(`[data-esc="quadros"][data-v="${QS[0]}"]`);
ok('desmarcar quadro com resposta pede confirmação', dialogos.length === dlg0 + 1 && /tira do texto/.test(dialogos.at(-1) || ''), dialogos.at(-1));

/* ---------- busca na tela e "Ainda sem quadro" ---------- */
const busca = async v => { await digita('#q-busca', v); await espera(60); };
const gavs = () => ev(`document.querySelectorAll('#q-miolo details.gaveta').length`);
const resBtn = (cls, id) => ev(`!!document.querySelector('#q-resultados ${cls} button[data-v="${id}"]')`);
const comAviso = id => ev(`(()=>{const b=document.querySelector('#q-resultados button.fora[data-v="${id}"]'); return !!b && !!b.parentElement.querySelector('.aviso-faixa');})()`);
await vai(); await busca('coceira');
ok('busca "coceira": achados tem dermatoses-comuns e as gavetas saem do DOM', await resBtn('.achados', 'dermatoses-comuns') && (await gavs()) === 0);
await busca('olho vermelho');
ok('busca "olho vermelho": primeiro filho é .falta com o texto exato',
  await ev(`(document.querySelector('#q-resultados').firstElementChild||{}).className`) === 'falta' &&
  (await tcont('#q-resultados .falta')).trim() === 'Não há quadro para olho vermelho. A ficha base funciona sem quadro.', await tcont('#q-resultados .falta'));
ok('busca "olho vermelho": parecidos tem hepatites-esteatose', await resBtn('.parecidos', 'hepatites-esteatose'));
await busca('dor no peito');
ok('busca "dor no peito": guias com o título', (await tcont('#q-resultados .guias')).includes('sem quadro — há guia no copiloto:'));
ok('busca "dor no peito": no máximo 8 parecidos', await ev(`document.querySelectorAll('#q-resultados .parecidos button[data-v]').length`) <= 8);
await busca('xyzzy');
ok('busca "xyzzy": diz que não há quadro', (await tcont('#q-resultados')).includes('Não há quadro para isto. A ficha base funciona sem quadro.'));
await busca('');
ok('busca apagada: as quatro gavetas voltam e não há resultados', (await gavs()) === 4 && await ev(`!document.querySelector('#q-resultados')`));
await busca('coceira'); await clica('#q-resultados .achados button[data-v="dermatoses-comuns"]'); await espera(80);
ok('tocar no resultado marca o quadro e limpa a busca', await ev(`window.__consulta.estado().quadros.indexOf('dermatoses-comuns')>-1`) &&
  await ev(`document.querySelector('#q-busca').value`) === '' && (await gavs()) === 4);
await vai(); await busca('coceira');
ok('busca fora do estado: estado vazio e beforeunload livre', await ev(`Object.keys(window.__consulta.estado()).length`) === 0 &&
  await ev(`(()=>{const e=new Event('beforeunload',{cancelable:true}); window.dispatchEvent(e); return e.defaultPrevented;})()`) === false);
await vai(); await ev(`document.querySelector('#q-busca').focus()`); await digita('#q-busca', 'coc');
ok('foco: o campo de busca continua em foco depois de digitar', await ev(`document.activeElement.id`) === 'q-busca');
await vai(); await idade('6'); await busca('dor de cabeça');
ok('busca atravessa a idade: cefaleia com .fora e .aviso-faixa aos 6 anos', await comAviso('cefaleia'));
await vai(); await idade('30'); await busca('dor de cabeça');
ok('idade 30: cefaleia sem .fora', await resBtn('.achados', 'cefaleia') && !(await comAviso('cefaleia')));
await idade('6'); await espera(60);
ok('idade trocada com a busca aberta: o mesmo resultado ganha .fora sem redigitar', await comAviso('cefaleia'));
await vai(); await clica('details[data-gaveta="queixa"] > summary'); await espera(50);
const sq = (await tcont('#q-sem-quadro')).trim();
ok('Ainda sem quadro: começa pelo texto e cita olho vermelho', sq.startsWith('Ainda sem quadro: ') && sq.includes('olho vermelho'), sq);
await vai(); await busca('coceira'); await clica('#bt-limpar'); await espera(80);
ok('Nova consulta zera a busca', await ev(`document.querySelector('#q-busca').value`) === '' && (await gavs()) === 4);

/* ---------- exemplo palavra por palavra ---------- */
await vai('#exemplo');
const tx = await tudo();
fs.writeFileSync(SP + '/obtido.txt', tx + '\n');
const esp = fs.existsSync(SP + '/esperado.txt') ? fs.readFileSync(SP + '/esperado.txt', 'utf8').trim() : null;
ok('texto do exemplo = esperado.txt', esp !== null && tx === esp, esp === null ? 'sem esperado.txt' : 'ver diff obtido.txt × esperado.txt');
ok('exemplo marcado como MODELO DIDÁTICO', /^MODELO DIDÁTICO — NÃO É PACIENTE/.test(tx));
ok('sem * nem ~; _ só no marcador ___', !/[*~]/.test(tx) && tx.replace(/___/g, '').indexOf('_') < 0);
ok('copiar um campo copia só o campo', (await campo('anamnese')).length > 0 && !(await campo('anamnese')).includes('EXAME FÍSICO:'));

/* ---------- nada gravado ---------- */
/* a origem file:// é compartilhada com o copiloto, que grava SÓ a chave de API do "Gerar guia": esta página não grava nada */
ok('localStorage sem nenhuma chave desta página', await ev(`Object.keys(localStorage).filter(k=>k!=='copiloto.apikey').length`) === 0);
ok('sessionStorage vazio', await ev(`sessionStorage.length`) === 0);
ok('sem cookie', await ev(`document.cookie`) === '');
ok('com algo preenchido, sair pede confirmação (beforeunload)', await ev(`(()=>{const e=new Event('beforeunload',{cancelable:true}); window.dispatchEvent(e); return e.defaultPrevented;})()`));
await clica('#bt-limpar');
ok('Nova consulta apaga tudo', (await tudo()) === '' && await ev(`Object.keys(window.__consulta.estado()).length`) === 0);

/* ---------- data de escrita e fonte mais antiga ---------- */
await vai(); await clica('[data-esc="quadros"][data-v="cefaleia"]');
{
  const txt = await ev(`document.querySelector('.rf .escrito')?.textContent`);
  const anoMin = await ev(`(()=>{const q=QUADROS.filter(x=>x.id==='cefaleia')[0], qx=QUEIXAS.filter(x=>x.id===q.queixa)[0]; const t=[q.fonte, qx&&qx.redflags&&qx.redflags.fonte, qx&&qx.formulario&&qx.formulario.fonte].join(' | ');
    const a=(t.match(/(19|20)[0-9]{2}/g)||[]).map(Number); return Math.min(...a);})()`);
  ok('data · cefaleia: .rf .escrito no formato', /^escrito em 10\/2026 · fonte mais antiga: [0-9]{4}$/.test(txt || ''), txt);
  ok('data · cefaleia: o ano é o menor das três fontes', (txt || '').endsWith('fonte mais antiga: ' + anoMin), txt + ' / ' + anoMin);
  await ev(`SELETOR.quadros.cefaleia.conferido = '2027-03'`); await clica('[data-marcado="cefaleia"]'); await clica('[data-esc="quadros"][data-v="cefaleia"]');
  ok('data · com conferido, termina em " · conferido em 03/2027"', ((await ev(`document.querySelector('.rf .escrito')?.textContent`)) || '').endsWith(' · conferido em 03/2027'));
}
/* medidas no celular (390 x 800) */
{
  /* mede só botão visível (checkVisibility: offsetParent não é nulo dentro de <details> fechado); devolve também QUANTOS mediu (n), quantos dentro da gaveta queixa (gav) e quantos .fora (fora):
     lista de baixos vazia com n = 0 não prova nada */
  const medida = () => ev(`(()=>{const v=[...document.querySelectorAll('#s-quadros button')].filter(b=>b.checkVisibility());
    return {n:v.length, gav:v.filter(b=>b.closest('details.gaveta[data-gaveta="queixa"]')).length, fora:v.filter(b=>b.classList.contains('fora')).length,
      baixos:v.filter(b=>b.getBoundingClientRect().height < 43.5).map(b=>b.textContent.trim().slice(0,30)+':'+Math.round(b.getBoundingClientRect().height)).join(' | ')};})()`);
  const abreQueixa = async () => { await ev(`(()=>{const g=document.querySelector('details.gaveta[data-gaveta="queixa"]'); if(g) g.open=true;})()`); await espera(200);
    return ev(`(()=>{const g=document.querySelector('details.gaveta[data-gaveta="queixa"]'); return !!g && g.open;})()`); };
  const MQ = 'details.gaveta[data-gaveta="queixa"] button[data-mostrar]';
  const semLateral = () => ev(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`);
  await tela(390, 800, true, 2); await vai(); await clica('[data-esc="quadros"][data-v="cefaleia"]');
  const topo = await ev(`document.querySelector('details.rf').getBoundingClientRect().top - document.querySelector('#s-quadros').getBoundingClientRect().top`);
  ok('celular 390 · "Não perder" a menos de 800 px do topo do cartão', topo < 800, String(topo));
  await vai(); await digita('[data-txt="idade"]', '14');
  ok('celular 390 · idade 14: a gaveta queixa existe e ficou aberta', await abreQueixa());
  ok('celular 390 · idade 14, gaveta queixa aberta, sem rolagem lateral', await semLateral());
  const m14 = await medida();
  ok('celular 390 · idade 14: a medida pegou botões de dentro da gaveta queixa', m14.gav > 0, JSON.stringify(m14));
  ok('celular 390 · idade 14: botões do cartão com 43,5 px ou mais', m14.n > 0 && m14.baixos === '', JSON.stringify(m14));
  await vai(); await digita('[data-txt="idade"]', '8');
  ok('celular 390 · idade 8: a gaveta queixa existe e ficou aberta', await abreQueixa());
  const antes8 = await medida();
  ok('celular 390 · idade 8: há um "mostrar" para abrir na gaveta queixa', (await clica(MQ)) === 'ok'); await espera(200);
  ok('celular 390 · idade 8 com "mostrar" aberto: sem rolagem lateral', await semLateral());
  const m8 = await medida();
  ok('celular 390 · idade 8 com "mostrar" aberto: a medida pegou botão .fora revelado', antes8.fora === 0 && m8.fora > 0 && m8.gav > antes8.gav, JSON.stringify(antes8) + ' → ' + JSON.stringify(m8));
  ok('celular 390 · idade 8 com "mostrar" aberto: botões com 43,5 px ou mais', m8.n > 0 && m8.baixos === '', JSON.stringify(m8));
  await send('Emulation.clearDeviceMetricsOverride');
}

/* ---------- legibilidade: citação a um toque ("Não perder" e fontes do bloco) ---------- */
await tela(1280, 2600, false, 1); await vai(); await digita('[data-txt="idade"]', '45');
await clica('[data-esc="quadros"][data-v="cefaleia"]'); await espera(80);
const semDet = sel => `[...document.querySelectorAll('${sel}')].map(li=>{const c=li.cloneNode(true); c.querySelectorAll('details').forEach(d=>d.remove()); return c.textContent;})`;
const liRf = await ev(semDet('.rf[data-rf="cefaleia"] li'));
ok('não perder: linha sem citação por extenso', liRf.length > 0 && liRf.every(t => !t.includes('Protocolos de encaminhamento')), liRf.find(t => t.includes('Protocolos de encaminhamento')));
const frasesRf = await ev(`(()=>{const q=QUADROS.find(q=>q.id==='cefaleia'); return window.__consulta.qxDe(q).redflags.itens.map(i=>window.__consulta.itemT(i));})()`);
ok('não perder: toda frase inteira na tela', frasesRf.length === liRf.length && frasesRf.every((t, k) => liRf[k].includes(t)), JSON.stringify(frasesRf.filter((t, k) => !(liRf[k] || '').includes(t))));
const cit1 = await ev(`(()=>{const q=QUADROS.find(q=>q.id==='cefaleia'), i=window.__consulta.qxDe(q).redflags.itens[0], d=document.querySelector('.rf[data-rf="cefaleia"] li details.cit');
  return d ? {tem: d.textContent.includes(i.f), marca: d.querySelector('summary').textContent.trim()} : null;})()`);
ok('não perder: citação completa a um toque, marca "p. 19"', cit1 && cit1.tem && cit1.marca === 'p. 19', JSON.stringify(cit1));
ok('não perder: obra diferente visível sem toque', await ev(`[...document.querySelectorAll('.rf li details.cit > summary')].some(s=>s.textContent.includes('CAB nº 28'))`));
ok('não perder: "escrito em" continua', /^escrito em 10\/2026 · fonte mais antiga: [0-9]{4}/.test(await ev(`document.querySelector('.rf .escrito').textContent`)));
ok('não perder: fontes e data a um toque', await ev(`(()=>{const d=[...document.querySelectorAll('.rf details.cit')].find(d=>d.querySelector('summary').textContent.trim()==='fontes e data'); return !!d && !!d.querySelector('.escrito');})()`));
const rotBloco = await ev(`(()=>{const r=document.querySelector('#s-anamnese [data-aviso-q="cefaleia"]'); const c=r.cloneNode(true); c.querySelectorAll('details').forEach(d=>d.remove());
  const d=r.querySelector('details.cit')||(r.nextElementSibling&&r.nextElementSibling.matches('details.cit')?r.nextElementSibling:null);
  return {fora:c.textContent, dentro:d?d.textContent:'', sum:d?d.querySelector('summary').textContent.trim():''};})()`);
const fonteCef = await ev(`QUADROS.find(q=>q.id==='cefaleia').fonte`);
ok('fontes do bloco a um toque', !rotBloco.fora.includes(fonteCef) && rotBloco.dentro.includes(fonteCef) && rotBloco.sum === 'fontes deste bloco', JSON.stringify(rotBloco).slice(0, 200));
/* foco da revisão 2: os 44 quadros — nenhuma marca vazia; VERIFICAR na linha */
{
  let vazias = [], semVf = [], marcaDup = [];
  for (const qid of QS) {
    await vai(); await clica(`[data-esc="quadros"][data-v="${qid}"]`); await espera(40);
    const r = await ev(`(()=>{const q=QUADROS.find(q=>q.id==='${qid}'), rf=window.__consulta.qxDe(q)&&window.__consulta.qxDe(q).redflags; if(!rf) return {v:[],s:[]};
      const lis=[...document.querySelectorAll('.rf[data-rf="${qid}"] li')];
      return {s:[...document.querySelectorAll('.rf[data-rf="${qid}"] details.cit > summary')].map(x=>x.textContent.trim()).filter(t=>!t),
              v:rf.itens.map((i,k)=>i.v && !(lis[k]&&lis[k].textContent.includes('VERIFICAR'))).filter(Boolean)};})()`);
    if (r.s.length) vazias.push(qid); if (r.v.length) semVf.push(qid);
    const dup = await ev(`(()=>{const m={}; document.querySelectorAll('.rf[data-rf="${qid}"] li details.cit').forEach(d=>{const k=d.querySelector('summary').textContent.trim(), f=d.querySelector('.cit-txt').textContent; (m[k]=m[k]||new Set()).add(f);});
      return Object.keys(m).filter(k=>m[k].size>1);})()`);
    if (dup.length) marcaDup.push(qid + ': ' + dup.join(' | '));
  }
  ok('não perder (44 quadros, grok 1): mesma marca nunca para citações diferentes', marcaDup.length === 0, marcaDup.join(' ; '));
  ok('não perder (44 quadros): nenhuma marca de citação vazia', vazias.length === 0, vazias.join());
  ok('não perder (44 quadros): VERIFICAR continua na linha', semVf.length === 0, semVf.join());
}
await tela(390, 844, true, 2); await vai(); await digita('[data-txt="idade"]', '45'); await clica('[data-esc="quadros"][data-v="cefaleia"]'); await espera(80);
const sumBaixos = await ev(`[...document.querySelectorAll('#s-quadros details.cit > summary')].filter(s=>s.offsetParent).map(s=>s.getBoundingClientRect().height).filter(h=>h<43.5)`);
ok('celular: summary de citação com 44 px', (await ev(`document.querySelectorAll('#s-quadros details.cit > summary').length`)) > 0 && sumBaixos.length === 0, JSON.stringify(sumBaixos));
await send('Emulation.clearDeviceMetricsOverride'); await tela(1280, 2600, false, 1);

/* ---------- legibilidade: anamnese — atalho, hábitos recolhidos, critério do ✗/✓ na 2ª linha ---------- */
await vai(); await digita('[data-txt="idade"]', '45');
ok('atalho: sem quadro, sem atalho', (await ev(`document.querySelectorAll('a.atalho-bloco').length`)) === 0);
await clica('[data-esc="quadros"][data-v="cefaleia"]'); await espera(80);
const AT = await ev(`(()=>{const a=document.querySelector('#s-anamnese a.atalho-bloco'); if(!a) return null; const alvo=document.querySelector(a.getAttribute('href'));
  const b=QUADROS.find(q=>q.id==='cefaleia').blocos.anamnese; return {t:a.textContent, esperado:'↓ '+(b.rot||'Cefaleia'), alvoOk:!!alvo && alvo.matches('.rotulo[data-aviso-q="cefaleia"]')};})()`);
ok('atalho: anamnese com cefaleia tem ↓ do bloco', AT && AT.t === AT.esperado && AT.alvoOk, JSON.stringify(AT));
ok('atalho: exame físico também', (await ev(`document.querySelectorAll('#s-ef a.atalho-bloco').length`)) === 1);
const GB = await ev(`(()=>{const d=document.querySelector('details[data-grupo-base="hvhf"]'); if(!d) return null;
  return {open:d.open, sum:d.querySelector('summary').textContent.trim(), hf:!!d.querySelector('[data-txt="hf"]'),
    fora:['alergia','comorb','meduso','cirurgia'].every(id=>!d.querySelector('[data-tri="'+id+'"]') && !!document.querySelector('#s-anamnese [data-tri="'+id+'"]'))};})()`);
ok('base: hábitos recolhidos', GB && !GB.open && GB.sum === 'Hábitos de vida e história familiar' && GB.hf && GB.fora, JSON.stringify(GB));
const ordemAn = await ev(`(()=>{const dom=[...document.querySelectorAll('#s-anamnese .bloco[data-bloco]')].map(b=>b.dataset.bloco);
  const base=dom.filter(x=>!/^anamnese-cefaleia/.test(x)); return base.join();})()`);
ok('base: ordem do DOM = ordem do texto (hábitos entre cirurgias/hda e medicação)', /cirurgia,hda,anamnese-[0-9]+,etilismo,tabagismo,atfis,anamnese-[0-9]+,hf,anamnese-[0-9]+,meduso,exames/.test(ordemAn), ordemAn);
await clica('#bt-exemplo-m'); await espera(300);
ok('base: com hábitos respondidos (exemplo) o grupo nasce aberto', await ev(`(document.querySelector('details[data-grupo-base="hvhf"]')||{}).open===true`));
await ev(`(()=>{window.confirm=()=>true;})()`);
await clica('#bt-limpar-m'); await espera(300);
ok('base: Nova consulta → grupo fechado', await ev(`(document.querySelector('details[data-grupo-base="hvhf"]')||{}).open===false`));
await vai(); await clica('[data-esc="quadros"][data-v="cefaleia"]'); await espera(80);
const CRIT = await ev(`(()=>{const l=[...document.querySelectorAll('#s-anamnese .lrot')].find(x=>x.textContent.indexOf('Analgésico em dois ou mais dias por semana')===0);
  const c=l&&l.querySelector('.crit'); return c?{t:c.textContent, h:c.getBoundingClientRect().height}:null;})()`);
ok('critério: 2ª linha visível', CRIT && CRIT.t === '(já sugere cefaleia por abuso)' && CRIT.h > 0, JSON.stringify(CRIT));
const PR = await ev(`(()=>{const f=window.__consulta.partesRot; if(!f) return null; return ['Tosse','Aura antes da dor (visual, sensitiva ou de fala)','A (b) e c','A (b (c))','(só parêntese)'].map(x=>JSON.stringify(f(x)));})()`);
const PR2 = await ev(`(()=>{const f=window.__consulta.partesRot; return ['Sinal de puberdade antes dos 8 anos (menina) ou dos 9 (menino)','Exacerbações com corticoide (moderadas) e internações (graves)'].map(x=>f(x)[1]);})()`);
ok('critério (grok 3): dois parênteses de nível zero → rótulo inteiro', PR2.every(x => x === null), JSON.stringify(PR2));
const CRP = await ev(`(()=>{const q=QUADROS.find(q=>q.id==='crianca-2-10'); const it=Object.values(q.blocos).flatMap(b=>b.itens).find(i=>i.id==='cr-puberdade'); return it?window.__consulta.partesRot(it.rot)[1]:'sem item';})()`);
ok('critério (grok 3): cr-puberdade não divide', CRP === null, JSON.stringify(CRP));
ok('critério: partesRot nos casos de borda', PR && PR.join('|') === ['["Tosse",null]','["Aura antes da dor","(visual, sensitiva ou de fala)"]','["A (b) e c",null]','["A","(b (c))"]','["(só parêntese)",null]'].join('|'), JSON.stringify(PR));

/* revisão do Grok, achado 2: marcar um quadro revelado fora da faixa fecha a gaveta, mas o aviso e o "usar:" ficam junto do chip */
await vai(); await digita('[data-txt="idade"]', '4');
await clica(`details[data-gaveta="queixa"] > summary`); await espera(80);
for (let k = 0; k < 12; k++) { const r = await ev(`(()=>{const b=[...document.querySelectorAll('details[data-gaveta="queixa"] button[data-mostrar]')].find(b=>/ — mostrar$/.test(b.textContent.trim())); if(!b) return false; b.click(); return true;})()`); if (!r) break; await espera(60); }
await clica(`details[data-gaveta="queixa"] .fora[data-v="asma"]`); await espera(120);
const AV = await ev(`(()=>{const m=document.getElementById('q-marcados'); return {gav:[...document.querySelectorAll('details.gaveta')].some(d=>d.open),
  aviso:(m.querySelector('.aviso-faixa')||{}).textContent||'', usar:[...m.querySelectorAll('button')].map(b=>b.textContent).filter(t=>t.indexOf('usar: ')===0)};})()`);
ok('marcados (grok 2): gavetas fechadas, mas aviso de idade e "usar: Criança doente" junto do chip', !AV.gav && /roteiro escrito para 12 anos ou mais/.test(AV.aviso) && AV.usar.some(t => /Criança doente/.test(t)), JSON.stringify(AV));
await digita('[data-txt="idade"]', '30'); await espera(80);
ok('marcados (grok 2): idade que cabe → sem aviso junto do chip', (await ev(`document.querySelectorAll('#q-marcados .aviso-faixa').length`)) === 0);

/* ---------- legibilidade: prescrição e navegação ---------- */
await vai(); await digita('[data-txt="idade"]', '45');
ok('não combinar: sem quadro, nenhum .proib', (await ev(`document.querySelectorAll('.proib').length`)) === 0);
await clica('[data-esc="quadros"][data-v="cefaleia"]'); await espera(80);
const PB = await ev(`(()=>{const pr=window.__consulta.proibidosSel ? window.__consulta.proibidosSel() : null, box=document.querySelector('#s-conduta .proib'); if(!pr||!box) return null;
  const c=box.cloneNode(true); c.querySelectorAll('details').forEach(d=>d.remove());
  const sel=document.querySelector('#s-conduta select[data-presc-f]');
  return {n:pr.length, titulos:pr.every(p=>c.textContent.includes(p.t)), porque:pr.every(p=>!p.d || [...box.querySelectorAll('details')].some(d=>d.textContent.includes(p.d))),
    antes: !!sel && !!(box.compareDocumentPosition(sel) & Node.DOCUMENT_POSITION_FOLLOWING), titulo: c.textContent.includes('Não combinar nestes quadros'),
    sum: [...box.querySelectorAll('details > summary')].every(s=>s.textContent.trim()==='por quê e fonte')};})()`);
ok('não combinar: títulos visíveis sem toque', PB && PB.n > 0 && PB.titulos && PB.titulo, JSON.stringify(PB));
ok('não combinar: antes da 1ª linha de fármaco', PB && PB.antes, JSON.stringify(PB));
ok('não combinar: por quê a um toque', PB && PB.porque && PB.sum, JSON.stringify(PB));
await ev(`(()=>{const s=document.querySelector('#s-conduta select[data-presc-f]'); s.value='__outro'; s.dispatchEvent(new Event('change',{bubbles:true}));})()`); await espera(80);
ok('não combinar: com fármaco "outro" continua, sem erro', (await ev(`document.querySelectorAll('#s-conduta .proib').length`)) === 1);
await vai(); await digita('[data-txt="idade"]', '14'); await clica('[data-esc="quadros"][data-v="cefaleia"]'); await espera(80);
await ev(`(()=>{const s=document.querySelector('#s-conduta select[data-presc-f]'); const o=[...s.options].find(o=>/^ibuprofeno$/i.test(o.textContent.trim())||o.value==='ibuprofeno'); s.value=o?o.value:s.value; s.dispatchEvent(new Event('change',{bubbles:true}));})()`); await espera(80);
const fw = await ev(`(()=>{const a=document.querySelector('.aviso-dose'); return a?+getComputedStyle(a).fontWeight:0;})()`);
ok('aviso de dose forte (peso ≥ 600)', fw >= 600, String(fw));
ok('nav: sem link para o texto; os outros seis continuam', (await ev(`[...document.querySelectorAll('.pulo a')].map(a=>a.getAttribute('href')).join()`)) === '#s-quadros,#s-qp,#s-anamnese,#s-ef,#s-conduta,#s-codigos');

/* ---------- legibilidade: medidas-alvo no celular (390 × 844). Abaixo do alvo seria cortar pergunta da visita. ---------- */
{
  await tela(390, 844, true, 2);
  /* teto = medido em 06/12 (arredondado para cima a 50 px); o alvo do plano vem entre parênteses quando não foi atingido
     sem cortar conteúdo — ver o ledger da Leva 1. Teto subindo = regressão. */
  const ALVOS = [['45', 'cefaleia', 2950, 1000, 9550], ['62', 'has-dm', 3400, 1700, 9800], ['6', 'crianca-2-10', 2850, 1150, 8150]];
  for (const [idade, qid, a1, a2, a3] of ALVOS) {
    await vai(); await digita('[data-txt="idade"]', idade); await clica(`[data-esc="quadros"][data-v="${qid}"]`); await espera(200);
    const m = await ev(`(()=>{const r=document.querySelector('#s-anamnese .rotulo[data-aviso-q="${qid}"]'), rf=document.querySelector('details.rf[data-rf="${qid}"]');
      return {p1: r ? Math.round(r.getBoundingClientRect().top + scrollY) : -1, rf: rf ? Math.round(rf.getBoundingClientRect().height) : -1, pag: document.documentElement.scrollHeight};})()`);
    ok(`medida ${qid} (${idade}): 1ª pergunta do quadro ≤ ${a1} px — medido ${m.p1}`, m.p1 > 0 && m.p1 <= a1, JSON.stringify(m));
    ok(`medida ${qid} (${idade}): "Não perder" ≤ ${a2} px — medido ${m.rf}`, m.rf > 0 && m.rf <= a2, JSON.stringify(m));
    ok(`medida ${qid} (${idade}): página ≤ ${a3} px — medido ${m.pag}`, m.pag <= a3, JSON.stringify(m));
  }
  await send('Emulation.clearDeviceMetricsOverride'); await tela(1280, 2600, false, 1);
}

/* ---------- celular ---------- */
for (const w of [360, 390]) {
  await tela(w, 800, true, 2); await vai();
  for (const qid of QS) await clica(`[data-esc="quadros"][data-v="${qid}"]`);
  ok(`celular ${w} · todos os quadros marcados, sem rolagem lateral`, await ev(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`),
     await ev(`document.documentElement.scrollWidth + ' > ' + document.documentElement.clientWidth`));
  ok(`celular ${w} · botões da ficha com 44 px ou mais`, await ev(`[...document.querySelectorAll('#ficha button')].filter(b=>b.offsetParent && b.getBoundingClientRect().height < 43.5).length`) === 0);
}
await send('Emulation.clearDeviceMetricsOverride');

ok('sem erro de JavaScript em nenhuma carga', !erros.length, erros.slice(0, 5).join(' | '));
console.log(`\n${n - falhas}/${n} verificações passaram` + (pulos ? ` · ${pulos} puladas` : ''));
ws.close(); process.exit(falhas ? 1 : 0);
