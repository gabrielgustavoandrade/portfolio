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
      'Gabriel Andrade is a Senior Full Stack Engineer in Madrid building platforms for AI agents with React, TypeScript, Next.js and Python.',
  },
  skipLink: 'Skip to main content',
  nav: {
    label: 'Primary',
    work: 'Work',
    harness: 'Harness',
    projects: 'Open source',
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
    log: 'Log 01 · Slipped the black hole’s pull. Course set for home.',
    highlights: 'Highlights',
    links: 'Links',
    projects: {
      'interactive-ai': {
        tag: 'Agent platform',
        descriptor:
          'Enterprise platform where domain experts and engineers author, govern and observe AI agents in production.',
        summary:
          'Next.js app and Python/FastAPI services, with per-turn evals and trace tooling.',
        highlights: [
          'Policies, routines and tools',
          'Per-turn evals and traces',
          'Production Copilot agent',
        ],
        figure: { value: '2026', label: 'Since Mar 2026' },
      },
      holdout: {
        tag: 'Coding-agent harness',
        descriptor:
          'A lead agent delegates to isolated workers, and hidden evals grade what ships before merge.',
        figure: {
          value: '8/8',
          label: 'Correct fix on hidden checks; the naive one scores 3/8',
        },
      },
      'smart-date-input': {
        tag: 'Open source',
        descriptor:
          'React date and time input that reads natural language, like “next friday 3pm”.',
        figure: { value: 'npm', label: 'Published package' },
      },
    } as Record<string, ProjectCopy>,
  },
  harness: {
    label: 'Agent harness',
    kicker: 'Deep space',
    log: 'Log 02 · Nothing but dark. Something small and yellow just drifted past.',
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
  craft: {
    label: 'Open source',
    kicker: 'First light',
    log: 'Log 03 · A glow on the horizon. Instruments tested, published, working.',
    lede: 'Type a date the way you’d say it. It runs the published package.',
    keyboard: 'Keyboard',
    keysHint: 'Move through suggestions and select',
    imageCredit: 'Milky Way: NASA/Goddard SVS, Gaia DR2.',
  },
  liveDemo: {
    live: 'Live component',
    placeholder: 'e.g. next friday 3pm',
    valueLabel: 'Value from onChange',
    inputLabel: 'Try smart-date-input',
    calendar: 'Open calendar',
    locale: 'en-US',
  },
  experience: {
    label: 'Experience',
    kicker: 'Approach',
    log: 'Log 04 · Every leg of the route, latest first. Up ahead, three bodies and no closed-form answer.',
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
          '1,000+ daily users and USD 1M+/day in payments',
          'Component library that cut dev time 35%',
        ],
        metrics: ['1,000+ daily users', 'USD 1M+/day', '35%'],
      },
    } as Record<string, ExperienceCopy>,
  },
  about: {
    label: 'About',
    kicker: 'Atmosphere',
    log: 'Log 05 · Into the atmosphere. Time to say who’s flying.',
    text: 'Senior Full Stack Engineer with seven years across consumer platforms, e-commerce and financial services. Today I build a scalable platform where domain experts, not just engineers, create AI agents that behave reliably in production. I work the same way: coding agents plan, implement and test, and harnesses and evals check everything before it merges. Based in Madrid.',
  },
  contact: {
    label: 'Contact',
    kicker: 'Landing',
    log: 'Log 06 · One channel open.',
    lede: 'Based in Madrid (CET). Email is the fastest way to reach me.',
  },
  footer: {
    label: 'Footer',
    kicker: 'Home',
    log: 'Log 07 · Far behind, one faint ember: the black hole, still glowing.',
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
    projects: 'Open source',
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
    log: 'Diário 01 · Livre da gravidade do buraco negro. Agora é volta pra casa.',
    highlights: 'Destaques',
    links: 'Links',
    projects: {
      'interactive-ai': {
        tag: 'Plataforma de agentes',
        descriptor:
          'Plataforma corporativa em que especialistas de domínio e engenheiros criam, governam e observam agentes de IA em produção.',
        summary:
          'App em Next.js e serviços em Python/FastAPI, com evals por turno e ferramentas de trace.',
        highlights: [
          'Políticas, rotinas e ferramentas',
          'Evals por turno e traces',
          'Agente Copilot em produção',
        ],
        figure: { value: '2026', label: 'Desde mar. 2026' },
      },
      holdout: {
        tag: 'Harness de agentes de código',
        descriptor:
          'Um agente líder delega a workers isolados, e evals ocultos avaliam o que é entregue antes do merge.',
        figure: {
          value: '8/8',
          label: 'Solução correta nos checks ocultos; a ingênua fica em 3/8',
        },
      },
      'smart-date-input': {
        tag: 'Open source',
        descriptor:
          'Campo de data e hora em React que entende linguagem natural em inglês, como “next friday 3pm”.',
        figure: { value: 'npm', label: 'Pacote publicado' },
      },
    },
  },
  harness: {
    label: 'Harness de agentes',
    kicker: 'Espaço profundo',
    log: 'Diário 02 · Só escuridão. Algo pequeno e amarelo acabou de passar.',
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
  craft: {
    label: 'Open source',
    kicker: 'Primeira luz',
    log: 'Diário 03 · Um brilho no horizonte. Instrumentos testados, publicados e funcionando.',
    lede: 'Digite uma data como você diria, em inglês: o parser ainda não entende português. Roda o pacote publicado.',
    keyboard: 'Teclado',
    keysHint: 'Navegue pelas sugestões e selecione',
    imageCredit: 'Via Láctea: NASA/Goddard SVS, Gaia DR2.',
  },
  liveDemo: {
    live: 'Componente ao vivo',
    placeholder: 'em inglês, ex.: next friday 3pm',
    valueLabel: 'Valor do onChange',
    inputLabel: 'Teste o smart-date-input',
    calendar: 'Abrir calendário',
    locale: 'pt-BR',
  },
  experience: {
    label: 'Experiência',
    kicker: 'Aproximação',
    log: 'Diário 04 · Cada trecho da rota, do mais recente ao primeiro. À frente, três corpos sem solução fechada.',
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
          'Mais de 1.000 usuários por dia e mais de US$ 1 milhão por dia em pagamentos',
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
    log: 'Diário 05 · Entrando na atmosfera. Hora de dizer quem está pilotando.',
    text: 'Engenheiro Full Stack Sênior com sete anos em plataformas de consumo, e-commerce e serviços financeiros. Hoje construo uma plataforma escalável em que especialistas de domínio, não só engenheiros, criam agentes de IA que se comportam bem em produção. Trabalho do mesmo jeito: agentes de código planejam, implementam e testam, e harnesses e evals conferem tudo antes do merge. Moro em Madri.',
  },
  contact: {
    label: 'Contato',
    kicker: 'Pouso',
    log: 'Diário 06 · Um canal aberto.',
    lede: 'Moro em Madri (CET). E-mail é o jeito mais rápido de falar comigo.',
  },
  footer: {
    label: 'Rodapé',
    kicker: 'Casa',
    log: 'Diário 07 · Lá atrás, uma brasa fraca: o buraco negro, ainda brilhando.',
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
