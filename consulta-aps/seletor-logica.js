/* Lógica sem tela do seletor de quadros: idade, faixa, busca. Sem DOM; ES5 como o resto do app.
   Idade em MESES em toda a lógica. Faixa [de, ate): `ate` não inclui; null = sem teto. */
var SEL = {
  CORTE_ADOLESCENTE: 144, CORTE_ADULTO: 216,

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
    if (meses === null) { r.estado = 'nao-entendida'; r.ignorouMeses = false; r.eco = 'não entendi a idade'; return r; }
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
  }
};
