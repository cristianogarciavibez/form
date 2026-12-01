// Briefing Inteligente v2.2 — fonte de verdade das perguntas, telas e condições.
import type { LucideIcon } from "lucide-react";
import {
  Sparkles, Building2, Store, Megaphone, HelpCircle, FileText, BookOpen, Palette, Map, FileCheck,
  Handshake, Images, Ban, Eye, Rocket, Target, ShoppingBag, Heart, Zap, FlaskConical, GraduationCap,
  Star, MoreHorizontal, Users, Briefcase, UserCheck, UserPlus, BadgeCheck, Crown, Mic, Globe,
  Gem, Flame, PartyPopper, Cpu, HeartHandshake, Minus, Music, Landmark, Compass, Lightbulb,
  Box, Hammer, Plug, Clapperboard, Camera, Gift, Gamepad2, MonitorSmartphone, UserCog, Truck,
  UtensilsCrossed, ScrollText, ClipboardList, BarChart3, Wand2, Hand, Route, Dumbbell, QrCode,
  Trophy, Orbit, Fingerprint, UsersRound, CircleOff, MapPin,
} from "lucide-react";

export type Answers = Record<string, unknown>;
export type TypeValue = "ativacao" | "evento" | "feira" | "campanha" | "indefinido";

export const UNKNOWN = "__nao_sei";
export const RECOMMEND = "__recomendacao";

export interface Option {
  value: string;
  label: string;
  icon?: LucideIcon | undefined;
  exclusive?: boolean | undefined;
  when?: ((a: Answers) => boolean) | undefined;
  /** explicação curta (pilares de prioridade) */
  help?: string | undefined;
  /** token de cor funcional, ex.: "var(--pillar-blue)" */
  color?: string | undefined;
}

export type QuestionType =
  | "text" | "email" | "tel" | "url" | "date" | "textarea" | "color"
  | "single" | "multi" | "points" | "money" | "matrix" | "notice";

/** Cor padrão exibida no seletor da cor da marca (rosa oficial Vibez). */
export const DEFAULT_BRAND_COLOR = "#D60078";

export interface Question {
  id: string;
  screen: string;
  type: QuestionType;
  label: string;
  /** chamada lúdica exibida acima do label utilitário (não substitui o label) */
  prompt?: string | undefined;
  help?: string | undefined;
  placeholder?: string | undefined;
  options?: Option[] | undefined;
  max?: number | undefined;
  required?: boolean | undefined;
  /** Mostra os atalhos "Não sei" / "Quero recomendação" */
  unknown?: boolean | undefined;
  when?: ((a: Answers) => boolean) | undefined;
  /** só para matrix: id da pergunta multi que gera as linhas */
  rowsFrom?: string | undefined;
}

export interface Screen {
  id: string;
  step: number;
  title: string;
  intro?: string | undefined;
}

/** `title` é o nome estável usado na exportação v2.2; `phase` e `element` são a camada narrativa. */
export const STEPS = [
  { n: 1, title: "Seu projeto", phase: "DNA do Construtor de Experiências", element: "a estrutura do palco" },
  { n: 2, title: "Objetivos e público", phase: "Impacto e Público", element: "as caixas de som" },
  { n: 3, title: "Direção criativa", phase: "Direção Criativa", element: "as luzes" },
  { n: 4, title: "Experiências e entregáveis", phase: "Monte o Espetáculo", element: "os refletores" },
  { n: 5, title: "Responsabilidades", phase: "Bastidores Alinhados", element: "o público" },
  { n: 6, title: "Investimento, prazos e seleção", phase: "Combustível e Contagem Regressiva", element: "o letreiro de estreia" },
];

// ---------- helpers de condição ----------
export const tipo = (a: Answers) => a["tipo"] as TypeValue | undefined;
export const isType = (...t: TypeValue[]) => (a: Answers) => t.includes(tipo(a) as TypeValue);
export const isPhysical = isType("ativacao", "evento", "feira");
export const has = (id: string, v: string) => (a: Answers) =>
  Array.isArray(a[id]) && (a[id] as string[]).includes(v);
export const eq = (id: string, v: string) => (a: Answers) => a[id] === v;

const o = (value: string, label: string, icon?: LucideIcon, extra: Partial<Option> = {}): Option => ({
  value, label, icon, ...extra,
});
const simNao = [o("sim", "Sim"), o("nao", "Não")];

