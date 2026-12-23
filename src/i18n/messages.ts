/**
 * Every visible string on the site, in English and Brazilian Portuguese.
 * Proper nouns, company names, package names and the recorded terminal
 * session stay as they are in both languages.
 */

export type Lang = 'en' | 'pt';

export const LANGS: readonly Lang[] = ['en', 'pt'];

/** BCP 47 tag written to `<html lang>`. */
export const HTML_LANG: Record<Lang, string> = { en: 'en', pt: 'pt-BR' };

export interface ProjectCopy {
  tag: string;
  descriptor: string;
  summary?: string;
  highlights?: string[];
  /** Bold outcome shown beside the row: a big value and a short label. */
  figure: { value: string; label: string };
}

export interface ExperienceCopy {
  engagement: string;
  period: string;
  points: string[];
  /** Exact substrings of `points` rendered as bold bone metrics. */
  metrics: string[];
}

export type ThreeBodyMode = 'figure8' | 'lagrange' | 'chaos';

const en = {
  meta: {
    title: 'Gabriel Andrade — Senior Full Stack Engineer',
    description:
      'Gabriel Andrade is a senior full-stack engineer in Madrid building AI-agent platforms with React, TypeScript, Next.js and Python.',
  },
  skipLink: 'Skip to main content',
  nav: {
    label: 'Primary',
    work: 'Work',
    harness: 'Harness',
    projects: 'Projects',
    experience: 'Experience',
    contact: 'Contact',
    cue: 'Work ↓',
  },
  language: {
    group: 'Language',
    en: 'English',
    pt: 'Português',
  },
  hero: {
    headline: [
      'Senior Full Stack Engineer',
      'AI agents in production',
      'React, TypeScript, Next.js, Python',
    ],
    pause: 'Pause motion',
    resume: 'Resume motion',
  },
  work: {
    label: 'Work',
    kicker: 'Departure',
    log: 'Log 01 · Slipped the black hole’s pull. Course set for home.',
    highlights: 'Highlights',
    links: 'Links',
    tryLive: 'Try it live ↓',
    projects: {
      'interactive-ai': {
        tag: 'Current',
        descriptor: 'Agent platform: React/Next.js and Python',
        highlights: [
          'Agent observability',
          'AI workflows',
          'In-product copilot',
        ],
        figure: { value: 'Now', label: 'Current contract, since Mar 2026' },
      },
      'smart-date-input': {
        tag: 'Open source',
        descriptor: 'Date and time input with natural-language parsing',
        summary: 'React and TypeScript component with keyboard navigation.',
        figure: {
          value: 'npm',
          label: 'Published package, React + TypeScript',
        },
      },
      'mms-design-your-own': {
        tag: 'via Valtech',
        descriptor:
          'Frontend for the product configurator used to personalize M&M’s in 12 countries.',
        figure: { value: '12', label: 'countries' },
      },
    } as Record<string, ProjectCopy>,
  },
  harness: {
    label: 'Agent harness',
    kicker: 'Deep space',
    log: 'Log 02 · Nothing but dark out here. Something small and yellow just drifted past the window.',
    status: 'Still in progress',
    lede: 'A factory-style harness for coding agents. An orchestration system routes work between a lead agent and worker agents, and hidden evals grade what they ship.',
    note: 'Private repository while the project is still in progress.',
    facts: [
      'Orchestration: a lead agent assigns tasks to workers, each in its own process on a SQLite (WAL) message bus',
      'Hidden evals per task: a naive solution must fail and a correct one must pass',
      'Workspace tools stay inside the workdir; commands go through an argv allowlist, not a shell',
      'JSON trace per run; TypeScript on Bun with an Ink chat TUI',
    ],
    caption:
      'Recorded offline run without a model key; peers reply locally. Temp paths shortened.',
    imageCredit: 'NGC 1300. Image: NASA, ESA, Hubble Heritage Team.',
  },
  terminal: {
    replay: 'Replay',
    transcript: (title: string) => `${title} transcript`,
  },
  craft: {
    label: 'Open source',
    kicker: 'First light',
    log: 'Log 03 · First light on the horizon. Instruments tested, published, working.',
    lede: 'React/TypeScript date and time input with natural-language parsing and keyboard navigation, published as an npm component.',
    keyboard: 'Keyboard',
    keysHint: 'Move through suggestions and select',
    caption: 'Running the published npm package.',
    imageCredit: 'Milky Way: NASA/Goddard SVS, Gaia DR2.',
  },
  liveDemo: {
    live: 'Live component',
    fromNpm: 'From npm',
    placeholder: 'e.g. next friday 3pm',
    valueLabel: 'Value from onChange',
    inputLabel: 'Try smart-date-input',
    calendar: 'Open calendar',
    locale: 'en-US',
  },
  fourier: {
    label: 'Side project',
    log: 'Log 04 · Course plotted in circles. Orbital anomaly ahead: three bodies, no closed-form answer.',
    heading: 'Fourier',
    title: 'Fourier series drawing',
    lede: 'An outline drawn with a Fourier series. Each axis is a chain of rotating circles, and the shape gets more accurate as terms are added.',
    stages: 'circles per axis',
    caption: 'Canvas 2D. 1,000 samples, up to 100 terms per axis.',
    canvasLabel:
      'A capybara outline traced by two chains of rotating circles, one per axis.',
    unit: 'circles per axis',
    replay: 'Replay',
  },
  experience: {
    label: 'Experience',
    kicker: 'Approach',
    log: 'Log 05 · Approach. Every leg of the route so far, in order.',
    current: 'Current',
    items: {
      InteractiveAI: {
        engagement: 'Contract',
        period: 'Mar 2026 – Present',
        points: [
          'React/Next.js app and Python FastAPI services',
          'Agent observability, AI workflows, in-product copilot',
          'Security hardening of auth and secrets handling',
        ],
        metrics: [],
      },
      'Red Ventures': {
        engagement: 'Contract',
        period: 'May 2024 – Mar 2026',
        points: [
          'Millions of users/month',
          'Strata plan comparison tool',
          'Introduced trunk-based development for a 12-person team',
        ],
        metrics: ['Millions of users/month', '12-person team'],
      },
      Valtech: {
        engagement: 'Contract',
        period: 'Sep 2021 – May 2024',
        points: [
          'Good Eggs: 7,000+ products, web (React/Next.js) and mobile (React Native)',
          "M&M's Design Your Own configurator in 12 countries",
          'Catalyst/LEAP design system cut site rollout times 40%',
        ],
        metrics: ['7,000+ products', '12 countries', '40%'],
      },
      Pacto: {
        engagement: 'Contract',
        period: 'Jul 2019 – Sep 2021',
        points: [
          '1,000+ daily users',
          'USD 1M+/day in payments',
          'Component library that cut dev time 35%',
        ],
        metrics: ['1,000+ daily users', 'USD 1M+/day', '35%'],
      },
    } as Record<string, ExperienceCopy>,
  },
  about: {
    label: 'About',
    kicker: 'Atmosphere',
    log: 'Log 06 · Into the atmosphere. Time to say who’s flying.',
    text: "Senior full stack engineer with seven years of experience in consumer platforms, e-commerce and financial services. I've led modernization projects, improved performance on high-traffic systems and mentored developers.",
  },
  contact: {
    label: 'Contact',
    kicker: 'Landing',
    log: 'Log 07 · Landing. One channel open.',
    lede: 'Email is the best way to reach me.',
  },
  footer: {
    label: 'Footer',
    kicker: 'Home',
    log: 'Log 08 · Home. Far behind, one faint ember: the black hole, still glowing.',
    email: 'Email',
    sections: 'On this page',
    contact: 'Contact',
    language: 'Language',
    top: 'Back to top',
    built: 'Built with React, TypeScript and WebGL.',
    caption: 'Home. End of page.',
    /** Map label on the night Earth. */
    city: 'Madrid · 40.4° N, 3.7° W',
    earthLabel:
      'The night side of Earth over the Iberian Peninsula, with city lights and one city marked.',
  },
  eggs: {
    threeBody: {
      trigger: 'Open a three-body gravity simulation',
      title: 'Three bodies',
      modesLabel: 'Starting orbit',
      modes: {
        figure8: 'Figure-8',
        lagrange: 'Lagrange',
        chaos: 'Chaos',
      } as Record<ThreeBodyMode, string>,
      notes: {
        figure8:
          'Three equal masses chasing each other around one figure-eight. Found numerically by Moore (1993); its existence was proven by Chenciner and Montgomery (2000).',
        lagrange:
          'Lagrange’s equilateral solution (1772): the triangle keeps its shape and spins.',
        chaos:
          'A lopsided start. Tiny differences now become completely different paths later.',
      } as Record<ThreeBodyMode, string>,
      caption:
        'Newtonian gravity, integrated step by step. The three-body problem has no general closed-form solution, so most starting points can only be followed numerically.',
      drag: 'Drag a body to move it, then let go.',
      play: 'Play',
      pause: 'Pause',
      reset: 'Reset',
      close: 'Close',
      canvasLabel:
        'Simulation of three bodies orbiting under their mutual gravity.',
    },
    banana: {
      trigger: 'A banana adrift in deep space',
      title: 'Antimatter banana',
      facts: [
        'That dark swirl is artistic licence: no banana has ever been caught emitting dark matter. What it really emits is stranger: antimatter.',
        'Bananas contain potassium-40 (K-40). Roughly once every 1–2 hours, a K-40 atom in a banana emits a positron: an antielectron.',
        'The positron meets an electron and both annihilate into two 511 keV gamma rays, flying out in opposite directions.',
        'Your body does it too: about 150 positrons per hour.',
      ],
      rays: '511 keV',
      close: 'Close',
    },
    hawking: {
      trigger: 'A distant amber point',
      line: 'Hawking radiation (predicted in 1974): black holes aren’t perfectly black. Quantum effects should make them glow faintly and, very slowly, evaporate.',
    },
  },
};

