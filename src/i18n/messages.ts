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
      'Gabriel Andrade is a Senior Full Stack Engineer in Madrid. He builds platforms where domain experts, not just engineers, build and run AI agents, with React, TypeScript, Next.js and Python.',
  },
  skipLink: 'Skip to main content',
  nav: {
    label: 'Primary',
    /** The hero's one cue down into the page ("Work ↓"). */
    work: 'Work',
  },
  language: {
    group: 'Language',
    en: 'English',
    pt: 'Português',
  },
  hero: {
    role: 'Senior Full Stack Engineer',
    /** The thesis, in two hero lines (read as one sentence). */
    thesis: [
      'Platforms where domain experts,',
      'not just engineers, build and run AI agents',
    ],
    stack: 'React, TypeScript, Next.js, Python',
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
          'Where I work today: an enterprise platform for building and running AI agents in production, on Next.js and Python.',
        since: 'Since Mar 2026',
      },
      'red-ventures': {
        tag: 'Energy marketplaces',
        descriptor:
          'I built energy e-⁠commerce marketplaces (SaveOnEnergy, ChooseEnergy, ChooseTexasPower), including Strata plan comparison, for millions of users a month.',
        summary: 'I also led 2–⁠3 engineers.',
        figure: {
          value: '~50–60%',
          label: 'Faster sites across the energy marketplaces',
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
    side: {
      kicker: 'Personal & open source',
      items: {
        holdout: {
          summary:
            'Coding-agent harness with hidden evals a naive fix fails (3/8 checks) and a correct one passes (8/8).',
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
    lede: 'What I build here: one loop that keeps AI agents reliable in production. Every turn is governed, evaluated and traced, and the traces shape the next version.',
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
        body: 'Domain experts write policies, routines and tools themselves, in plain language, without waiting on an engineering queue.',
      },
      {
        title: 'Per-turn governance and observability',
        body: 'Structured evaluations on every turn and ClickHouse trace tooling to inspect and verify each agent decision at scale.',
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
    /** Framing badge: this chapter is not part of the day job. */
    personal: 'Personal project',
    status: 'In progress',
    lede: 'How I work: coding agents plan, implement and test, while hidden evals check everything before it merges.',
    note: 'Private repo for now.',
    facts: [
      'A lead agent delegates to workers, each in its own process, over a SQLite (WAL) message bus',
      'Workspace tools stay inside the workdir; commands go through an argv allowlist, not a shell',
      'A JSON trace per run; TypeScript on Bun, with an Ink chat TUI',
    ],
    caption:
      'Recorded offline without a model key, so the agents answer locally. The eval check runs a naive and a correct fix against the same hidden checks. Cut to the key steps, temp paths shortened.',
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
        scope: 'Enterprise agent platform',
        period: 'Mar 2026 – Present',
        takeaway:
          'Built the production Copilot agent, which helps teams scaffold and improve their agents.',
        metrics: [],
      },
      'Red Ventures': {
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
    kicker: 'Atmosphere',
    text: 'I’m a Senior Full Stack Engineer with seven years across consumer products, e-⁠commerce and financial services. I like software that can show it works: pages whose speed you can measure, agents whose every turn is checked, and changes that pass their evals before they merge.',
  },
  contact: {
    label: 'Contact',
    kicker: 'Landing',
    lede: 'Based in Madrid (CET). Email is the fastest way to reach me.',
  },
  footer: {
    kicker: 'Home',
    top: 'Back to top',
    built: 'Built with React, TypeScript and WebGL',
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
      'Gabriel Andrade é Engenheiro Full Stack Sênior em Madri. Constrói plataformas onde especialistas do negócio, não só engenheiros, criam e operam agentes de IA, com React, TypeScript, Next.js e Python.',
  },
  skipLink: 'Pular para o conteúdo principal',
  nav: {
    label: 'Principal',
    work: 'Trabalhos',
  },
  language: {
    group: 'Idioma',
    en: 'English',
    pt: 'Português',
  },
  hero: {
    role: 'Engenheiro Full Stack Sênior',
    thesis: [
      'Plataformas onde especialistas do negócio,',
      'não só engenheiros, criam agentes de IA',
    ],
    stack: 'React, TypeScript, Next.js, Python',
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
          'Onde trabalho hoje: uma plataforma corporativa para criar e operar agentes de IA em produção, com Next.js e Python.',
        since: 'Desde mar. 2026',
      },
      'red-ventures': {
        tag: 'Marketplaces de energia',
        descriptor:
          'Construí marketplaces de e-⁠commerce de energia (SaveOnEnergy, ChooseEnergy, ChooseTexasPower), incluindo o comparador de planos Strata, para milhões de usuários por mês.',
        summary: 'Também liderei 2–⁠3 engenheiros.',
        figure: {
          value: '~50–60%',
          label: 'Sites mais rápidos nos marketplaces de energia',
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
    side: {
      kicker: 'Pessoal e open source',
      items: {
        holdout: {
          summary:
            'Harness de agentes de código com avaliações ocultas: uma correção ingênua falha (3/8 verificações) e a correta passa (8/8).',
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
    lede: 'O que eu construo aqui: um ciclo que mantém agentes de IA confiáveis em produção. Cada turno é governado, avaliado e registrado, e esses registros orientam a próxima versão.',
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
        note: 'Roteamento de modelos, conectores com escopo restrito',
      },
      {
        name: 'Avaliar',
        detail: 'Avaliações por turno',
        note: 'Verificações estruturadas em cada decisão',
      },
      {
        name: 'Observar',
        detail: 'Traces e sessões',
        note: 'Observabilidade no ClickHouse',
      },
      {
        name: 'Melhorar',
        detail: 'Agente Copilot',
        note: 'Lê traces e avaliações para refinar políticas e rotinas',
      },
    ],
    pillars: [
      {
        title: 'Especificações operacionais modulares',
        body: 'Especialistas do negócio escrevem políticas, rotinas e ferramentas em linguagem natural, sem esperar na fila da engenharia.',
      },
      {
        title: 'Governança e observabilidade por turno',
        body: 'Avaliações estruturadas em cada turno e ferramentas de trace no ClickHouse para inspecionar e verificar cada decisão dos agentes em escala.',
      },
      {
        title: 'Arquitetura de plataforma em produção',
        body: 'Frontend em React/Next.js e serviços em Python/FastAPI no Kubernetes, com autenticação reforçada e segredos com escopo restrito.',
      },
    ],
  },
  harness: {
    // "DE AGENTES" stays together: "DE" never sits alone on a line.
    label: 'Harness de agentes',
    kicker: 'Espaço profundo',
    personal: 'Projeto pessoal',
    status: 'Em andamento',
    lede: 'Como eu trabalho: agentes de código planejam, implementam e testam, enquanto avaliações ocultas conferem tudo antes do merge.',
    note: 'Repositório privado por enquanto.',
    facts: [
      'Um agente líder delega aos workers, cada um em seu próprio processo, por um barramento de mensagens em SQLite (WAL)',
      'As ferramentas ficam restritas ao diretório de trabalho; os comandos passam por uma allowlist de argv, sem shell',
      'Um trace em JSON a cada execução; TypeScript com Bun e uma TUI de chat feita em Ink',
    ],
    caption:
      'Gravado offline, sem chave de modelo, então os agentes respondem localmente. A verificação roda uma correção ingênua e uma correta contra os mesmos testes ocultos. Recortado nos passos principais, caminhos temporários encurtados.',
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
        scope: 'Plataforma corporativa de agentes',
        period: 'mar. 2026 – atual',
        takeaway:
          'Criei o agente Copilot, já em produção, que ajuda equipes a estruturar e melhorar seus agentes.',
        metrics: [],
      },
      'Red Ventures': {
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
    kicker: 'Atmosfera',
    text: 'Sou Engenheiro Full Stack Sênior, com sete anos em produtos de consumo, e-⁠commerce e serviços financeiros. Gosto de software que mostra que funciona: páginas cuja velocidade dá para medir, agentes com cada turno verificado e mudanças que passam nas avaliações antes do merge.',
  },
  contact: {
    label: 'Contato',
    kicker: 'Pouso',
    lede: 'Moro em Madri (CET). E-mail é o jeito mais rápido de falar comigo.',
  },
  footer: {
    kicker: 'Em casa',
    top: 'Voltar ao topo',
    built: 'Feito com React, TypeScript e WebGL',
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
