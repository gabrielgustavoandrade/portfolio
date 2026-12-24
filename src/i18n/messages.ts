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

export interface SideProjectCopy {
  summary: string;
}

export interface PlatformStage {
  name: string;
  detail: string;
  note: string;
}

export interface PlatformPillar {
  title: string;
  body: string;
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
      'Gabriel Andrade is a Senior Full Stack Engineer in Madrid building platforms for AI agents with React, TypeScript, Next.js and Python.',
  },
  skipLink: 'Skip to main content',
  nav: {
    label: 'Primary',
    work: 'Work',
    harness: 'Harness',
    platform: 'Platform',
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
      'Platforms for AI agents',
      'React, TypeScript, Next.js, Python',
    ],
    pause: 'Pause motion',
    resume: 'Resume motion',
  },
  work: {
    label: 'Work',
    kicker: 'Departure',
    highlights: 'Highlights',
    links: 'Links',
    projects: {
      'interactive-ai': {
        tag: 'Agent platform',
        descriptor:
          'Enterprise platform for building and running AI agents in production.',
        summary:
          'Next.js and Python/FastAPI on Kubernetes, plus the production Copilot agent.',
        since: 'Since Mar 2026',
      },
      'red-ventures': {
        tag: 'Energy marketplaces',
        descriptor:
          'Built energy e-commerce marketplaces (SaveOnEnergy, ChooseEnergy, ChooseTexasPower), including Strata plan comparison, for millions of users a month.',
        summary:
          'Introduced trunk-based development (~40% faster dev) and led 2–⁠3 engineers.',
        figure: {
          value: '~50–60%',
          label: 'Faster site speed across energy marketplaces',
        },
      },
      valtech: {
        tag: 'Global commerce',
        descriptor:
          'M&M’s Design Your Own customizer across 12 countries: cut configurator image payload 65% and API calls 50%.',
        summary:
          'Plus the Good Eggs web and React Native app, 7,000+ products.',
        figure: {
          value: '500K+',
          label: 'Customizations a month across 12 countries',
        },
      },
    } as Record<string, ProjectCopy>,
    side: {
      kicker: 'Personal & open source',
      items: {
        holdout: {
          summary:
            'Coding-agent harness with hidden evals: 8/8 correct fixes vs 3/8 naive.',
        },
        'smart-date-input': {
          summary:
            'Natural-language React date and time input, like “next friday 3pm”.',
        },
      } as Record<string, SideProjectCopy>,
    },
  },
  platform: {
    label: 'Agent platform',
    kicker: 'Orbit',
    name: 'InteractiveAI',
    lede: 'Domain experts and engineers author, govern, evaluate and observe AI agents that behave reliably in production.',
    loopTitle: 'Production agent loop',
    loopBack: 'Back to Author',
    stages: [
      {
        name: 'Author',
        detail: 'Policies, routines, tools',
        note: 'Plain language, versioned',
      },
      {
        name: 'Run',
        detail: 'Governed turn by turn',
        note: 'Model routing, scoped connectors',
      },
      {
        name: 'Evaluate',
        detail: 'Per-turn evals',
        note: 'Structured checks on every decision',
      },
      {
        name: 'Observe',
        detail: 'Traces and sessions',
        note: 'ClickHouse observability',
      },
      {
        name: 'Improve',
        detail: 'Copilot agent',
        note: 'Reads traces and evals to refine policies and routines',
      },
    ] as PlatformStage[],
    pillars: [
      {
        title: 'Composable operational specs',
        body: 'Domain experts and engineers author policies, routines and tools without waiting on an engineering queue.',
      },
      {
        title: 'Per-turn governance and observability',
        body: 'Structured per-turn evaluations and ClickHouse trace tooling to inspect and verify every agent decision at scale.',
      },
      {
        title: 'Production platform architecture',
        body: 'React/Next.js frontend and Python/FastAPI services on Kubernetes, with hardened authentication and scoped secrets handling.',
      },
    ] as PlatformPillar[],
  },
  harness: {
    label: 'Agent harness',
    kicker: 'Deep space',
    status: 'In progress',
    lede: 'A harness for running coding agents as a team, graded by checks they never see.',
    note: 'Private repo for now.',
    facts: [
      'A lead agent delegates to workers, each in its own process, over a SQLite (WAL) message bus',
      'Hidden evals per task: a naive solution must fail and a correct one must pass',
      'Workspace tools stay inside the workdir; commands go through an argv allowlist, not a shell',
      'JSON trace per run; TypeScript on Bun with an Ink chat TUI',
    ],
    caption:
      'Recorded offline without a model key; peers reply locally. Cut to the key steps, temp paths shortened.',
    imageCredit: 'NGC 1300. Image: NASA, ESA, Hubble Heritage Team.',
  },
  terminal: {
    replay: 'Replay',
    transcript: (title: string) => `${title} transcript`,
  },
  experience: {
    label: 'Experience',
    kicker: 'Approach',
    current: 'Current',
    items: {
      InteractiveAI: {
        engagement: 'Contract',
        period: 'Mar 2026 – Present',
        points: [
          'Building the platform where domain experts and engineers author, govern and observe AI agents',
          'Composable policies, routines and tools, with per-turn evals and traces in ClickHouse',
          'Built the production Copilot agent, which helps teams scaffold and improve their agents',
          'Next.js and Python/FastAPI on Kubernetes; hardened auth and secrets handling',
        ],
        metrics: [],
      },
      'Red Ventures': {
        engagement: 'Contract',
        period: 'May 2024 – Mar 2026',
        points: [
          'Built energy e-commerce marketplaces, including Strata plan comparison, for millions of users a month',
          'Introduced trunk-based development for a 12-person team: ~40% faster development',
          'Made the sites ~50–60% faster and led 2–⁠3 engineers',
        ],
        metrics: [
          '~50–60% faster',
          'millions of users a month',
          '12-person team',
          '~40% faster',
        ],
      },
      Valtech: {
        engagement: 'Contract',
        period: 'Sep 2021 – May 2024',
        points: [
          'M&M’s Design Your Own: 500K+ customizations a month in 12 countries',
          'Cut the configurator’s image payload 65% and its API calls 50%',
          'Good Eggs: shipped web (React/Next.js) and mobile (React Native) for 7,000+ products',
          'Catalyst/LEAP design system cut site rollout times 40%',
        ],
        metrics: [
          '500K+',
          '12 countries',
          '65%',
          '50%',
          '7,000+ products',
          '40%',
        ],
      },
      Pacto: {
        engagement: 'Contract',
        period: 'Jul 2019 – Sep 2021',
        points: [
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
    text: 'Senior Full Stack Engineer with seven years across consumer platforms, e-commerce and financial services. Today I build a scalable platform where domain experts, not just engineers, create AI agents that behave reliably in production. I work the same way: coding agents plan, implement and test, and harnesses and evals check everything before it merges. Based in Madrid.',
  },
  contact: {
    label: 'Contact',
    kicker: 'Landing',
    lede: 'Based in Madrid (CET). Email is the fastest way to reach me.',
  },
  footer: {
    label: 'Footer',
    kicker: 'Home',
    email: 'Email',
    sections: 'On this page',
    contact: 'Contact',
    language: 'Language',
    top: 'Back to top',
    built: 'Built with React, TypeScript and WebGL.',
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
      'Gabriel Andrade é Engenheiro Full Stack Sênior em Madri e desenvolve plataformas para agentes de IA com React, TypeScript, Next.js e Python.',
  },
  skipLink: 'Pular para o conteúdo principal',
  nav: {
    label: 'Principal',
    work: 'Trabalhos',
    harness: 'Harness',
    platform: 'Plataforma',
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
      'Plataformas para agentes de IA',
      'React, TypeScript, Next.js, Python',
    ],
    pause: 'Pausar movimento',
    resume: 'Retomar movimento',
  },
  work: {
    label: 'Trabalhos',
    kicker: 'Partida',
    highlights: 'Destaques',
    links: 'Links',
    projects: {
      'interactive-ai': {
        tag: 'Plataforma de agentes',
        descriptor:
          'Plataforma corporativa para criar e operar agentes de IA em produção.',
        summary:
          'Next.js e Python/FastAPI no Kubernetes, além do agente Copilot em produção.',
        since: 'Desde mar. 2026',
      },
      'red-ventures': {
        tag: 'Marketplaces de energia',
        descriptor:
          'Construí marketplaces de e-commerce de energia (SaveOnEnergy, ChooseEnergy, ChooseTexasPower), incluindo o comparador de planos Strata, para milhões de usuários por mês.',
        summary:
          'Introduzi o trunk-based development (~40% mais rápido) e liderei 2–⁠3 engenheiros.',
        figure: {
          value: '~50–60%',
          label: 'Mais velocidade nos marketplaces de energia',
        },
      },
      valtech: {
        tag: 'E-commerce global',
        descriptor:
          'Personalizador M&M’s Design Your Own em 12 países: reduzi em 65% o peso das imagens do configurador e em 50% as chamadas de API.',
        summary:
          'Além do app web e React Native do Good Eggs, com mais de 7.000 produtos.',
        figure: {
          value: '500 mil+',
          label: 'Personalizações por mês em 12 países',
        },
      },
    },
    side: {
      kicker: 'Pessoal e open source',
      items: {
        holdout: {
          summary:
            'Harness de agentes de código com evals ocultos: 8/8 de acertos contra 3/8 da solução ingênua.',
        },
        'smart-date-input': {
          summary:
            'Campo de data e hora em React com linguagem natural; o parser entende apenas inglês (“next friday 3pm”).',
        },
      },
    },
  },
  platform: {
    label: 'Plataforma de agentes',
    kicker: 'Órbita',
    name: 'InteractiveAI',
    lede: 'Especialistas de domínio e engenheiros criam, governam, avaliam e observam agentes de IA que se comportam bem em produção.',
    loopTitle: 'Ciclo dos agentes em produção',
    loopBack: 'Volta para Criar',
    stages: [
      {
        name: 'Criar',
        detail: 'Políticas, rotinas, ferramentas',
        note: 'Em linguagem natural, versionadas',
      },
      {
        name: 'Executar',
        detail: 'Governado turno a turno',
        note: 'Roteamento de modelos, conectores com escopo',
      },
      {
        name: 'Avaliar',
        detail: 'Evals por turno',
        note: 'Checks estruturados em cada decisão',
      },
      {
        name: 'Observar',
        detail: 'Traces e sessões',
        note: 'Observabilidade no ClickHouse',
      },
      {
        name: 'Melhorar',
        detail: 'Agente Copilot',
        note: 'Lê traces e evals para refinar políticas e rotinas',
      },
    ],
    pillars: [
      {
        title: 'Especificações operacionais componíveis',
        body: 'Especialistas de domínio e engenheiros criam políticas, rotinas e ferramentas sem esperar na fila da engenharia.',
      },
      {
        title: 'Governança e observabilidade por turno',
        body: 'Avaliações estruturadas em cada turno e ferramentas de trace no ClickHouse para inspecionar e verificar cada decisão dos agentes em escala.',
      },
      {
        title: 'Arquitetura de plataforma em produção',
        body: 'Frontend em React/Next.js e serviços em Python/FastAPI no Kubernetes, com autenticação reforçada e segredos com escopo.',
      },
    ],
  },
  harness: {
    label: 'Harness de agentes',
    kicker: 'Espaço profundo',
    status: 'Em andamento',
    lede: 'Um harness para rodar agentes de código em equipe, avaliados por checks que eles nunca veem.',
    note: 'Repositório privado por enquanto.',
    facts: [
      'Um agente líder delega aos workers, cada um em seu próprio processo, sobre um barramento de mensagens em SQLite (WAL)',
      'Evals ocultos por tarefa: uma solução ingênua precisa falhar e a correta precisa passar',
      'As ferramentas do workspace ficam restritas ao diretório de trabalho; os comandos passam por uma allowlist de argv, sem shell',
      'Trace em JSON a cada execução; TypeScript com Bun e uma TUI de chat em Ink',
    ],
    caption:
      'Gravado offline, sem chave de modelo; os peers respondem localmente. Recortado nos passos principais, caminhos temporários encurtados.',
    imageCredit: 'NGC 1300. Imagem: NASA, ESA, Hubble Heritage Team.',
  },
  terminal: {
    replay: 'Repetir',
    transcript: (title: string) => `Transcrição: ${title}`,
  },
  experience: {
    label: 'Experiência',
    kicker: 'Aproximação',
    current: 'Atual',
    items: {
      InteractiveAI: {
        engagement: 'Contrato',
        period: 'mar 2026 – atual',
        points: [
          'Construo a plataforma em que especialistas de domínio e engenheiros criam, governam e observam agentes de IA',
          'Políticas, rotinas e ferramentas componíveis, com evals por turno e traces no ClickHouse',
          'Criei o agente Copilot em produção, que ajuda equipes a estruturar e melhorar seus agentes',
          'Next.js e Python/FastAPI no Kubernetes; reforço de segurança na autenticação e nos segredos',
        ],
        metrics: [],
      },
      'Red Ventures': {
        engagement: 'Contrato',
        period: 'mai 2024 – mar 2026',
        points: [
          'Construí marketplaces de e-commerce de energia, incluindo o comparador de planos Strata, para milhões de usuários por mês',
          'Introduzi o trunk-based development em uma equipe de 12 pessoas: desenvolvimento ~40% mais rápido',
          'Deixei os sites ~50–60% mais rápidos e liderei 2–⁠3 engenheiros',
        ],
        metrics: [
          '~50–60% mais rápidos',
          'milhões de usuários por mês',
          'equipe de 12 pessoas',
          '~40% mais rápido',
        ],
      },
      Valtech: {
        engagement: 'Contrato',
        period: 'set 2021 – mai 2024',
        points: [
          'M&M’s Design Your Own: mais de 500 mil personalizações por mês em 12 países',
          'Reduzi em 65% o peso das imagens do configurador e em 50% as chamadas de API',
          'Good Eggs: entreguei web (React/Next.js) e mobile (React Native) para mais de 7.000 produtos',
          'Design system Catalyst/LEAP reduziu em 40% o tempo de lançamento de sites',
        ],
        metrics: [
          '500 mil',
          '12 países',
          '65%',
          '50%',
          'mais de 7.000 produtos',
          '40%',
        ],
      },
      Pacto: {
        engagement: 'Contrato',
        period: 'jul 2019 – set 2021',
        points: [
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
    text: 'Engenheiro Full Stack Sênior com sete anos em plataformas de consumo, e-commerce e serviços financeiros. Hoje construo uma plataforma escalável em que especialistas de domínio, não só engenheiros, criam agentes de IA que se comportam bem em produção. Trabalho do mesmo jeito: agentes de código planejam, implementam e testam, e harnesses e evals conferem tudo antes do merge. Moro em Madri.',
  },
  contact: {
    label: 'Contato',
    kicker: 'Pouso',
    lede: 'Moro em Madri (CET). E-mail é o jeito mais rápido de falar comigo.',
  },
  footer: {
    label: 'Rodapé',
    kicker: 'Casa',
    email: 'E-mail',
    sections: 'Nesta página',
    contact: 'Contato',
    language: 'Idioma',
    top: 'Voltar ao topo',
    built: 'Feito com React, TypeScript e WebGL.',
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