export type Messages = typeof en;

const pt: Messages = {
  meta: {
    title: 'Gabriel Andrade — Engenheiro Full Stack Sênior',
    description:
      'Gabriel Andrade é engenheiro full stack sênior em Madri e desenvolve plataformas de agentes de IA com React, TypeScript, Next.js e Python.',
  },
  skipLink: 'Pular para o conteúdo principal',
  nav: {
    label: 'Principal',
    work: 'Trabalhos',
    harness: 'Harness',
    projects: 'Projetos',
    experience: 'Experiência',
    contact: 'Contato',
    cue: 'Trabalhos ↓',
  },
  language: {
    group: 'Idioma',
    en: 'English',
    pt: 'Português',
  },
  hero: {
    headline: [
      'Engenheiro Full Stack Sênior',
      'Agentes de IA em produção',
      'React, TypeScript, Next.js, Python',
    ],
    pause: 'Pausar movimento',
    resume: 'Retomar movimento',
  },
  work: {
    label: 'Trabalhos',
    kicker: 'Partida',
    log: 'Diário 01 · Escapamos da gravidade do buraco negro. Agora é volta pra casa.',
    highlights: 'Destaques',
    links: 'Links',
    tryLive: 'Testar ao vivo ↓',
    projects: {
      'interactive-ai': {
        tag: 'Atual',
        descriptor: 'Plataforma de agentes: React/Next.js e Python',
        highlights: [
          'Observabilidade de agentes',
          'Fluxos de IA',
          'Copiloto no produto',
        ],
        figure: { value: 'Agora', label: 'Contrato atual, desde Mar 2026' },
      },
      'smart-date-input': {
        tag: 'Open source',
        descriptor: 'Campo de data e hora que entende linguagem natural',
        summary: 'Componente React e TypeScript com navegação por teclado.',
        figure: {
          value: 'npm',
          label: 'Pacote publicado, React + TypeScript',
        },
      },
      'mms-design-your-own': {
        tag: 'via Valtech',
        descriptor:
          'Frontend do configurador usado para personalizar M&M’s em 12 países.',
        figure: { value: '12', label: 'países' },
      },
    },
  },
  harness: {
    label: 'Harness de agentes',
    kicker: 'Espaço profundo',
    log: 'Diário 02 · Só escuridão por aqui. Algo pequeno e amarelo acabou de passar pela janela.',
    status: 'Em andamento',
    lede: 'Um harness no estilo fábrica para agentes de código. Um sistema de orquestração distribui o trabalho entre um agente líder e agentes workers, e evals ocultos avaliam o que eles entregam.',
    note: 'Repositório privado enquanto o projeto está em andamento.',
    facts: [
      'Orquestração: o agente líder atribui tarefas aos workers, cada um em seu próprio processo, sobre um barramento de mensagens em SQLite (WAL)',
      'Evals ocultos por tarefa: uma solução ingênua precisa falhar e a correta precisa passar',
      'As ferramentas do workspace ficam restritas ao diretório de trabalho; os comandos passam por uma allowlist de argv, sem shell',
      'Trace em JSON a cada execução; TypeScript com Bun e uma TUI de chat em Ink',
    ],
    caption:
      'Execução gravada offline, sem chave de modelo; os peers respondem localmente. Caminhos temporários encurtados.',
    imageCredit: 'NGC 1300. Imagem: NASA, ESA, Hubble Heritage Team.',
  },
  terminal: {
    replay: 'Repetir',
    transcript: (title: string) => `Transcrição: ${title}`,
  },
  craft: {
    label: 'Open source',
    kicker: 'Primeira luz',
    log: 'Diário 03 · Primeira luz no horizonte. Instrumentos testados, publicados e funcionando.',
    lede: 'Campo de data e hora em React/TypeScript que entende linguagem natural e tem navegação por teclado, publicado como componente no npm.',
    keyboard: 'Teclado',
    keysHint: 'Navegue pelas sugestões e selecione',
    caption: 'Rodando o pacote publicado no npm.',
    imageCredit: 'Via Láctea: NASA/Goddard SVS, Gaia DR2.',
  },
  liveDemo: {
    live: 'Componente ao vivo',
    fromNpm: 'Direto do npm',
    placeholder: 'ex.: next friday 3pm',
    valueLabel: 'Valor do onChange',
    inputLabel: 'Teste o smart-date-input',
    calendar: 'Abrir calendário',
    locale: 'pt-BR',
  },
  fourier: {
    label: 'Projeto paralelo',
    log: 'Diário 04 · Rota traçada em círculos. Anomalia orbital à frente: três corpos, nenhuma fórmula fechada.',
    heading: 'Fourier',
    title: 'Desenho com série de Fourier',
    lede: 'Um contorno desenhado com uma série de Fourier. Cada eixo é uma cadeia de círculos girando, e a forma fica mais precisa a cada termo adicionado.',
    stages: 'círculos por eixo',
    caption: 'Canvas 2D. 1.000 amostras, até 100 termos por eixo.',
    canvasLabel:
      'O contorno de uma capivara traçado por duas cadeias de círculos girando, uma por eixo.',
    unit: 'círculos por eixo',
    replay: 'Repetir',
  },
  experience: {
    label: 'Experiência',
    kicker: 'Aproximação',
    log: 'Diário 05 · Aproximação. Cada trecho da rota até aqui, em ordem.',
    current: 'Atual',
    items: {
      InteractiveAI: {
        engagement: 'Contrato',
        period: 'Mar 2026 – Atual',
        points: [
          'App em React/Next.js e serviços em Python com FastAPI',
          'Observabilidade de agentes, fluxos de IA, copiloto no produto',
          'Reforço de segurança na autenticação e no tratamento de segredos',
        ],
        metrics: [],
      },
      'Red Ventures': {
        engagement: 'Contrato',
        period: 'Mai 2024 – Mar 2026',
        points: [
          'Milhões de usuários por mês',
          'Ferramenta de comparação de planos Strata',
          'Introduzi o trunk-based development em uma equipe de 12 pessoas',
        ],
        metrics: ['Milhões de usuários por mês', 'equipe de 12 pessoas'],
      },
      Valtech: {
        engagement: 'Contrato',
        period: 'Set 2021 – Mai 2024',
        points: [
          'Good Eggs: mais de 7.000 produtos, web (React/Next.js) e mobile (React Native)',
          "Configurador M&M's Design Your Own em 12 países",
          'Design system Catalyst/LEAP reduziu em 40% o tempo de lançamento de sites',
        ],
        metrics: ['mais de 7.000 produtos', '12 países', '40%'],
      },
      Pacto: {
        engagement: 'Contrato',
        period: 'Jul 2019 – Set 2021',
        points: [
          'Mais de 1.000 usuários por dia',
          'Mais de US$ 1 milhão por dia em pagamentos',
          'Biblioteca de componentes que reduziu o tempo de desenvolvimento em 35%',
        ],
        metrics: [
          'Mais de 1.000 usuários por dia',
          'US$ 1 milhão por dia',
          '35%',
        ],
      },
    },
  },
  about: {
    label: 'Sobre',
    kicker: 'Atmosfera',
    log: 'Diário 06 · Entrando na atmosfera. Hora de dizer quem está pilotando.',
    text: 'Engenheiro full stack sênior com sete anos de experiência em plataformas de consumo, e-commerce e serviços financeiros. Liderei projetos de modernização, melhorei a performance de sistemas de alto tráfego e fiz mentoria de outros desenvolvedores.',
  },
  contact: {
    label: 'Contato',
    kicker: 'Pouso',
    log: 'Diário 07 · Pouso. Um canal aberto.',
    lede: 'O melhor jeito de falar comigo é por e-mail.',
  },
  footer: {
    label: 'Rodapé',
    kicker: 'Casa',
    log: 'Diário 08 · Em casa. Lá atrás, uma brasa fraca: o buraco negro, ainda brilhando.',
    email: 'E-mail',
    sections: 'Nesta página',
    contact: 'Contato',
    language: 'Idioma',
    top: 'Voltar ao topo',
    built: 'Feito com React, TypeScript e WebGL.',
    caption: 'Em casa. Fim da página.',
    city: 'Madri · 40,4° N, 3,7° O',
    earthLabel:
      'O lado noturno da Terra sobre a Península Ibérica, com as luzes das cidades e uma cidade marcada.',
  },
  eggs: {
    threeBody: {
      trigger: 'Abrir uma simulação gravitacional de três corpos',
      title: 'Três corpos',
      modesLabel: 'Órbita inicial',
      modes: {
        figure8: 'Oito',
        lagrange: 'Lagrange',
        chaos: 'Caos',
      },
      notes: {
        figure8:
          'Três massas iguais perseguindo umas às outras em um único oito. Encontrada numericamente por Moore (1993); sua existência foi provada por Chenciner e Montgomery (2000).',
        lagrange:
          'A solução equilátera de Lagrange (1772): o triângulo mantém a forma e gira.',
        chaos:
          'Um começo desequilibrado. Diferenças mínimas agora viram trajetórias completamente diferentes depois.',
      },
      caption:
        'Gravidade newtoniana, integrada passo a passo. O problema dos três corpos segue sem solução geral em forma fechada, então a maioria dos pontos de partida só pode ser acompanhada numericamente.',
      drag: 'Arraste um corpo para movê-lo e depois solte.',
      play: 'Continuar',
      pause: 'Pausar',
      reset: 'Reiniciar',
      close: 'Fechar',
      canvasLabel: 'Simulação de três corpos orbitando sob a gravidade mútua.',
    },
    banana: {
      trigger: 'Uma banana à deriva no espaço profundo',
      title: 'Banana de antimatéria',
      facts: [
        'Esse redemoinho escuro é licença poética: nenhuma banana foi pega emitindo matéria escura. O que ela emite de verdade é ainda mais estranho: antimatéria.',
        'Bananas contêm potássio-40 (K-40). Mais ou menos uma vez a cada 1–2 horas, um átomo de K-40 em uma banana emite um pósitron: um antielétron.',
        'O pósitron encontra um elétron e os dois se aniquilam em dois raios gama de 511 keV, que saem em direções opostas.',
        'Seu corpo também faz isso: cerca de 150 pósitrons por hora.',
      ],
      rays: '511 keV',
      close: 'Fechar',
    },
    hawking: {
      trigger: 'Um ponto âmbar distante',
      line: 'Radiação Hawking (prevista em 1974): buracos negros não são perfeitamente negros. Efeitos quânticos devem fazê-los brilhar fracamente e, muito devagar, evaporar.',
    },
  },
};

export const MESSAGES: Record<Lang, Messages> = { en, pt };
