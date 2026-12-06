/* Lógica sem tela do seletor de quadros: idade, faixa, busca. Sem DOM; ES5 como o resto do app.
   Idade em MESES em toda a lógica. Faixa [de, ate): `ate` não inclui; null = sem teto. */
var SEL = {
  CORTE_ADOLESCENTE: 144, CORTE_ADULTO: 216,

  /* Marca curta da citação na linha do "Não perder"; a citação completa fica a um toque.
     Mesma obra do bloco → só o resto (a página); outra obra → obra curta + página. Nunca vazia se há citação. */
  marcaCit: function (f, fonteBloco) {
    f = String(f || '').trim();
    if (!f) return '';
    if (fonteBloco && f.indexOf(fonteBloco) === 0) {
      var resto = f.slice(fonteBloco.length).replace(/^[\s,;.]+/, '');
      return resto || 'fonte';
    }
    var pag = f.match(/,\s*(p\. .+)$/), obra = f.split(',')[0].replace(/^MS(\/UFRGS)? — /, '').trim();
    if (obra.length > 32) {
      /* nome longo: o que distingue a obra vem no fim (depois de ": " ou " — "), não no começo; mais o ano */
      var k = Math.max(obra.lastIndexOf(': ') + 2, obra.lastIndexOf(' — ') + 3);
      if (k > 2) obra = obra.slice(k);
      if (obra.length > 32) obra = obra.slice(0, 30).replace(/\s+$/, '') + '…';
      var anos = (pag ? f.slice(0, f.length - pag[0].length) : f).match(/\b(1[89]|20)[0-9]{2}\b/g);
      if (anos) obra += ', ' + anos[anos.length - 1];
    }
    return obra + (pag ? ', ' + pag[1] : '');
  },
  norm: function (s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/\s+/g, ' ').replace(/^ | $/g, '');
  },

  /* Gramática fechada. Devolve meses (número) ou null se não entendeu. */
  _meses: function (txt) {
    var t = SEL.norm(txt).replace(/\.+$/, '').replace(/ +$/, ''), m, v;
    if (t === 'rn') return 0;
    if ((m = /^(\d+)$/.exec(t))) v = +m[1] * 12;
    else if ((m = /^(\d+) ?(?:a|ano|anos)(?: ?e? ?(\d+) ?(?:m|mes|meses))?$/.exec(t))) v = +m[1] * 12 + (m[2] ? +m[2] : 0);
    else if ((m = /^(\d+) ?(?:m|mes|meses)$/.exec(t))) v = +m[1];
    else if ((m = /^(\d+) ?(?:sem|semana|semanas)$/.exec(t))) v = +m[1] * 7 / 30;
    else if ((m = /^(\d+) ?(?:d|dia|dias)$/.exec(t))) v = +m[1] / 30;
    else return null;
    return v > 130 * 12 ? null : v;
  },

  _eco: function (meses) {
    var s, n;
    if (meses < 1) { n = Math.round(meses * 30); s = n + (n === 1 ? ' dia' : ' dias'); }
    else if (meses < 24) { n = Math.round(meses); s = n + (n === 1 ? ' mês' : ' meses'); }
    else { n = Math.floor(meses / 12); s = n + (n === 1 ? ' ano' : ' anos'); }
    var b = meses < SEL.CORTE_ADOLESCENTE ? ' — criança' : meses < SEL.CORTE_ADULTO ? ' — adolescente' : '';
    return 'lido: ' + s + b;
  },

  lerIdade: function (idadeTxt, mesesTxt) {
    var i = SEL.norm(idadeTxt), m = SEL.norm(mesesTxt), meses;
    var r = { estado: 'vazia', meses: null, eco: '', usouMeses: false, ignorouMeses: false };
    if (i === '' && m === '') return r;
    if (i !== '') { meses = SEL._meses(i); r.ignorouMeses = m !== ''; }
    else { meses = /^\d+$/.test(m) && +m <= 130 * 12 ? +m : null; r.usouMeses = meses !== null; }
    if (meses === null) { r.estado = 'nao-entendida'; r.eco = 'não entendi a idade'; return r; }
    r.estado = 'ok'; r.meses = meses; r.eco = SEL._eco(meses);
    return r;
  },

  banda: function (info) {
    if (info.estado === 'vazia') return 'sem';
    if (info.estado === 'nao-entendida') return 'crianca';
    return info.meses < SEL.CORTE_ADOLESCENTE ? 'crianca' : info.meses < SEL.CORTE_ADULTO ? 'adolescente' : 'adulto';
  },

  /* faixas: [[de, ate], ...]. Idade vazia cabe em tudo; não entendida só em faixa que começa abaixo de 144. */
  cabe: function (faixas, info) {
    var k, f;
    if (info.estado === 'vazia' || !faixas || !faixas.length) return true;
    for (k = 0; k < faixas.length; k++) {
      f = faixas[k];
      if (info.estado === 'nao-entendida') { if (f[0] < SEL.CORTE_ADOLESCENTE) return true; }
      else if (info.meses >= f[0] && (f[1] === null || info.meses < f[1])) return true;
    }
    return false;
  },

  /* Palavra de idade, peso ou população num rótulo de linha de dose (aplicar sobre SEL.norm do rótulo).
     Todo rótulo dos registros que casa tem de estar em SELETOR.linhas (há teste). */
  PALAVRA_IDADE: /crian|lactente|recem.nascido|bebe|adolesc|pediatr|puberdade|\banos?\b|\bmeses\b|\bmes\b|semanas|\bkg\b|gestante|gestacao|puerper|lactante|idoso/,

  /* Faixa da linha pelo rótulo exato; fora da tabela = linha de adulto (12 anos ou mais). */
  faixaLinha: function (rot, seletor) {
    var t = (seletor && seletor.linhas) || {};
    return Object.prototype.hasOwnProperty.call(t, rot) ? t[rot] : { de: SEL.CORTE_ADOLESCENTE, ate: null };
  },

  /* A linha de dose vira botão para esta idade? marcados = ids dos quadros marcados. */
  linhaVale: function (rot, info, marcados, seletor) {
    var f = SEL.faixaLinha(rot, seletor), b = SEL.banda(info), m = marcados || [];
    var gestacao = m.indexOf('prenatal') >= 0 || m.indexOf('puerperio') >= 0;
    if (b === 'sem' || b === 'adulto') return true;
    if (f.peso) return true;
    if (f.gest) return gestacao && info.estado === 'ok' && info.meses >= 120;
    if (f.naoGest && gestacao) return false;
    if (info.estado !== 'ok') return false;
    return f.de <= info.meses && (f.ate === null || f.ate === undefined || info.meses < f.ate);
  },
  /* ---- Busca ---- */
  PALAVRAS_VAZIAS: ' a as o os e de da das do dos no na nos nas em com para por ao aos um uma ou que ',

  _tok: function (s) { return SEL.norm(s).split(/[^a-z0-9]+/).filter(function (w) { return w !== ''; }); },

  /* Palavras da consulta: sem palavra de 1 letra nem de ligação (de, no, com...). */
  _palavras: function (s) {
    return SEL._tok(s).filter(function (w) { return w.length >= 2 && SEL.PALAVRAS_VAZIAS.indexOf(' ' + w + ' ') < 0; });
  },

  /* Distância de edição <= 1 (troca, falta ou sobra de uma letra). */
  _uma: function (a, b) {
    var i = 0, d = a.length - b.length;
    if (d > 1 || d < -1) return false;
    while (i < a.length && i < b.length && a.charAt(i) === b.charAt(i)) i++;
    if (i === a.length && i === b.length) return true;
    if (d === 0) return a.slice(i + 1) === b.slice(i + 1);
    if (d === 1) return a.slice(i + 1) === b.slice(i);
    return a.slice(i) === b.slice(i + 1);
  },

  /* Palavra digitada q casa a palavra t do alvo? Até 3 letras: inteira; 4 ou mais: começo.
     typo: uma letra errada, só em q de 5 letras ou mais. */
  _pal: function (q, t, typo) {
    if (q.length <= 3 ? q === t : t.indexOf(q) === 0) return true;
    return !!typo && q.length >= 5 && SEL._uma(q, t);
  },

  /* Quantas palavras da consulta casam no alvo. */
  _conta: function (consulta, alvo, typo) {
    var qs = SEL._palavras(consulta), ts = SEL._tok(alvo), n = 0, i, k, achou;
    for (i = 0; i < qs.length; i++) {
      achou = false;
      for (k = 0; k < ts.length && !achou; k++) achou = SEL._pal(qs[i], ts[k], typo);
      if (achou) n++;
    }
    return n;
  },

  /* 'inteiro' (todas as palavras da consulta casam no alvo) | 'parcial' (só parte) | null. */
  casa: function (consulta, alvo, typo) {
    var t = SEL._palavras(consulta).length, n = SEL._conta(consulta, alvo, typo);
    return !t || !n ? null : n === t ? 'inteiro' : 'parcial';
  },

  /* Toda palavra da frase (sem as de ligação) tem uma palavra digitada que a casa? */
  _cobre: function (frase, consulta, typo) {
    var fs = SEL._palavras(frase), qs = SEL._palavras(consulta), i, k, achou;
    for (i = 0; i < fs.length; i++) {
      achou = false;
      for (k = 0; k < qs.length && !achou; k++) achou = SEL._pal(qs[k], fs[i], !!typo);
      if (!achou) return false;
    }
    return true;
  },

  /* ctx = {SELETOR, QUADROS, QUEIXAS}. Devolve {faltas:[rot], achados:[{q,por}], parecidos:[{q,por}], guias:[{id,nome}]}. */
  buscar: function (texto, ctx) {
    var r = { faltas: [], achados: [], parecidos: [], guias: [] };
    var qs = SEL._palavras(texto), S = ctx.SELETOR, Q = ctx.QUADROS || [], X = ctx.QUEIXAS || [];
    var alvos = [], melhor = {}, parc = {}, visto = {}, quadroDe = {}, guiaDe = {};
    var i, k, g, gr, b, ids, c, tier, seq = 0, exato = qs.join(' '), textos = [texto];
    if (!qs.length) return r;

    function nomeDe(id) {
      return (S.quadros && S.quadros[id] && S.quadros[id].nome) || (quadroDe[id] && quadroDe[id].nome) || id;
    }
    for (i = 0; i < Q.length; i++) { quadroDe[Q[i].id] = Q[i]; guiaDe[Q[i].queixa] = 1; }
    for (i = 0; i < (S.frases || []).length; i++)
      for (k = 0; k < S.frases[i].q.length; k++) alvos.push({ q: S.frases[i].q[k], t: S.frases[i].f, frase: true, seq: seq++ });
    for (i = 0; i < (S.gavetas || []).length; i++)
      for (g = 0; g < S.gavetas[i].grupos.length; g++) {
        gr = S.gavetas[i].grupos[g];
        for (k = 0; k < gr.botoes.length; k++) {
          b = gr.botoes[k]; ids = b.q ? [b.q] : b.qs;
          for (c = 0; c < ids.length; c++) alvos.push({ q: ids[c], t: b.rot || nomeDe(ids[c]), seq: seq++ });
        }
      }
    for (i = 0; i < Q.length; i++) alvos.push({ q: Q[i].id, t: nomeDe(Q[i].id), seq: seq++ });

    /* Uma letra errada só entra se o casamento exato não achou nada (senão "caspa" traz "casa"). */
    function varre(typo) {
      var j, x, y, n;
      for (j = 0; j < alvos.length; j++) {
        x = alvos[j]; if (typo && !x.frase) continue;
        y = SEL.casa(texto, x.t, typo);
        if (y === 'inteiro') {
          tier = typo ? 3 : SEL._palavras(x.t).join(' ') === exato ? 0 : x.frase ? 1 : 2;
          if (!melhor[x.q] || tier < melhor[x.q].tier || (tier === melhor[x.q].tier && x.seq < melhor[x.q].seq))
            melhor[x.q] = { tier: tier, seq: x.seq, por: x.t };
        } else if (y === 'parcial' && !typo) {
          n = SEL._conta(texto, x.t, false);
          if (!parc[x.q] || n > parc[x.q].n) parc[x.q] = { n: n, seq: x.seq, por: x.t };
        }
      }
    }
    varre(false);
    if (!Object.keys(melhor).length) varre(true);

    var ach = Object.keys(melhor).sort(function (a, z) {
      return melhor[a].tier - melhor[z].tier || melhor[a].seq - melhor[z].seq;
    });
    /* Falta: a frase da falta (2 palavras ou mais) está contida na consulta ("dor no peito ao respirar").
       Frase de uma palavra só, ou letra errada: só quando a consulta é a frase (senão "mama empedrada"
       aciona "mama" e "forte" aciona "corte"). A frase que casou também procura guia. */
    function falta(typo) {
      var j, m, f;
      for (j = 0; j < (S.faltas || []).length; j++)
        for (m = 0; m < S.faltas[j].f.length; m++) {
          f = S.faltas[j].f[m];
          if (SEL._cobre(f, texto, typo) && ((!typo && SEL._palavras(f).length >= 2) || SEL.casa(texto, f, typo) === 'inteiro')) {
            if (r.faltas.indexOf(S.faltas[j].rot) < 0) r.faltas.push(S.faltas[j].rot);
            textos.push(f);
            break;
          }
        }
    }
    falta(false);
    /* Letra errada na falta: sempre que não houve achado exato (achado por letra errada não a esconde). */
    if (!r.faltas.length && !ach.some(function (id) { return melhor[id].tier < 3; })) falta(true);

    function poe(lista, id, por) { if (!visto[id]) { visto[id] = 1; lista.push({ q: id, por: por }); } }
    for (i = 0; i < ach.length; i++) poe(r.faltas.length ? r.parecidos : r.achados, ach[i], melhor[ach[i]].por);
    Object.keys(parc).sort(function (a, z) { return parc[z].n - parc[a].n || parc[a].seq - parc[z].seq; })
      .forEach(function (id) { poe(r.parecidos, id, parc[id].por); });
    for (i = 0; i < Q.length; i++)
      for (k = 0; k < X.length; k++)
        if (X[k].id === Q[i].queixa && SEL.casa(texto, X[k].kw, false) === 'inteiro') poe(r.parecidos, Q[i].id, X[k].nome);
    for (k = 0; k < X.length; k++)
      for (i = 0; i < textos.length && !guiaDe[X[k].id]; i++)
        if (SEL.casa(textos[i], X[k].nome, false) === 'inteiro' || SEL.casa(textos[i], X[k].kw, false) === 'inteiro') {
          r.guias.push({ id: X[k].id, nome: X[k].nome });
          break;
        }
    return r;
  }
};