export const SCREENS: Screen[] = [
  { id: "s1-contato", step: 1, title: "Vamos nos conhecer", intro: "Quem está por trás desse projeto?" },
  { id: "s1-tipo", step: 1, title: "Que tipo de projeto é esse?" },
  { id: "s1-ideia", step: 1, title: "Conte a ideia do seu jeito" },
  { id: "s1-local", step: 1, title: "Onde vai acontecer?" },
  { id: "s1-formato", step: 1, title: "Alguns detalhes do formato" },
  { id: "s2-objetivos", step: 2, title: "O que esse projeto precisa conquistar?" },
  { id: "s2-publico", step: 2, title: "Para quem estamos criando?" },
  { id: "s2-reacao", step: 2, title: "Como saberemos que deu certo?" },
  { id: "s3-personalidade", step: 3, title: "Qual é a personalidade dessa experiência?" },
  { id: "s3-pesos", step: 3, title: "Distribua 100 pontos", intro: "Onde a energia (e o investimento) deve se concentrar? A soma precisa fechar em exatamente 100." },
  { id: "s3-referencias", step: 3, title: "Referências e limites" },
  { id: "s4-escopo", step: 4, title: "O que entra no escopo?" },
  { id: "s4-mecanicas", step: 4, title: "Como o público vai participar?" },
  { id: "s4-infra", step: 4, title: "Infraestrutura do espaço" },
  { id: "s4-brindes", step: 4, title: "Sobre os brindes" },
  { id: "s4-conteudo", step: 4, title: "Sobre o conteúdo" },
  { id: "s4-dados", step: 4, title: "Dados dos participantes" },
  { id: "s5-matriz", step: 5, title: "Quem faz o quê?", intro: "Nada vem pré-definido. Marque o que você já sabe." },
  { id: "s5-exclusoes", step: 5, title: "Exclusões e fornecedores" },
  { id: "s5-condicoes", step: 5, title: "Condições comerciais" },
  { id: "s6-investimento", step: 6, title: "Investimento" },
  { id: "s6-datas", step: 6, title: "Datas importantes" },
  { id: "s6-selecao", step: 6, title: "Como a proposta será escolhida?" },
  { id: "s6-final", step: 6, title: "Para fechar" },
];

const UNK_MSG = "Use “Não sei” ou “Quero recomendação” quando fizer sentido.";

