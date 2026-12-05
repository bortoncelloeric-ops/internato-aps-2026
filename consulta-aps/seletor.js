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
  frases: [], faltas: [],
  /* Faixa de idade por linha de dose. Chave = rótulo EXATO da linha (d.rot) em ../copiloto/; valor =
     {de, ate} em meses ([de, ate), null = sem teto; naoGest: some com Pré-natal/Puerpério marcado),
     {peso: true} (qualquer idade) ou {gest: true} (só com Pré-natal ou Puerpério, a partir de 10 anos).
     Rótulo fora daqui = linha de adulto (12 anos ou mais). 29 / 30 = 29 dias; 28 / 30 = 4 semanas. */
  linhas: {
    /* haloperidol */
    "Idoso": { de: 216, ate: null },
    "Paliativo, idoso — delirium hiperativo com agitação": { de: 216, ate: null },
    /* decanoato-de-haloperidol */
    "Primeiros meses": { de: 144, ate: null },
    /* risperidona */
    "TEA, agressividade — início (acima de 5 anos)": { de: 60, ate: null },
    "Criança e adolescente": { de: 0, ate: 216 },
    /* carbamazepina */
    "Idoso — neuralgia do trigêmeo ou dor neuropática (PCDT Dor Crônica)": { de: 216, ate: null },
    /* amitriptilina */
    "Idoso — dor crônica, neuropática ou nociplástica (PCDT Dor Crônica)": { de: 216, ate: null },
    "Paliativo, idoso — dor neuropática ou crônica (adjuvante analgésico)": { de: 216, ate: null },
    /* diazepam */
    "Bebê e criança (de 29 dias até o início da puberdade) — crise convulsiva de 5 minutos ou mais": { de: 29 / 30, ate: 180 },
    /* midazolam */
    "Criança fora do período neonatal — crise convulsiva de 5 minutos ou mais, sem acesso venoso (segunda escolha, IM)": { de: 29 / 30, ate: 144 },
    "Criança fora do período neonatal — crise convulsiva de 5 minutos ou mais, sem acesso venoso (segunda escolha, intranasal)": { de: 29 / 30, ate: 144 },
    /* acamprosato */
    "Manutenção — acima de 60 kg": { peso: true },
    "Manutenção — abaixo de 60 kg (fonte BR)": { peso: true },
    /* metilfenidato */
    "Criança e adolescente — liberação prolongada (OROS)": { de: 0, ate: 216 },
    /* atomoxetina */
    "Criança e adolescente abaixo de 70 kg": { de: 0, ate: 216 },
    "Criança e adolescente acima de 70 kg": { de: 0, ate: 216 },
    /* sulfato-ferroso */
    "Gestante sem anemia (Hb de 11 g/dL ou mais) — prevenção": { gest: true },
    "Gestante com anemia leve a moderada (Hb de 8 a 11 g/dL) — tratamento": { gest: true },
    "Puérpera sem anemia — prevenção": { gest: true },
    "Adulto não gestante — anemia ferropriva, tratamento (PCDT)": { de: 144, ate: null, naoGest: true },
    "Adulto não gestante, inclusive idoso (o TeleCondutas não separa o idoso) — anemia ferropriva, faixa e esquemas": { de: 144, ate: null, naoGest: true },
    "Idoso — anemia ferropriva, depois de corrigida a causa do sangramento (PCDT)": { de: 216, ate: null },
    /* acido-folico */
    "Gestante e mulher que planeja engravidar — prevenção de defeito do tubo neural (rotina)": { de: 120, ate: null },
    "Epilepsia em uso de anticonvulsivante — pré-concepção e gestação": { de: 120, ate: null },
    "Trombofilia, inclusive síndrome antifosfolípide — gestação planejada": { de: 120, ate: null },
    "Gestante com anemia megaloblástica por deficiência de folato — tratamento": { gest: true },
    /* acido-acetilsalicilico */
    "Gestante com 1 fator de alto risco ou 2 de risco moderado para pré-eclâmpsia — prevenção": { gest: true },
    /* carbonato-de-calcio */
    "Gestante com 1 fator de alto risco ou 2 de risco moderado para pré-eclâmpsia — prevenção, junto com o AAS": { gest: true },
    /* espiramicina */
    "Gestante com toxoplasmose aguda (IgM reagente, com ou sem IgG) — iniciar na USF": { gest: true },
    /* nifedipino */
    "Gestante — crise ou emergência hipertensiva (Quadro 17), DEPOIS do sulfato de magnésio": { gest: true },
    "Gestante — HAS, manutenção (Quadro 3 do Manual de Gestação de Alto Risco, p. 150)": { gest: true },
    /* carvedilol */
    "Gestante (Quadro 16)": { gest: true },
    /* hidralazina */
    "Gestante, via oral (Quadro 16)": { gest: true },
    /* sulfato-de-magnesio */
    "Gestante com eclâmpsia que será transferida (nota do Quadro 6, p. 160)": { gest: true },
    /* medroxiprogesterona */
    "Contracepção — atraso de mais de duas semanas": { de: 144, ate: null },
    /* dipirona */
    "Criança a partir de 3 meses e com 5 kg ou mais — dengue (febre e dor)": { de: 3, ate: 144 },
    "Acima de 15 anos — chikungunya, fase aguda (em horário fixo)": { de: 180, ate: null },
    /* paracetamol */
    "Criança a partir de 2 meses — dengue (febre e dor)": { de: 2, ate: 144 },
    /* penicilina-benzatina */
    "Sífilis recente (primária, secundária ou latente recente, até 1 ano de evolução)": { de: 144, ate: null },
    "Sífilis tardia (latente tardia, latente de duração ignorada ou terciária) — não gestante": { de: 144, ate: null, naoGest: true },
    "Gestante — sífilis recente": { gest: true },
    "Gestante — sífilis tardia, latente de duração ignorada ou terciária": { gest: true },
    "Violência sexual — profilaxia, teste rápido de sífilis não reagente, pessoa com mais de 45 kg (criança, adolescente ou adulto), inclusive gestante": { peso: true },
    "Violência sexual — profilaxia, teste rápido de sífilis não reagente, criança ou adolescente com menos de 45 kg": { de: 0, ate: 216 },
    "Criança de 2 meses a 5 anos — infecção moderada de garganta (nesta idade vale esta linha, não a do CAB 28)": { de: 2, ate: 60 },
    "Faringoamigdalite estreptocócica — criança acima de 5 anos, adolescente e adulto (CAB 28)": { de: 60, ate: null },
    /* doxiciclina */
    "Sífilis recente — alternativa à penicilina (não gestante, não lactante)": { de: 144, ate: null, naoGest: true },
    "Sífilis tardia — alternativa à penicilina (não gestante, não lactante)": { de: 144, ate: null, naoGest: true },
    "Clamídia — alternativa à azitromicina, exceto gestante": { de: 144, ate: null, naoGest: true },
    /* ceftriaxona */
    "Parceria sexual de mulher com DIP (últimos 2 meses) — junto da azitromicina": { de: 144, ate: null },
    "Violência sexual — profilaxia, pessoa com mais de 45 kg (criança, adolescente ou adulto), inclusive gestante — junto da azitromicina": { peso: true },
    "Violência sexual — profilaxia, criança ou adolescente com menos de 45 kg — junto da azitromicina": { de: 0, ate: 216 },
    /* azitromicina */
    "Linfogranuloma venéreo — alternativa à doxiciclina, preferencial na gestante": { de: 144, ate: null },
    "Parceria sexual de mulher com DIP (últimos 2 meses) — junto da ceftriaxona": { de: 144, ate: null },
    "Violência sexual — profilaxia, pessoa com mais de 45 kg (criança, adolescente ou adulto), inclusive gestante — junto da ceftriaxona": { peso: true },
    "Violência sexual — profilaxia, criança ou adolescente com menos de 45 kg — junto da ceftriaxona": { de: 0, ate: 216 },
    "Faringoamigdalite estreptocócica em alérgico à penicilina — criança, adolescente ou adulto": { de: 0, ate: null },
    /* metronidazol */
    "Vaginose bacteriana — 1ª opção, inclusive gestante, lactante e puérpera": { de: 144, ate: null },
    "Tricomoníase — 1ª opção, inclusive gestante, lactante e puérpera; parceria com o mesmo esquema": { de: 144, ate: null },
    "Violência sexual — profilaxia de tricomoníase, pessoa com mais de 45 kg (criança, adolescente ou adulto; não no 1º trimestre da gestação)": { peso: true },
    "Violência sexual — profilaxia de tricomoníase, criança ou adolescente com menos de 45 kg": { de: 0, ate: 216 },
    "Criança — giardíase": { de: 0, ate: 144 },
    /* aciclovir */
    "Herpes genital — primeiro episódio (também na gestante, em qualquer trimestre)": { de: 144, ate: null },
    "Supressão — 6 ou mais episódios por ano": { de: 144, ate: null },
    "Gestante — supressão a partir da 36ª semana, se a primoinfecção foi na gestação ou as recidivas foram frequentes": { gest: true },
    /* nitrato-de-miconazol */
    "Candidíase vulvovaginal — 1ª opção, inclusive gestante e lactante": { de: 144, ate: null },
    "Candidíase orofaríngea — adulto, criança e bebê": { de: 0, ate: null },
    /* fluconazol */
    "Candidíase vulvovaginal não complicada — 2ª opção (não gestante, não lactante)": { de: 144, ate: null, naoGest: true },
    "Criança — tinea corporis extensa ou que falhou no tópico": { de: 0, ate: 144 },
    "Adulto e criança — tinea capitis (2ª linha: eficácia menor que a da griseofulvina e da terbinafina)": { de: 0, ate: null },
    "Criança a partir de 2 meses — candidíase orofaríngea sem resposta ao tópico": { de: 2, ate: 144 },
    /* rifampicina-isoniazida-pirazinamida-etambutol */
    "Adulto e adolescente (≥ 10 anos), 20 a 35 kg — fase intensiva": { de: 120, ate: null },
    "Adulto e adolescente (≥ 10 anos), 36 a 50 kg — fase intensiva": { de: 120, ate: null },
    "Adulto e adolescente (≥ 10 anos), 51 a 70 kg — fase intensiva": { de: 120, ate: null },
    "Adulto e adolescente (≥ 10 anos), acima de 70 kg — fase intensiva": { de: 120, ate: null },
    "Nefropata com clearance de creatinina abaixo de 30 mL/min (≥ 10 anos) — esquema com dose fixa": { de: 120, ate: null },
    /* rifampicina-isoniazida */
    "Adulto e adolescente (≥ 10 anos), 20 a 35 kg — fase de manutenção": { de: 120, ate: null },
    "Adulto e adolescente (≥ 10 anos), 36 a 50 kg — fase de manutenção": { de: 120, ate: null },
    "Adulto e adolescente (≥ 10 anos), 51 a 70 kg — fase de manutenção": { de: 120, ate: null },
    "Adulto e adolescente (≥ 10 anos), acima de 70 kg — fase de manutenção": { de: 120, ate: null },
    "Duração da manutenção — TB pulmonar ou extrapulmonar (exceto meningoencefálica e osteoarticular), ≥ 10 anos": { de: 120, ate: null },
    "Duração da manutenção — adolescente de 10 a menos de 16 anos com TB pulmonar NÃO grave (NI nº 5/2024, vale sobre o Manual)": { de: 120, ate: 192 },
    "Duração da manutenção — TB meningoencefálica ou osteoarticular, ≥ 10 anos (manejo hospitalar e secundário)": { de: 120, ate: null },
    "Criança abaixo de 10 anos, de 4 a 25 kg — fase de manutenção (NI nº 5/2024)": { de: 0, ate: 120 },
    /* isoniazida */
    "ILTB — adulto e adolescente (≥ 10 anos), esquema 6H ou 9H": { de: 120, ate: null },
    "ILTB — criança abaixo de 10 anos": { de: 0, ate: 120 },
    "Recém-nascido que mora com caso bacilífero — quimioprofilaxia primária (duração)": { de: 0, ate: 29 / 30 },
    "Criança abaixo de 10 anos, até 20 kg — TB, fases intensiva e de manutenção (Quadro 22; de 4 a 25 kg a NI nº 5/2024 manda o dispersível em dose fixa)": { de: 0, ate: 120 },
    "Criança abaixo de 10 anos, 21 a 25 kg — TB (Quadro 22; nessa faixa a NI nº 5/2024 manda o dispersível em dose fixa; com exatamente 25 kg a NI põe a criança nas duas faixas — se for dose individualizada, é esta linha)": { de: 0, ate: 120 },
    "Criança abaixo de 10 anos, 26 kg ou mais — TB, dose individualizada (NI nº 5/2024)": { de: 0, ate: 120 },
    /* rifampicina */
    "ILTB — adulto e adolescente (≥ 10 anos), esquema 4R": { de: 120, ate: null },
    "ILTB — criança abaixo de 10 anos, esquema 4R (preferido nessa idade)": { de: 0, ate: 120 },
    "Recém-nascido que mora com caso bacilífero — quimioprofilaxia primária com a suspensão, alternativa à isoniazida (duração)": { de: 0, ate: 29 / 30 },
    "Criança abaixo de 10 anos, 26 a 30 kg — TB, dose individualizada (NI nº 5/2024)": { de: 0, ate: 120 },
    "Criança abaixo de 10 anos, 31 a 35 kg — TB, dose individualizada": { de: 0, ate: 120 },
    "Criança abaixo de 10 anos, 36 kg ou mais — TB, dose individualizada": { de: 0, ate: 120 },
    /* isoniazida-rifapentina */
    "ILTB — acima de 14 anos E acima de 30 kg (dose fixa combinada)": { de: 168, ate: null },
    "ILTB — menor de 14 anos ou abaixo de 30 kg": { peso: true },
    /* pirazinamida */
    "Criança abaixo de 10 anos, até 20 kg — TB, fase intensiva 2RHZ (Quadro 22; de 4 a 25 kg a NI nº 5/2024 manda o dispersível em dose fixa RHZ)": { de: 0, ate: 120 },
    "Criança abaixo de 10 anos, 21 a 25 kg — TB, fase intensiva (Quadro 22; nessa faixa a NI nº 5/2024 manda o dispersível em dose fixa; com exatamente 25 kg a NI põe a criança nas duas faixas — se for dose individualizada, é esta linha)": { de: 0, ate: 120 },
    "Criança abaixo de 10 anos, 26 a 35 kg — TB, fase intensiva, dose individualizada (NI nº 5/2024)": { de: 0, ate: 120 },
    "Criança abaixo de 10 anos, 36 a 44 kg — TB, fase intensiva, dose individualizada": { de: 0, ate: 120 },
    "Criança abaixo de 10 anos, 45 kg ou mais — TB, fase intensiva, dose individualizada": { de: 0, ate: 120 },
    /* piridoxina */
    "Gestante em esquema com isoniazida — prevenção": { gest: true },
    "Criança com TB e HIV ou desnutrição": { de: 0, ate: 144 },
    "Lactente de mãe em uso de isoniazida, só em aleitamento exclusivo": { de: 0, ate: 24 },
    /* pqt-u */
    "Acima de 50 kg (adulto ou criança) — PQT-U Adulto, dose mensal supervisionada": { peso: true },
    "Acima de 50 kg — PQT-U Adulto, dose autoadministrada": { peso: true },
    "30 a 50 kg (criança ou adulto) — PQT-U Infantil, dose mensal supervisionada": { peso: true },
    "30 a 50 kg — PQT-U Infantil, dose autoadministrada": { peso: true },
    "Criança abaixo de 30 kg — adaptação da PQT-U Infantil, dose mensal supervisionada": { de: 0, ate: 144 },
    "Criança abaixo de 30 kg — adaptação, dose autoadministrada": { de: 0, ate: 144 },
    /* clofazimina */
    "Criança — eritema nodoso hansênico (decisão de clínico experiente)": { de: 0, ate: 144 },
    "Adulto e criança — tratamento da infecção (PQT-U)": { de: 0, ate: null },
    /* prednisona */
    "Criança — reação tipo 1": { de: 0, ate: 144 },
    "Adulto e adolescente (≥ 10 anos) — TB meningoencefálica ou osteoarticular, adjuvante (início no hospital ou na referência)": { de: 120, ate: null },
    "Criança abaixo de 10 anos — TB meningoencefálica ou osteoarticular, adjuvante (início no hospital ou na referência)": { de: 0, ate: 120 },
    "Adolescente (12 anos ou mais) e adulto — exacerbação de asma (o PCDT dá esta dose para a exacerbação grave)": { de: 144, ate: null },
    /* talidomida */
    "Adulto (18 anos ou mais) — reação tipo 2 (eritema nodoso hansênico) SEM neurite, orquite ou episclerite": { de: 216, ate: null },
    /* hidrocortisona */
    "Adulto — crise grave de asma, até a remoção (vale também para o adolescente com puberdade iniciada)": { de: 96, ate: null },
    "Adulto — anafilaxia que persiste depois da adrenalina (segunda linha; vale também para o adolescente com puberdade iniciada)": { de: 96, ate: null },
    "Criança de 2 meses até o início da puberdade — anafilaxia, segunda linha depois da adrenalina": { de: 2, ate: 180 },
    "Criança de 2 meses até o início da puberdade — crise de asma grave ou muito grave": { de: 2, ate: 180 },
    /* tenofovir-entricitabina */
    "PrEP diária — qualquer pessoa elegível (acima de 15 anos e com mais de 35 kg)": { de: 180, ate: null },
    /* tenofovir-lamivudina */
    "Adulto — PEP, esquema preferencial com dolutegravir (gestante: o mesmo, em qualquer idade gestacional)": { de: 144, ate: null },
    "Criança ou adolescente — PEP": { de: 0, ate: 216 },
    /* dolutegravir */
    "Adulto — PEP, com tenofovir/lamivudina (gestante: o mesmo, em qualquer idade gestacional)": { de: 144, ate: null },
    "Criança acima de 6 anos com 20 kg ou mais, e adolescente com 20 kg ou mais — PEP": { de: 72, ate: 216 },
    "Criança de 4 semanas a 6 anos, de 3 a 19 kg — PEP": { de: 28 / 30, ate: 84 },
    /* zidovudina-lamivudina */
    "Adulto — PEP quando o tenofovir não pode ser usado, com dolutegravir (gestante: o mesmo)": { de: 144, ate: null },
    "Criança ou adolescente abaixo de 35 kg, a partir de 4 semanas; abaixo de 4 semanas, Módulo 1": { de: 28 / 30, ate: 216 },
    /* darunavir-ritonavir */
    "Gestante — PEP quando o dolutegravir não pode ser usado": { gest: true },
    "Criança — PEP, só se o dolutegravir não puder ser usado": { de: 0, ate: 144 },
    /* digoxina */
    "Adulto não idoso — ICFEr sintomática apesar de tratamento otimizado (Quadro 5, dose inicial)": { de: 144, ate: null },
    "Idoso — ICFEr": { de: 216, ate: null },
    /* sais-de-reidratacao-oral */
    "Adulto (13 anos ou mais) — dengue, grupos A e B: volume do dia": { de: 156, ate: null },
    "Criança abaixo de 13 anos — dengue, grupos A e B: volume do dia": { de: 0, ate: 156 },
    /* cloreto-de-sodio-0-9 */
    "A partir de 1 ano, inclusive adulto — diarreia com desidratação grave (plano C), fase de expansão": { de: 12, ate: null },
    "Menor de 1 ano — diarreia com desidratação grave (plano C), fase de expansão": { de: 0, ate: 12 },
    "Criança até o início da puberdade — suspeita de cetoacidose, até a remoção: 1ª hora": { de: 0, ate: 180 },
    "Dengue grupo C (sinal de alarme), adulto e criança — começar na UBS e manter no transporte": { de: 0, ate: null },
    "Dengue grupo D (choque), adulto e criança — começar na UBS e manter no transporte": { de: 0, ate: null },
    /* ondansetrona */
    "Adulto e criança acima de 10 anos (mais de 30 kg) — vômitos persistentes no plano B": { de: 120, ate: null },
    "Criança de 2 a 10 anos (até 30 kg) — vômitos persistentes no plano B": { de: 24, ate: 132 },
    "Criança de 6 meses a 2 anos — vômitos persistentes no plano B": { de: 6, ate: 36 },
    /* ciprofloxacino */
    "Adulto, adolescente e criança acima de 10 anos com mais de 30 kg — disenteria com comprometimento do estado geral": { de: 120, ate: null },
    "Mulher adulta não gestante — ITU complicada ou com sintoma sistêmico, quando há como tratar em casa": { de: 144, ate: null, naoGest: true },
    /* albendazol */
    "Tricuríase (SBP, guia pediátrico; sem linha do MS)": { de: 0, ate: 216 },
    "Criança a partir de 2 anos (SBP) — ascaridíase, ancilostomíase ou enterobíase": { de: 24, ate: 144 },
    "Criança de 12 a 24 meses (SBP) — ascaridíase ou ancilostomíase": { de: 12, ate: 25 },
    /* ivermectina */
    "Pessoa com 15 kg ou mais — estrongiloidíase (guia de bolso MS)": { peso: true },
    "Pessoa com 15 kg ou mais — escabiose (guia de bolso MS)": { peso: true },
    "Criança com 15 kg ou mais (SBP) — estrongiloidíase": { de: 0, ate: 144 },
    /* praziquantel */
    "Criança de 2 anos ou mais — esquistossomose mansoni (o GVS não define a idade em que passa a 50 mg/kg)": { de: 24, ate: 144 },
    /* levotiroxina */
    "Adulto saudável abaixo de 60 anos — hipotireoidismo primário franco": { de: 144, ate: null },
    "Idoso ou cardiopata — hipotireoidismo primário franco": { de: 144, ate: null },
    "Idoso acima de 80 anos, ou com coronariopatia ou insuficiência cardíaca (SBEM)": { de: 144, ate: null },
    "Gestante — hipotireoidismo franco diagnosticado na gestação": { gest: true },
    "Gestante que já usava levotiroxina — ao confirmar a gestação": { gest: true },
    "Gestante — hipotireoidismo subclínico com TSH acima de 4,0, com indicação de tratar": { gest: true },
    "Gestante — TSH entre 2,6 e 4,0, quando se opta por tratar": { gest: true },
    /* metimazol */
    "Gestante a partir de 16 semanas — doença de Graves": { gest: true },
    /* propiltiouracil */
    "Gestante no 1º trimestre — doença de Graves": { gest: true },
    /* amoxicilina */
    "Criança de 2 meses a 5 anos — pneumonia (respiração rápida, sem sinal geral de perigo)": { de: 2, ate: 60 },
    "Criança de 2 meses a 5 anos — infecção aguda do ouvido": { de: 2, ate: 60 },
    "Criança de 2 meses a 5 anos — infecção aguda do ouvido que não melhorou em dois dias de amoxicilina": { de: 2, ate: 60 },
    "Adulto com comorbidade, antibiótico nos últimos 3 meses ou risco de pneumococo resistente — PAC ambulatorial, sempre junto de um macrolídeo": { de: 144, ate: null },
    "Gestante — bacteriúria assintomática (escolha para estreptococo do grupo B e Enterococcus faecalis)": { gest: true },
    /* amoxicilina-clavulanato */
    "Adulto — rinossinusite bacteriana aguda moderada a grave, ou leve em quem usou antibiótico nas últimas 4 a 6 semanas": { de: 144, ate: null },
    "Criança de 2 meses a 5 anos — segunda linha na pneumonia": { de: 2, ate: 60 },
    "Criança de 2 meses a 5 anos — segunda linha na infecção aguda do ouvido": { de: 2, ate: 60 },
    "Criança de 2 meses a 5 anos — segunda linha na infecção moderada de garganta": { de: 2, ate: 60 },
    "Mulher adulta, gestante ou não — cistite (2ª linha)": { de: 144, ate: null },
    /* oseltamivir */
    "Adulto — tratamento (síndrome gripal com fator de risco, SRAG, gestante e puérpera)": { de: 144, ate: null },
    "Criança de 1 ano ou mais, até 15 kg — tratamento": { de: 12, ate: 144 },
    "Criança de 1 ano ou mais, acima de 15 até 23 kg — tratamento": { de: 12, ate: 144 },
    "Criança de 1 ano ou mais, acima de 23 até 40 kg — tratamento": { de: 12, ate: 144 },
    "Criança de 1 ano ou mais, acima de 40 kg — tratamento": { de: 12, ate: 144 },
    "Lactente de 29 dias a 8 meses — tratamento (recém-nascido até 28 dias: linha pela idade gestacional)": { de: 29 / 30, ate: 9 },
    "Criança de 9 a 11 meses — tratamento": { de: 9, ate: 12 },
    "Recém-nascido (até 28 dias) — tratamento, pela idade gestacional": { de: 0, ate: 29 / 30 },
    /* salbutamol */
    "Exacerbação leve a moderada de asma — spray com espaçador (a linha do PCDT não separa idade) — criança de até 5 anos: conferir com a preceptora (a AIDPI usa 2 a 4 jatos por dose)": { de: 0, ate: null },
    "Criança de 2 meses a 5 anos — sibilância, tratamento em casa (spray de 100 mcg por jato, com espaçador)": { de: 2, ate: 60 },
    "Criança de 2 meses a 5 anos — sibilância, nebulização quando não há spray": { de: 2, ate: 60 },
    /* brometo-de-ipratropio */
    "Criança até o início da puberdade — crise de asma grave ou muito grave, junto do beta-2 (protocolo pediátrico do SAMU)": { de: 0, ate: 180 },
    /* beclometasona */
    "Adolescente (12 anos ou mais) e adulto com asma — dose baixa, a de início e de manutenção da maioria (spray de partícula padrão)": { de: 144, ate: null },
    "Adolescente (12 anos ou mais) e adulto com asma — dose média": { de: 144, ate: null },
    "Adolescente (12 anos ou mais) e adulto com asma — dose alta (só por tempo limitado, com reavaliação)": { de: 144, ate: null },
    "Criança de 6 a 11 anos com asma — dose baixa (spray de partícula padrão)": { de: 72, ate: 144 },
    "Criança de 6 a 11 anos com asma — dose média": { de: 72, ate: 144 },
    "Criança de até 5 anos — teste terapêutico de asma (2 a 3 meses)": { de: 0, ate: 72 },
    "Adolescente e adulto com asma — intervalo entre as doses": { de: 144, ate: null },
    /* budesonida */
    "Adolescente (12 anos ou mais) e adulto com asma — dose baixa": { de: 144, ate: null },
    "Criança de 6 a 11 anos com asma — dose baixa": { de: 72, ate: 144 },
    /* formoterol-budesonida */
    "Adolescente (12 anos ou mais) e adulto com asma — etapas 1 e 2, alívio anti-inflamatório sob demanda (AIR)": { de: 144, ate: null },
    "Adolescente (12 anos ou mais) e adulto com asma — etapa 3 (MART: manutenção e alívio com o mesmo inalador)": { de: 144, ate: null },
    "Adolescente (12 anos ou mais) e adulto com asma — etapas 4 e 5 (MART)": { de: 144, ate: null },
    "Adolescente e adulto — máximo diário (manutenção e alívio somados)": { de: 144, ate: null },
    /* prednisolona */
    "Criança de 2 meses a 5 anos — sibilância moderada que melhorou na unidade, ou leve sem melhora com beta-2 correto há 24 h ou mais": { de: 2, ate: 60 },
    "Criança de 6 a 11 anos — exacerbação de asma": { de: 72, ate: 144 },
    /* nortriptilina */
    "Idoso — dor crônica (PCDT Dor Crônica, Quadro 2)": { de: 216, ate: null },
    /* epinefrina */
    "Adulto — anafilaxia (vale também para o adolescente com puberdade iniciada)": { de: 96, ate: null },
    "Criança — anafilaxia (protocolo pediátrico do SAMU: de 29 dias até o início da puberdade)": { de: 29 / 30, ate: 180 },
    /* prometazina */
    "Criança de 5 a 10 anos — mesma indicação": { de: 60, ate: 132 },
    /* glicose-hipertonica */
    "Adulto — hipoglicemia grave (não engole, confuso, convulsionando ou inconsciente; vale também para o adolescente com puberdade iniciada)": { de: 96, ate: null },
    "Criança de 2 meses a 5 anos — doença grave com hipoglicemia, antes de referir": { de: 2, ate: 60 },
    "Criança de mais de 5 anos até o início da puberdade — hipoglicemia (glicemia abaixo de 60) que não pode ser tratada pela boca": { de: 60, ate: 180 },
    /* glucagon */
    "Adulto e criança de 8 anos ou mais — hipoglicemia moderada a grave, sem acesso venoso": { de: 96, ate: null },
    "Criança abaixo de 8 anos — mesma indicação": { de: 0, ate: 96 },
    /* nitrofurantoina */
    "Mulher adulta não gestante — cistite não complicada (1ª linha)": { de: 144, ate: null, naoGest: true },
    "Gestante até 37 semanas — bacteriúria assintomática ou cistite": { gest: true },
    "Gestante — profilaxia até o parto: depois de pielonefrite, ou quando a bacteriúria ou a cistite se repete": { gest: true },
    "Mulher não gestante — profilaxia de ITU de repetição, por 6 a 12 meses": { de: 144, ate: null, naoGest: true },
    /* fosfomicina */
    "Gestante — bacteriúria assintomática ou cistite": { gest: true },
    /* cefalexina */
    "Gestante — profilaxia até o parto (depois de pielonefrite ou de episódio repetido; e, depois de 37 semanas, no lugar da nitrofurantoína)": { gest: true },
    /* sulfametoxazol-trimetoprima */
    "Mulher não gestante — cistite não complicada, só com urocultura mostrando sensibilidade": { de: 144, ate: null, naoGest: true },
    /* permetrina */
    "Escabiose — adulto e criança a partir de três meses (escolha, CAB nº 28)": { de: 3, ate: null },
    /* nistatina */
    "Adulto e criança — candidíase orofaríngea": { de: 0, ate: null },
    "Bebê — candidíase oral (sapinho)": { de: 0, ate: 24 },
    /* terbinafina */
    "Criança a partir de 4 anos — tinea capitis (1ª escolha)": { de: 48, ate: 144 }
  }
};
