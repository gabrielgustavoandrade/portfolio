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
  /** Bold outcome beside the row: a big value and a short label. Only for
   *  real outcomes; a date is not one (see `since`). */
  figure?: { value: string; label: string };
  /** Quiet start-date line shown in the figure slot instead of a numeral. */
  since?: string;
}

export interface PlatformStage {
  name: string;
  detail: string;
  note: string;
}

export interface ExperienceCopy {
  /** One quiet line under the company: scope, or the clients (from data). */
  scope?: string;
  period: string;
  /** The one takeaway of the role, told nowhere else on the page. */
  takeaway: string;
  /** Exact substrings of `scope` / `takeaway` rendered as bold metrics. */
  metrics: string[];
}

export type ThreeBodyMode = 'figure8' | 'lagrange' | 'chaos';

const en = {
  meta: {
    title: 'Gabriel Andrade — Senior Full Stack Engineer',
    description:
      'Gabriel Andrade is a Senior Full Stack Engineer in Madrid. He builds AI agent platforms and production web apps with React, TypeScript, Next.js and Python.',
  },
  skipLink: 'Skip to main content',
  nav: {
    label: 'Primary',
    /** The hero's one cue down into the page ("Work ↓"). */
    work: 'Work',
    email: 'Email',
  },
  language: {
    group: 'Language',
    en: 'English',
    pt: 'Português',
  },
  hero: {
    role: 'Senior Full Stack Engineer',
    stack: 'React, TypeScript, Next.js, Python',
    pause: 'Pause motion',
    resume: 'Resume motion',
  },
  work: {
    label: 'Work',
    kicker: 'Approach',
    highlights: 'Highlights',
    links: 'Links',
    projects: {
      'interactive-ai': {
        tag: 'Agent platform',
        descriptor:
          'An enterprise platform for building and running AI agents in production. I own the screens where teams build their agents and watch how they run.',
        summary: 'Next.js on the front, Python services behind it.',
        since: 'Since Mar 2026',
      },
      'red-ventures': {
        tag: 'Energy marketplaces',
        descriptor:
          'I built energy e-⁠commerce marketplaces (SaveOnEnergy, ChooseEnergy, ChooseTexasPower), including Strata plan comparison, for millions of users a month.',
        summary: 'I also led 2–⁠3 engineers.',
        figure: {
          value: '~25%',
          label: 'Shorter load times, from bundle analysis and caching',
        },
      },
      valtech: {
        tag: 'Global commerce',
        descriptor:
          'On the M&M’s Design Your Own customizer, live in 12 countries, I cut the configurator’s image payload 65% and its API calls 50%.',
        summary:
          'I also shipped the Good Eggs web and React Native app, with 7,000+ products.',
        figure: {
          value: '500K+',
          label: 'Customizations a month',
        },
      },
    } as Record<string, ProjectCopy>,
  },
  platform: {
    label: 'What I do',
    kicker: 'Orbit',
    loopTitle: 'The areas I work in',
    stages: [
      {
        name: 'Front end',
        detail: 'React, Next.js, TypeScript',
        note: 'Dashboards, editors, storefronts',
      },
      {
        name: 'Back end',
        detail: 'Python, FastAPI, PostgreSQL',
        note: 'The services behind the screens',
      },
      {
        name: 'AI agents',
        detail: 'Copilots, evals, traces',
        note: 'Every run can be inspected',
      },
      {
        name: 'Performance',
        detail: 'Load time, images, API calls',
        note: 'Measured before and after',
      },
      {
        name: 'Delivery',
        detail: 'CI/CD, trunk-based development',
        note: 'The pipeline, and training the team on it',
      },
    ] as PlatformStage[],
  },
  harness: {
    label: 'Side projects',
    kicker: 'Deep space',
    status: 'In progress',
    lede: 'My harness for coding agents: they plan, implement and test, while hidden evals check everything before it merges.',
    note: 'Private repo for now.',
    facts: [
      'A lead agent delegates to workers, each in its own process, over a SQLite (WAL) message bus',
      'Workspace tools stay inside the workdir; commands go through an argv allowlist, not a shell',
      'A JSON trace per run; TypeScript on Bun, with an Ink chat TUI',
    ],
    caption:
      'Recorded offline without a model key, so the agents answer locally. The eval check runs a naive and a correct fix against the same hidden checks. Cut to the key steps, temp paths shortened.',
    imageCredit:
      'NGC 1300. Image: NASA, ESA and The Hubble Heritage Team (STScI/AURA). Acknowledgment: P. Knezek (WIYN).',
    dateInput:
      'An open source React date and time input that reads plain language, like “next friday 3pm”.',
  },
  terminal: {
    replay: 'Replay',
    transcript: (title: string) => `${title} transcript`,
  },
  experience: {
    label: 'Experience',
    kicker: 'Atmosphere',
    current: 'Current',
    studied:
      'I studied Computer Science at PUC Goiás. I speak Portuguese and English.',
    items: {
      InteractiveAI: {
        scope: 'Enterprise agent platform',
        period: 'Mar 2026 – Present',
        takeaway:
          'Built the production Copilot agent, which helps teams scaffold and improve their agents.',
        metrics: [],
      },
      'Red Ventures': {
        scope:
          'Through BairesDev, for SaveOnEnergy, ChooseEnergy and ChooseTexasPower',
        period: 'May 2024 – Mar 2026',
        takeaway:
          'Introduced trunk-based development for a 12-⁠person team: ~40% faster development.',
        metrics: ['12-⁠person team', '~40% faster development'],
      },
      Valtech: {
        period: 'Sep 2021 – May 2024',
        takeaway:
          'Worked on the Catalyst/LEAP design system, which cut site rollout times 40%.',
        metrics: ['40%'],
      },
      Pacto: {
        scope: '1,000+ daily users\u00a0· USD 1M+/day in payments',
        period: 'Jul 2019 – Sep 2021',
        takeaway: 'Built a component library that cut dev time 35%.',
        metrics: ['1,000+ daily users', 'USD 1M+/day', '35%'],
      },
    } as Record<string, ExperienceCopy>,
  },
  about: {
    label: 'About',
    kicker: 'Departure',
    text: 'I’m a Senior Full Stack Engineer from Goiânia, Brazil. I’ve built software for the web since 2019, and with teams in Europe and the United States since 2021. In 2025 I moved to Madrid.',
    // Two short paragraphs; _underscores_ set a title in italics.
    more: [
      'The hobby I take seriously is coffee. I grind specialty beans for a V60, and in every city I visit I look for the good roasters.',
      'I read fiction, like _The Posthumous Memoirs of Brás Cubas_, _Pebble in the Sky_ and _The Three-Body Problem_, and I love the film _Project Hail Mary_. I also study astronomy, which explains the black hole. Otherwise I’m with my daughter, cooking, listening to music or playing the odd game.',
    ],
  },
  contact: {
    label: 'Contact',
    kicker: 'Landing',
    lede: 'Email is the fastest way to reach me. I’m on Madrid time (CET).',
  },
  footer: {
    kicker: 'Home',
    top: 'Back to top',
    built: 'Built with React, TypeScript and WebGL',
    credits: 'Image credits',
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
      'Gabriel Andrade é Engenheiro Full Stack Sênior em Madri. Constrói plataformas de agentes de IA e aplicações web em produção com React, TypeScript, Next.js e Python.',
  },
  skipLink: 'Pular para o conteúdo principal',
  nav: {
    label: 'Principal',
    work: 'Trabalhos',
    email: 'E-mail',
  },
  language: {
    group: 'Idioma',
    en: 'English',
    pt: 'Português',
  },
  hero: {
    role: 'Engenheiro Full Stack Sênior',
    stack: 'React, TypeScript, Next.js, Python',
    pause: 'Pausar movimento',
    resume: 'Retomar movimento',
  },
  work: {
    label: 'Trabalhos',
    kicker: 'Aproximação',
    highlights: 'Destaques',
    links: 'Links',
    projects: {
      'interactive-ai': {
        tag: 'Plataforma de agentes',
        descriptor:
          'Uma plataforma corporativa para criar e operar agentes de IA em produção. Sou responsável pelas telas em que as equipes criam seus agentes e acompanham como eles rodam.',
        summary: 'Next.js no front-end, serviços em Python por trás.',
        since: 'Desde mar. 2026',
      },
      'red-ventures': {
        tag: 'Marketplaces de energia',
        descriptor:
          'Construí marketplaces de e-⁠commerce de energia (SaveOnEnergy, ChooseEnergy, ChooseTexasPower), incluindo o comparador de planos Strata, para milhões de usuários por mês.',
        summary: 'Também liderei 2–⁠3 engenheiros.',
        figure: {
          value: '~25%',
          label:
            'A menos no tempo de carregamento, com análise de bundle e cache',
        },
      },
      valtech: {
        tag: 'E-commerce global',
        descriptor:
          'No personalizador M&M’s Design Your Own, presente em 12 países, reduzi em 65% o peso das imagens do configurador e em 50% as chamadas de API.',
        summary:
          'Também entreguei o app web e React Native do Good Eggs, com mais de 7.000 produtos.',
        figure: {
          value: '500 mil+',
          label: 'Personalizações por mês',
        },
      },
    },
  },
  platform: {
    // two lines on a phone, never a lone "O"
    label: 'O\u00a0que eu\u00a0faço',
    kicker: 'Órbita',
    loopTitle: 'As áreas em que eu trabalho',
    stages: [
      {
        name: 'Front-end',
        detail: 'React, Next.js, TypeScript',
        note: 'Painéis, editores e lojas',
      },
      {
        name: 'Back-end',
        detail: 'Python, FastAPI, PostgreSQL',
        note: 'Os serviços por trás das telas',
      },
      {
        name: 'Agentes de IA',
        detail: 'Copilots, avaliações, traces',
        note: 'Cada execução pode ser inspecionada',
      },
      {
        name: 'Performance',
        detail: 'Carregamento, imagens, chamadas de API',
        note: 'Medida antes e depois',
      },
      {
        name: 'Entrega',
        detail: 'CI/CD, trunk-based development',
        note: 'O pipeline e o treinamento da equipe',
      },
    ],
  },
  harness: {
    label: 'Projetos pessoais',
    kicker: 'Espaço profundo',
    status: 'Em andamento',
    lede: 'Meu harness para agentes de código: eles planejam, implementam e testam, enquanto avaliações ocultas conferem tudo antes do merge.',
    note: 'Repositório privado por enquanto.',
    facts: [
      'Um agente líder delega aos workers, cada um em seu próprio processo, por um barramento de mensagens em SQLite (WAL)',
      'As ferramentas ficam restritas ao diretório de trabalho; os comandos passam por uma allowlist de argv, sem shell',
      'Um trace em JSON a cada execução; TypeScript com Bun e uma TUI de chat feita em Ink',
    ],
    caption:
      'Gravado offline, sem chave de modelo, então os agentes respondem localmente. A verificação roda uma correção ingênua e uma correta contra os mesmos testes ocultos. Recortado nos passos principais, caminhos temporários encurtados.',
    imageCredit:
      'NGC 1300. Imagem: NASA, ESA e The Hubble Heritage Team (STScI/AURA). Agradecimento: P. Knezek (WIYN).',
    dateInput:
      'Campo de data e hora open source para React que entende linguagem natural; por enquanto, só em inglês (“next friday 3pm”).',
  },
  terminal: {
    replay: 'Repetir',
    transcript: (title: string) => `Transcrição: ${title}`,
  },
  experience: {
    label: 'Experiência',
    kicker: 'Atmosfera',
    current: 'Atual',
    studied:
      'Estudei Ciência da Computação na PUC Goiás. Falo português e inglês.',
    items: {
      InteractiveAI: {
        scope: 'Plataforma corporativa de agentes',
        period: 'mar. 2026 – atual',
        takeaway:
          'Criei o agente Copilot, já em produção, que ajuda equipes a estruturar e melhorar seus agentes.',
        metrics: [],
      },
      'Red Ventures': {
        scope:
          'Pela BairesDev, para SaveOnEnergy, ChooseEnergy e ChooseTexasPower',
        period: 'maio 2024 – mar. 2026',
        takeaway:
          'Introduzi o trunk-based development em uma equipe de 12 pessoas: desenvolvimento ~40% mais rápido.',
        metrics: ['equipe de 12 pessoas', '~40% mais rápido'],
      },
      Valtech: {
        period: 'set. 2021 – maio 2024',
        takeaway:
          'Trabalhei no design system Catalyst/LEAP, que reduziu em 40% o tempo de lançamento de sites.',
        metrics: ['40%'],
      },
      Pacto: {
        scope:
          'Mais de 1.000 usuários por dia\u00a0· mais de US$ 1 milhão por dia em pagamentos',
        period: 'jul. 2019 – set. 2021',
        takeaway:
          'Criei uma biblioteca de componentes que reduziu o tempo de desenvolvimento em 35%.',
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
    kicker: 'Partida',
    text: 'Sou Engenheiro Full Stack Sênior, de Goiânia. Faço software para a web desde 2019 e, desde 2021, trabalho com equipes da Europa e dos Estados Unidos. Em 2025, me mudei para Madri.',
    more: [
      'O hobby que levo a sério é o café. Moo grãos especiais para a V60 e, em cada cidade que visito, procuro as boas torrefações.',
      'Leio ficção, como _Memórias Póstumas de Brás Cubas_, _Pedra no Céu_ e _O Problema dos Três Corpos_, e adoro o filme _Devoradores de Estrelas_. Também estudo astronomia, o que explica o buraco negro. No mais, fico com a minha filha, cozinho, ouço música e jogo de vez em quando.',
    ],
  },
  contact: {
    label: 'Contato',
    kicker: 'Pouso',
    lede: 'E-mail é o jeito mais rápido de falar comigo. Sigo o horário de Madri (CET).',
  },
  footer: {
    kicker: 'Em casa',
    top: 'Voltar ao topo',
    built: 'Feito com React, TypeScript e WebGL',
    credits: 'Créditos das imagens',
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
