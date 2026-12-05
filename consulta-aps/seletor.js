/* Seletor da consulta-aps: só dados, sem lógica, sem dose. Indexado pelo id de QUADROS.
   gavetas: onde o botão mora (um quadro pode ter vários lugares); quadros: faixa de idade do roteiro (em meses). */
var SELETOR = {
  gavetas: [
    { id: 'rotina', nome: 'Rotina e prevenção', sub: 'sem queixa: puericultura, pré-natal, preventivo. Quem já trata pressão ou açúcar está em Retorno de crônico',
      grupos: [
        { id: 'rotina', nome: '', botoes: [
          { q: 'puericultura', rot: 'Puericultura 0–2 anos' },
          { q: 'crianca-2-10', rot: 'Puericultura 2–10 anos' },
          { q: 'adolescente' },
          { q: 'planejamento' },
          { q: 'prenatal' },
          { q: 'puerperio' },
          { q: 'rastreamento', rot: 'Preventivo / check-up' },
          { q: 'climaterio' },
          { q: 'idoso' },
          { q: 'visita-domiciliar' }
        ] }
      ] },
    { id: 'queixa', nome: 'Queixa do dia', sub: 'o que a pessoa sente',
      grupos: [
        { id: 'cabeca', nome: 'Cabeça, nervos e emocional', botoes: [
          { q: 'cefaleia', rot: 'Dor de cabeça' },
          { q: 'tontura', rot: 'Tontura / vertigem' },
          { q: 'neuropatia', rot: 'Formigamento' },
          { q: 'saude-mental', rot: 'Tristeza, ansiedade, insônia' }
        ] },
        { id: 'respira', nome: 'Garganta, ouvido e respiração', botoes: [
          { q: 'ivas', rot: 'Garganta, ouvido, gripe' },
          { sintoma: 'tosse', rot: 'Tosse', qs: ['ivas', 'pneumonia', 'tosse-cronica', 'tuberculose', 'asma'] },
          { sintoma: 'falta-de-ar', rot: 'Falta de ar', qs: ['asma', 'dpoc', 'ic', 'pneumonia'] },
          { q: 'crianca-doente', rot: 'Criança com tosse ou falta de ar' }
        ] },
        { id: 'peito', nome: 'Peito e coração', botoes: [
          { q: 'has-dm', rot: 'Pressão alta / açúcar alto' },
          { q: 'ic', rot: 'Pernas inchadas / cansaço aos esforços' }
        ] },
        { id: 'barriga', nome: 'Barriga', botoes: [
          { q: 'dispepsia-drge', rot: 'Azia / dor no estômago' },
          { q: 'diarreia-aguda', rot: 'Diarreia' },
          { q: 'constipacao', rot: 'Intestino preso' },
          { q: 'parasitoses-intestinais', rot: 'Verme' },
          { q: 'hepatites-esteatose', rot: 'Pele ou olho amarelo' },
          { q: 'crianca-doente', rot: 'Criança com diarreia' }
        ] },
        { id: 'urina', nome: 'Urina e genital', botoes: [
          { q: 'itu-cistite', rot: 'Ardência ao urinar' },
          { q: 'ist', rot: 'Corrimento / ferida genital' },
          { q: 'prep-pep', rot: 'Risco de HIV ou violência sexual' },
          { q: 'climaterio', rot: 'Calorão / menopausa' },
          { q: 'planejamento', rot: 'Camisinha falhou ou pílula do dia seguinte' }
        ] },
        { id: 'pele', nome: 'Pele', botoes: [
          { q: 'dermatoses-comuns', rot: 'Coceira, sarna, micose ou mancha que coça' },
          { q: 'hanseniase', rot: 'Mancha dormente' }
        ] },
        { id: 'ossos', nome: 'Ossos e juntas', botoes: [
          { q: 'lombalgia', rot: 'Dor nas costas ou no pescoço' },
          { q: 'ombro-joelho' },
          { q: 'gota', rot: 'Dor e inchaço no dedão ou na junta' },
          { q: 'dor-cronica', rot: 'Dor no corpo há meses' }
        ] },
        { id: 'corpo', nome: 'Corpo todo (febre, cansaço, peso)', botoes: [
          { sintoma: 'febre', rot: 'Febre e dor no corpo', qs: ['arboviroses', 'ivas', 'crianca-doente'] },
          { q: 'anemia', rot: 'Cansaço / palidez' },
          { q: 'tireoide', rot: 'Cansaço, frio, ganho de peso' },
          { q: 'obesidade', rot: 'Quero emagrecer' }
        ] }
      ] },
    { id: 'cronico', nome: 'Retorno de crônico', sub: 'doença que já trata',
      grupos: [
        { id: 'cronico', nome: '', botoes: [
          { q: 'has-dm' },
          { q: 'dislipidemia' },
          { q: 'obesidade', rot: 'Obesidade' },
          { q: 'ic' },
          { q: 'drc' },
          { q: 'asma' },
          { q: 'dpoc' },
          { q: 'tireoide' },
          { q: 'tuberculose', rot: 'Tuberculose (em tratamento)' },
          { q: 'hanseniase', rot: 'Hanseníase (em tratamento)' },
          { q: 'saude-mental' },
          { q: 'dor-cronica' },
          { q: 'gota' },
          { q: 'ombro-joelho', rot: 'Artrose' },
          { q: 'paliativos' }
        ] }
      ] },
    { id: 'exame', nome: 'Exame alterado', sub: 'trouxe resultado fora do normal',
      grupos: [
        { id: 'exame', nome: '', botoes: [
          { q: 'anemia', rot: 'Hemoglobina baixa' },
          { q: 'has-dm', rot: 'Açúcar alto no exame' },
          { q: 'dislipidemia', rot: 'Colesterol alto' },
          { q: 'tireoide', rot: 'TSH alterado' },
          { q: 'hepatites-esteatose', rot: 'TGO/TGP altas ou hepatite reagente' },
          { q: 'drc', rot: 'Creatinina alta / proteína na urina' },
          { q: 'itu-cistite', rot: 'Urocultura positiva' },
          { q: 'ist', rot: 'VDRL ou teste rápido reagente' },
          { q: 'gota', rot: 'Ácido úrico alto' },
          { q: 'parasitoses-intestinais', rot: 'Parasitológico positivo' },
          { q: 'dispepsia-drge', rot: 'Endoscopia / H. pylori' },
          { q: 'tuberculose', rot: 'Escarro ou raio X de tórax alterado' },
          { q: 'dpoc', rot: 'Espirometria alterada' },
          { q: 'rastreamento', rot: 'Preventivo ou mamografia alterados' }
        ] }
      ] }
  ],
  quadros: {
    'puericultura': { faixas: [[0, 36]], etq: '0–2 a', txt: 'do nascimento aos 2 anos', escrito: '2026-10' },
    'crianca-2-10': { faixas: [[24, 132]], etq: '2–10 a', txt: 'de 2 a 10 anos', escrito: '2026-10', nome: 'Puericultura 2–10 anos' },
    'adolescente': { faixas: [[120, 240]], etq: '10–19 a', txt: 'de 10 a 19 anos', escrito: '2026-10' },
    'crianca-doente': { faixas: [[2, 60]], etq: '2 m–5 a', txt: 'de 2 meses a 4 anos e 11 meses', escrito: '2026-10' },
    'prenatal': { faixas: [[120, null]], etq: '≥ 10 a', txt: '10 anos ou mais', escrito: '2026-10', semAvisoAdol: true },
    'puerperio': { faixas: [[120, null]], etq: '≥ 10 a', txt: '10 anos ou mais', escrito: '2026-10', semAvisoAdol: true },
    'planejamento': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'climaterio': { faixas: [[480, null]], etq: '≥ 40 a', txt: '40 anos ou mais', escrito: '2026-10' },
    'has-dm': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'idoso': { faixas: [[720, null]], etq: '≥ 60 a', txt: '60 anos ou mais', escrito: '2026-10' },
    'saude-mental': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'rastreamento': { faixas: [[216, null]], etq: '≥ 18 a', txt: '18 anos ou mais', escrito: '2026-10' },
    'visita-domiciliar': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'paliativos': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'ist': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'tuberculose': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'hanseniase': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'prep-pep': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'dislipidemia': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'drc': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'ic': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'obesidade': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'asma': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10', aidpi: true },
    'dpoc': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'ivas': { faixas: [[2, null]], etq: '≥ 2 m', txt: '2 meses ou mais', escrito: '2026-10' },
    'pneumonia': { faixas: [[2, null]], etq: '≥ 2 m', txt: '2 meses ou mais', escrito: '2026-10' },
    'tosse-cronica': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10', aidpi: true },
    'anemia': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'constipacao': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'diarreia-aguda': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10', aidpi: true },
    'dispepsia-drge': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'hepatites-esteatose': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'parasitoses-intestinais': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'tireoide': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'arboviroses': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10', aidpi: true },
    'dermatoses-comuns': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'itu-cistite': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'cefaleia': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'dor-cronica': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'gota': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'lombalgia': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'neuropatia': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'ombro-joelho': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' },
    'tontura': { faixas: [[144, null]], etq: 'adulto', txt: '12 anos ou mais', escrito: '2026-10' }
  },
  frases: [], faltas: [], linhas: {}
};