export const QUESTIONS: Question[] = [
  // ======== 1. SEU PROJETO ========
  { id: "marca", screen: "s1-contato", type: "text", prompt: "Qual é a marca audaciosa que vai parar o trânsito com a gente?", label: "Marca / empresa", required: true },
  { id: "projeto", screen: "s1-contato", type: "text", label: "Nome do projeto", required: true, placeholder: "Pode ser provisório" },
  { id: "responsavel", screen: "s1-contato", type: "text", prompt: "Quem lidera essa missão do lado daí?", label: "Seu nome (responsável)", required: true },
  { id: "email", screen: "s1-contato", type: "email", label: "E-mail", help: "Informe e-mail ou telefone." },
  { id: "telefone", screen: "s1-contato", type: "tel", label: "Telefone / WhatsApp" },
  { id: "site", screen: "s1-contato", type: "text", label: "Site ou Instagram" },
  { id: "cidade", screen: "s1-contato", type: "text", label: "Cidade / local", unknown: true },
  { id: "data_projeto", screen: "s1-contato", type: "date", prompt: "Quando as cortinas precisam abrir?", label: "Data prevista do projeto", unknown: true },

  {
    id: "tipo", screen: "s1-tipo", type: "single", label: "Tipo de projeto", required: true,
    options: [
      o("ativacao", "Ativação / Experiência de marca", Sparkles),
      o("evento", "Evento proprietário / Corporativo", Building2),
      o("feira", "Feira / Congresso / Estande", Store),
      o("campanha", "Campanha / Comunicação", Megaphone),
      o("indefinido", "Ainda não sei / Indefinido", HelpCircle),
    ],
  },

  { id: "ideia", screen: "s1-ideia", type: "textarea", label: "Qual é a ideia, mesmo que ainda crua?", unknown: true },
  {
    id: "materiais", screen: "s1-ideia", type: "multi", label: "Quais materiais você já tem?",
    options: [
      o("briefing_anterior", "Briefing anterior", FileText),
      o("brandbook", "Brandbook", BookOpen),
      o("identidade", "Identidade de campanha", Palette),
      o("planta", "Planta do espaço", Map),
      o("manual_expositor", "Manual do expositor", FileCheck),
      o("contrapartidas", "Contrapartidas do organizador", Handshake),
      o("referencias", "Referências", Images),
      o("nenhum", "Nenhum", Ban, { exclusive: true }),
    ],
  },
  { id: "materiais_links", screen: "s1-ideia", type: "textarea", label: "Links dos materiais", placeholder: "Um link por linha (Drive, Dropbox, site…)", when: (a) => Array.isArray(a["materiais"]) && (a["materiais"] as string[]).length > 0 && !has("materiais", "nenhum")(a) },
  { id: "anexos_aviso", screen: "s1-ideia", type: "notice", label: "Envio de arquivos fica disponível quando o servidor estiver conectado. Por enquanto, compartilhe links.", when: (a) => Array.isArray(a["materiais"]) && (a["materiais"] as string[]).length > 0 && !has("materiais", "nenhum")(a) },

  {
    id: "local", screen: "s1-local", type: "single", label: "O local já está definido?", when: isPhysical,
    options: [o("definido", "Definido", MapPin), o("avaliacao", "Em avaliação", Eye), o("agencia", "A agência propõe", Lightbulb), o("nao_aplica", "Não se aplica", CircleOff)],
  },
  { id: "local_detalhe", screen: "s1-local", type: "text", label: "Qual é o local?", when: (a) => isPhysical(a) && a["local"] === "definido" },

  // condicionais por tipo
  { id: "feira_nome", screen: "s1-formato", type: "text", label: "Nome da feira / congresso", when: isType("feira"), unknown: true },
  { id: "feira_metragem", screen: "s1-formato", type: "text", label: "Metragem do estande (m²)", when: isType("feira"), unknown: true },
  { id: "feira_manual", screen: "s1-formato", type: "single", label: "Já tem o manual do expositor?", when: isType("feira"), options: [o("sim", "Sim"), o("nao", "Não"), o("aguardando", "Aguardando organizador")] },
  { id: "evento_formato", screen: "s1-formato", type: "single", label: "Formato do evento", when: isType("evento"), options: [o("presencial", "Presencial"), o("hibrido", "Híbrido"), o("online", "Online"), o(RECOMMEND, "Quero recomendação")] },
  { id: "evento_programacao", screen: "s1-formato", type: "textarea", label: "Programação prevista", when: isType("evento"), unknown: true },
  { id: "ativacao_contexto", screen: "s1-formato", type: "textarea", label: "Em que contexto a ativação acontece?", placeholder: "Shopping, festival, PDV, rua…", when: isType("ativacao"), unknown: true },
  { id: "ativacao_duracao", screen: "s1-formato", type: "text", label: "Duração prevista", placeholder: "Ex.: 3 dias, 4 fins de semana", when: isType("ativacao"), unknown: true },
  { id: "campanha_canais", screen: "s1-formato", type: "multi", label: "Canais previstos", when: isType("campanha"), options: [o("redes", "Redes sociais"), o("midia_paga", "Mídia paga"), o("ooh", "OOH / mídia exterior"), o("tv_radio", "TV / rádio"), o("influenciadores", "Influenciadores"), o("pdv", "PDV"), o("email_crm", "E-mail / CRM"), o(RECOMMEND, "Quero recomendação", undefined, { exclusive: true })] },
  { id: "campanha_conceito", screen: "s1-formato", type: "single", label: "Já existe um conceito criativo?", when: isType("campanha"), options: simNao },
  { id: "campanha_conceito_detalhe", screen: "s1-formato", type: "textarea", label: "Qual é o conceito?", when: (a) => isType("campanha")(a) && a["campanha_conceito"] === "sim" },
  { id: "indefinido_desafio", screen: "s1-formato", type: "textarea", label: "Qual desafio motivou essa conversa?", when: isType("indefinido") },

  // ======== 2. OBJETIVOS E PÚBLICO ========
  {
    id: "objetivos", screen: "s2-objetivos", type: "multi", label: "Escolha até 3 objetivos", max: 3,
    options: [
      o("reconhecimento", "Reconhecimento de marca", Eye), o("lancamento", "Lançamento", Rocket),
      o("leads", "Geração de leads", Target), o("vendas", "Vendas", ShoppingBag),
      o("relacionamento", "Relacionamento", Heart), o("engajamento", "Engajamento", Zap),
      o("experimentacao", "Experimentação de produto", FlaskConical), o("educacao", "Educação", GraduationCap),
      o("memoravel", "Experiência memorável", Star), o("outro", "Outro", MoreHorizontal),
    ],
  },
  { id: "objetivos_outro", screen: "s2-objetivos", type: "text", label: "Qual outro objetivo?", when: has("objetivos", "outro") },
  { id: "resultado", screen: "s2-objetivos", type: "textarea", label: "Qual é o principal resultado esperado?", unknown: true },

  {
    id: "publico", screen: "s2-publico", type: "multi", prompt: "Quem queremos fazer sorrir, se conectar ou arrepiar?", label: "Público",
    options: [
      o("b2c", "Consumidor final (B2C)", Users), o("b2b", "Empresas (B2B)", Briefcase),
      o("compradores", "Compradores", ShoppingBag), o("clientes", "Clientes atuais", UserCheck),
      o("potenciais", "Clientes potenciais", UserPlus), o("colaboradores", "Colaboradores", BadgeCheck),
      o("executivos", "Executivos / parceiros", Crown), o("imprensa", "Influenciadores / imprensa", Mic),
      o("geral", "Público geral", Globe), o("outro", "Outro", MoreHorizontal),
    ],
  },
  { id: "publico_outro", screen: "s2-publico", type: "text", label: "Qual outro público?", when: has("publico", "outro") },
  {
    id: "faixas", screen: "s2-publico", type: "multi", label: "Faixa etária",
    options: [o("ate18", "Até 18"), o("18_24", "18–24"), o("25_34", "25–34"), o("35_44", "35–44"), o("45_59", "45–59"), o("60", "60+"), o("mistas", "Faixas mistas", undefined, { exclusive: true }), o("indefinido", "Indefinido", undefined, { exclusive: true })],
  },
  { id: "geografia", screen: "s2-publico", type: "single", label: "Abrangência geográfica", options: [o("local", "Local / regional"), o("nacional", "Nacional"), o("internacional", "Internacional"), o("outro", "Outro")] },
  { id: "cor_marca", screen: "s2-publico", type: "color", label: "Cor da marca (opcional)", help: "Registrada no briefing para a equipe criativa. O rosa exibido é apenas o padrão — nada é inferido." },
  { id: "geografia_outro", screen: "s2-publico", type: "text", label: "Descreva a abrangência", when: eq("geografia", "outro") },

  { id: "caracteristicas", screen: "s2-reacao", type: "textarea", label: "Características do público", placeholder: "Hábitos, interesses, comportamento…", unknown: true },
  { id: "feira_visitantes", screen: "s2-reacao", type: "single", label: "Perfil dos visitantes da feira", when: isType("feira"), options: [o("consumidor", "Consumidor"), o("profissional", "Profissional do setor"), o("comprador", "Comprador"), o("distribuidor", "Distribuidor"), o("misto", "Misto"), o("outro", "Outro")] },
  { id: "reacao", screen: "s2-reacao", type: "textarea", label: "Que reação você quer provocar no público?", unknown: true },
  {
    id: "kpis", screen: "s2-reacao", type: "multi", label: "Indicadores de sucesso (KPIs)",
    options: [o("participacao", "Participação"), o("leads", "Leads"), o("vendas", "Vendas"), o("alcance", "Alcance"), o("conteudos", "Conteúdos gerados"), o("nps", "NPS / satisfação"), o("experimentacao", "Experimentação"), o("repercussao", "Repercussão / mídia"), o("recomendacao", "Recomendação"), o("outro", "Outro")],
  },
  { id: "kpis_outro", screen: "s2-reacao", type: "text", label: "Qual outro indicador?", when: has("kpis", "outro") },

  // ======== 3. DIREÇÃO CRIATIVA ========
  {
    id: "personalidade", screen: "s3-personalidade", type: "multi", label: "Personalidade",
    options: [
      o("premium", "Premium", Gem), o("ousado", "Ousado", Flame), o("divertido", "Divertido", PartyPopper),
      o("tecnologico", "Tecnológico", Cpu), o("emocional", "Emocional", HeartHandshake), o("minimalista", "Minimalista", Minus),
      o("pop", "Pop", Music), o("institucional", "Institucional", Landmark), o("explorar", "Quero explorar com a agência", Compass, { exclusive: true }),
    ],
  },
  {
    id: "vibe_festival", screen: "s3-personalidade", type: "single", label: "Vibe de festival (inspiração opcional)",
    help: "Só uma inspiração de energia. Não substitui a personalidade escolhida acima.",
    options: [o("rock", "Rock · disruptivo", Flame), o("pop", "Pop · alta energia", Music), o("acustico", "Acústico · conexão", HeartHandshake), o("outra", "Outra vibe", MoreHorizontal), o("a_definir", "A definir", HelpCircle)],
  },
  { id: "vibe_festival_outra", screen: "s3-personalidade", type: "text", label: "Qual vibe?", when: eq("vibe_festival", "outra") },
  {
    // Pilares físicos: ativação, feira/estande e evento físico (presencial/híbrido).
    // Evento explicitamente online e "indefinido" não veem este painel.
    id: "pesos_ativacao", screen: "s3-pesos", type: "points", label: "Pesos da experiência física",
    when: (a) => isType("ativacao", "feira")(a) || (isType("evento")(a) && a["evento_formato"] !== "online"),
    options: [
      o("cenografia", "Cenografia", undefined, { help: "Quanto o impacto visual do espaço deve parar quem passa?", color: "var(--pillar-blue)" }),
      o("interatividade", "Interatividade", undefined, { help: "Quanto o público deve participar, tocar e agir?", color: "var(--pillar-teal)" }),
      o("brindes", "Brindes", undefined, { help: "Quanto vale uma recompensa para levar para casa?", color: "var(--pillar-yellow)" }),
      o("conteudo", "Conteúdo", undefined, { help: "Quanto importa gerar fotos, vídeos e compartilhamentos?", color: "var(--pillar-purple)" }),
      o("tecnologia", "Tecnologia", undefined, { help: "Quanto peso dar a recursos tecnológicos e telas?", color: "var(--pillar-slate)" }),
    ],
  },
  {
    id: "pesos_campanha", screen: "s3-pesos", type: "points", label: "Pesos da campanha", when: isType("campanha"),
    options: [
      o("conceito", "Conceito", undefined, { help: "Quanto a grande ideia criativa deve liderar?", color: "var(--pillar-blue)" }),
      o("conteudo", "Conteúdo", undefined, { help: "Quanto importa a produção de peças e formatos?", color: "var(--pillar-purple)" }),
      o("alcance", "Alcance", undefined, { help: "Quanto vale chegar ao maior número de pessoas?", color: "var(--pillar-yellow)" }),
      o("engajamento", "Engajamento", undefined, { help: "Quanto o público deve interagir e compartilhar?", color: "var(--pillar-teal)" }),
      o("conversao", "Conversão", undefined, { help: "Quanto pesa transformar atenção em ação concreta?", color: "var(--pillar-slate)" }),
    ],
  },
  { id: "referencias_links", screen: "s3-referencias", type: "textarea", label: "Links de referência", placeholder: "Um por linha" },
  { id: "referencias_motivo", screen: "s3-referencias", type: "textarea", label: "O que você gosta nessas referências?", when: (a) => !!String(a["referencias_links"] ?? "").trim() },
  { id: "restricoes", screen: "s3-referencias", type: "textarea", label: "Existe algo que não pode acontecer?", placeholder: "Cores, temas, concorrentes, tom…" },
  { id: "diretrizes", screen: "s3-referencias", type: "single", label: "Há diretrizes de marca obrigatórias?", options: [o("sim", "Sim"), o("nao", "Não"), o("materiais", "Estão nos materiais enviados")] },
  { id: "diretrizes_detalhe", screen: "s3-referencias", type: "textarea", label: "Quais diretrizes?", when: eq("diretrizes", "sim") },

  // ======== 4. EXPERIÊNCIAS E ENTREGÁVEIS ========
  {
    id: "escopo", screen: "s4-escopo", type: "multi", label: "Selecione o que você espera da agência",
    options: [
      o("estrategia", "Estratégia", Lightbulb), o("identidade", "Identidade visual / conceito", Palette),
      o("cenografia", "Cenografia / projeto 3D", Box, { when: (a) => tipo(a) !== "campanha" }),
      o("producao", "Produção e montagem", Hammer, { when: (a) => tipo(a) !== "campanha" }),
      o("infraestrutura", "Infraestrutura técnica", Plug, { when: (a) => tipo(a) !== "campanha" }),
      o("conteudo", "Conteúdo", Clapperboard), o("foto_video", "Foto e vídeo", Camera), o("brindes", "Brindes", Gift),
      o("dinamicas", "Dinâmicas / mecânicas", Gamepad2), o("tecnologia", "Tecnologia", MonitorSmartphone),
      o("equipe", "Equipe / promotores", UserCog), o("atracoes", "Atrações", Mic),
      o("logistica", "Logística", Truck, { when: (a) => tipo(a) !== "campanha" }),
      o("catering", "Catering / A&B", UtensilsCrossed, { when: (a) => tipo(a) !== "campanha" }),
      o("licencas", "Licenças e alvarás", ScrollText, { when: (a) => tipo(a) !== "campanha" }),
      o("gestao", "Gestão do projeto", ClipboardList), o("relatorio", "Relatório de resultados", BarChart3),
      o("agencia_recomenda", "A agência recomenda", Wand2, { exclusive: true }), o("outros", "Outros", MoreHorizontal),
    ],
  },
  { id: "escopo_outros", screen: "s4-escopo", type: "text", label: "Quais outros entregáveis?", when: has("escopo", "outros") },
  { id: "indispensavel", screen: "s4-escopo", type: "textarea", label: "O que é indispensável de qualquer jeito?", unknown: true },

  {
    id: "mecanicas", screen: "s4-mecanicas", type: "multi", label: "Mecânicas de participação",
    when: (a) => tipo(a) !== "campanha" || has("escopo", "dinamicas")(a) || has("escopo", "tecnologia")(a),
    options: [
      o("livre", "Visitação livre", Route), o("guiada", "Experiência guiada", Hand), o("fisica", "Desafio físico", Dumbbell),
      o("jogos", "Jogos", Gamepad2), o("digital", "Digital / tela", MonitorSmartphone), o("qr", "QR code", QrCode),
      o("premiacoes", "Premiações", Trophy), o("imersiva", "Imersiva", Orbit), o("personalizada", "Personalizada", Fingerprint),
      o("coletiva", "Coletiva", UsersRound), o("sem_interacao", "Sem interação", CircleOff, { exclusive: true }),
      o(RECOMMEND, "Quero recomendação", Wand2, { exclusive: true }), o("outro", "Outro", MoreHorizontal),
    ],
  },
  { id: "mecanicas_outro", screen: "s4-mecanicas", type: "text", label: "Qual outra mecânica?", when: (a) => has("mecanicas", "outro")(a) },
  { id: "ideia_especifica", screen: "s4-mecanicas", type: "single", label: "Você já tem uma ideia específica de experiência?", options: simNao },
  { id: "ideia_especifica_detalhe", screen: "s4-mecanicas", type: "textarea", label: "Conte a ideia", when: eq("ideia_especifica", "sim") },

  { id: "infra_status", screen: "s4-infra", type: "single", label: "O que você já sabe sobre a infraestrutura?", when: isPhysical, options: [o("documentos", "Tenho os documentos"), o("algumas", "Tenho algumas informações"), o("indefinido", "Ainda indefinido"), o("agencia", "A agência avalia")] },
  ...([
    ["infra_metragem", "Metragem"], ["infra_planta", "Planta (link ou descrição)"], ["infra_energia", "Energia, internet e AV"],
    ["infra_horarios", "Horários de montagem e operação"], ["infra_restricoes", "Restrições do espaço"], ["infra_contrapartidas", "Contrapartidas do local / organizador"],
  ] as const).map(([id, label]): Question => ({
    id, screen: "s4-infra", type: "text", label, unknown: true,
    when: (a) => isPhysical(a) && (a["infra_status"] === "documentos" || a["infra_status"] === "algumas"),
  })),

  { id: "brindes_perfil", screen: "s4-brindes", type: "textarea", label: "Perfil dos brindes", placeholder: "Sustentável, tecnológico, colecionável…", when: has("escopo", "brindes"), unknown: true },
  { id: "brindes_quantidade", screen: "s4-brindes", type: "text", label: "Quantidade estimada", when: has("escopo", "brindes"), unknown: true },
  { id: "brindes_mecanica", screen: "s4-brindes", type: "single", label: "Como serão distribuídos?", when: has("escopo", "brindes"), options: [o("todos", "Para todos"), o("participacao", "Mediante participação"), o("premiacao", "Premiação"), o(RECOMMEND, "Quero recomendação")] },
  { id: "brindes_valor", screen: "s4-brindes", type: "text", label: "Valor unitário de referência (R$)", when: has("escopo", "brindes"), unknown: true },

  { id: "conteudo_producao", screen: "s4-conteudo", type: "single", label: "Quem produz o conteúdo?", when: has("escopo", "conteudo"), options: [o("cria", "A agência cria"), o("adapta", "A agência adapta"), o("fornece", "A marca fornece")] },
  { id: "conteudo_formatos", screen: "s4-conteudo", type: "text", label: "Formatos esperados", placeholder: "Reels, vídeo institucional, telas…", when: has("escopo", "conteudo"), unknown: true },
  { id: "conteudo_aprovador", screen: "s4-conteudo", type: "text", label: "Quem aprova o conteúdo?", when: has("escopo", "conteudo"), unknown: true },

  {
    id: "dados", screen: "s4-dados", type: "single", label: "Vamos coletar dados dos participantes?",
    when: (a) => has("escopo", "dinamicas")(a) || has("escopo", "tecnologia")(a) || has("objetivos", "leads")(a) || has("kpis", "leads")(a),
    options: [o("sim", "Sim"), o("nao", "Não"), o("indefinido", "Indefinido")],
  },
  { id: "dados_quais", screen: "s4-dados", type: "text", label: "Quais dados?", when: eq("dados", "sim") },
  { id: "dados_finalidade", screen: "s4-dados", type: "text", label: "Com qual finalidade?", when: eq("dados", "sim") },

  // ======== 5. RESPONSABILIDADES ========
  { id: "resp_modelo", screen: "s5-matriz", type: "single", label: "Como a agência deve atuar?", options: [o("integral", "Responsabilidade integral"), o("parcial", "Parcial"), o("definir", "A definir")] },
  { id: "matriz", screen: "s5-matriz", type: "matrix", label: "Responsável por entregável", rowsFrom: "escopo", when: (a) => matrixRows(a).length > 0 },
  { id: "exclusoes", screen: "s5-exclusoes", type: "single", label: "Algo fica fora do budget da agência?", options: [o("sim", "Sim"), o("nao", "Não"), o("definir", "A definir")] },
  { id: "exclusoes_detalhe", screen: "s5-exclusoes", type: "textarea", label: "O que fica fora e quem é responsável?", placeholder: "Ex.: Mídia paga — Marca", when: eq("exclusoes", "sim") },
  { id: "fornecedores", screen: "s5-exclusoes", type: "single", label: "Já existem fornecedores contratados?", options: [o("sim", "Sim"), o("nao", "Não"), o("indefinido", "Indefinido")] },
  { id: "fornecedores_detalhe", screen: "s5-exclusoes", type: "textarea", label: "Quais e para quê?", when: eq("fornecedores", "sim") },
  {
    id: "condicoes", screen: "s5-condicoes", type: "multi", label: "Condições que se aplicam",
    options: [o("contrato", "Contrato"), o("homologacao", "Homologação de fornecedor"), o("po", "Pedido de compra (PO)"), o("juridico", "Aprovação jurídica"), o("tecnica", "Aprovação técnica"), o("cadastro_terceiros", "Cadastro de terceiros"), o("pagamento_direto", "Pagamento direto pela marca"), o("faturamento", "Regras de faturamento"), o("pagamento", "Prazos de pagamento"), o("nenhuma", "Nenhuma", undefined, { exclusive: true }), o("alinhar", "Alinhar depois", undefined, { exclusive: true })],
  },
  { id: "pagamento_modelo", screen: "s5-condicoes", type: "single", label: "Modelo de pagamento", options: [o("antecipado", "Antecipado"), o("50_50", "50% / 50%"), o("marcos", "Por marcos"), o("pos", "Pós-entrega"), o("politica", "Política da empresa"), o("definir", "A definir")] },
  { id: "pagamento_obs", screen: "s5-condicoes", type: "textarea", label: "Observações sobre pagamento" },

  // ======== 6. INVESTIMENTO, PRAZOS E SELEÇÃO ========
  { id: "investimento", screen: "s6-investimento", type: "money", label: "Investimento previsto" },
  { id: "natureza", screen: "s6-investimento", type: "single", label: "Esse valor é…", when: (a) => (a["investimento"] as Money | undefined)?.mode === "valor", options: [o("teto", "Teto"), o("referencia", "Referência"), o("estimativa", "Estimativa"), o("indefinido", "Indefinido")] },
  { id: "inclusoes", screen: "s6-investimento", type: "multi", label: "O investimento inclui", options: [o("criacao", "Criação"), o("producao", "Produção"), o("gestao", "Gestão"), o("impostos", "Impostos"), o("todos", "Todos", undefined, { exclusive: true }), o("alinhar", "Alinhar", undefined, { exclusive: true })] },

  { id: "data_proposta", screen: "s6-datas", type: "date", label: "Entrega da proposta", unknown: true },
  { id: "data_aprovacao", screen: "s6-datas", type: "date", label: "Aprovação", unknown: true },
  { id: "data_producao", screen: "s6-datas", type: "date", label: "Início da produção", unknown: true },
  { id: "data_montagem", screen: "s6-datas", type: "date", label: "Montagem", unknown: true, when: isPhysical },
  { id: "data_evento", screen: "s6-datas", type: "date", label: "Evento / ativação", unknown: true, when: isPhysical },
  { id: "data_desmontagem", screen: "s6-datas", type: "date", label: "Desmontagem", unknown: true, when: isPhysical },
  { id: "prazo_inegociavel", screen: "s6-datas", type: "single", label: "Existe prazo inegociável?", options: simNao },
  { id: "prazo_inegociavel_detalhe", screen: "s6-datas", type: "text", label: "Qual?", when: eq("prazo_inegociavel", "sim") },

  { id: "criterios", screen: "s6-selecao", type: "multi", label: "Critérios de escolha (até 3)", max: 3, options: [o("criatividade", "Criatividade"), o("impacto", "Impacto"), o("aderencia", "Aderência ao briefing"), o("custo", "Custo-benefício"), o("viabilidade", "Viabilidade"), o("inovacao", "Inovação"), o("agilidade", "Agilidade"), o("experiencia", "Experiência da agência"), o("outro", "Outro")] },
  { id: "criterios_outro", screen: "s6-selecao", type: "text", label: "Qual outro critério?", when: has("criterios", "outro") },
  { id: "contratacao", screen: "s6-selecao", type: "single", label: "Formato de contratação", options: [o("direta", "Contratação direta"), o("concorrencia", "Concorrência"), o("aprovacao", "Depende de aprovação interna")] },
  { id: "aprovador_nome", screen: "s6-selecao", type: "text", label: "Aprovador final — nome", unknown: true },
  { id: "aprovador_area", screen: "s6-selecao", type: "text", label: "Aprovador final — área", unknown: true },

  { id: "pacto_criativo", screen: "s6-final", type: "single", label: "Pacto criativo (opcional)", help: "Nenhuma opção é melhor que a outra — serve para calibrar a proposta.", options: [o("ousado", "Ousado", Flame), o("equilibrado", "Equilibrado", Compass), o("seguro", "Seguro", BadgeCheck), o("agencia_recomenda", "A agência recomenda", Wand2)] },
  { id: "experiencia_ruim", screen: "s6-final", type: "textarea", label: "Alguma experiência ruim anterior que devemos evitar?" },
  { id: "algo_mais", screen: "s6-final", type: "textarea", label: "Algo mais que devemos saber?" },
];

export interface Money { mode?: "valor" | "nao_definido" | "conversar" | undefined; value?: string | undefined }

export function matrixRows(a: Answers): Option[] {
  const q = QUESTIONS.find((x) => x.id === "escopo")!;
  const sel = Array.isArray(a["escopo"]) ? (a["escopo"] as string[]) : [];
  return (q.options ?? []).filter((op) => sel.includes(op.value) && op.value !== "agencia_recomenda" && (!op.when || op.when(a)));
}

export const MATRIX_VALUES = [
  { value: "agencia", label: "Agência" },
  { value: "marca", label: "Marca" },
  { value: "terceiro", label: "Terceiro" },
  { value: "definir", label: "A definir" },
];

export const UNK_HINT = UNK_MSG;
// 2.3: pesos físicos também para feira e evento presencial/híbrido (não online);
// cor da marca opcional. Rascunhos 2.2 continuam válidos (mesma chave de storage).
export const SCHEMA_VERSION = "2.3";
