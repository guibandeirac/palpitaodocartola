/**
 * Configuração da Pesquisa Palpitão 2027.
 * Para mudar perguntas, ADMs ou prazo, edite só este arquivo.
 */

/** ADMs que concorrem ao "ADM destaque" (exibidos em ordem alfabética). Vazio = campo de texto livre. */
export const ADMS: string[] = [
  "Felipe Silva",
  "Pedro Henrik",
  "Samuel Dias",
  "Caua MB",
  "Felipe Gonçalves",
  "João Vitor",
  "Marcelo Morais",
  "Vitor Salzman",
  "Gui Bandeira",
].sort((a, b) => a.localeCompare(b, "pt-BR"));

/** Data/hora de fechamento (horário de Brasília). null = aberta sem prazo. */
export const PESQUISA_FECHA_EM: string | null = "2026-12-17T00:00:00-03:00"; // encerrada

export function pesquisaAberta(agora = new Date()) {
  return !PESQUISA_FECHA_EM || agora < new Date(PESQUISA_FECHA_EM);
}

export type Pergunta =
  | { id: string; tipo: "nota"; titulo: string; descricao?: string; obrigatoria?: boolean }
  | { id: string; tipo: "texto"; titulo: string; descricao?: string; placeholder?: string; obrigatoria?: boolean }
  | { id: string; tipo: "escolha"; titulo: string; descricao?: string; opcoes: string[]; obrigatoria?: boolean }
  | { id: string; tipo: "multipla"; titulo: string; descricao?: string; opcoes: string[] };

export interface Secao {
  id: string;
  titulo: string;
  emoji: string;
  perguntas: Pergunta[];
}

export const COMPETICOES_2026 = [
  "Champions Série A",
  "Champions Série B",
  "Copa Palpitão",
  "Liga Clássica",
  "Palpite",
  "Super Copa",
  "Liga de Pontos Corridos",
];

export const SECOES: Secao[] = [
  {
    id: "experiencia",
    titulo: "Sua experiência no grupo",
    emoji: "💬",
    perguntas: [
      { id: "nota_grupo", tipo: "nota", titulo: "De 0 a 10, qual nota você dá para o grupo em 2026?", obrigatoria: true },
      {
        id: "competicao_favorita",
        tipo: "escolha",
        titulo: "Qual foi sua competição favorita em 2026?",
        opcoes: COMPETICOES_2026,
      },
      { id: "nota_organizacao", tipo: "nota", titulo: "Nota para a organização (regras, prazos, comunicação)" },
      { id: "curtiu", tipo: "texto", titulo: "O que você mais curtiu em 2026?" },
    ],
  },
  {
    id: "mudancas",
    titulo: "Mudanças para 2027",
    emoji: "🔧",
    perguntas: [
      { id: "mudanca_champions", tipo: "texto", titulo: "Qual mudança você sugere para a Champions 2027?", obrigatoria: true },
      { id: "mudanca_copa", tipo: "texto", titulo: "Qual mudança você sugere para a Copa Palpitão 2027?", obrigatoria: true },
      { id: "mudanca_liga", tipo: "texto", titulo: "Qual mudança você sugere para a Liga Palpitão 2027?", obrigatoria: true },
      { id: "mudanca_palpites", tipo: "texto", titulo: "Qual mudança você sugere para os palpites?", obrigatoria: true },
      { id: "mudanca_grupo", tipo: "texto", titulo: "Qual mudança você sugere para o Grupo Palpitão 2027?", obrigatoria: true },
      {
        id: "captacao",
        tipo: "texto",
        titulo: "O que você sugere para a captação de novos membros em 2027?",
        obrigatoria: true,
      },
    ],
  },
  {
    id: "coringa",
    titulo: "Coringa de luxo",
    emoji: "🃏",
    perguntas: [
      { id: "nota_coringa_luxo", tipo: "nota", titulo: "O que achou do coringa de luxo? (0 a 10)" },
      {
        id: "coringa_luxo_2027",
        tipo: "escolha",
        titulo: "O coringa de luxo deve continuar em 2027?",
        opcoes: ["Sim, do jeito que está", "Sim, mas com ajustes", "Não"],
      },
      { id: "coringa_luxo_comentario", tipo: "texto", titulo: "Comentários ou ajustes sobre o coringa de luxo" },
    ],
  },
  {
    id: "adm",
    titulo: "Votações",
    emoji: "🏅",
    perguntas: [
      { id: "adm_motivo", tipo: "texto", titulo: "Por que esse ADM? (opcional)" },
      { id: "melhor_membro", tipo: "texto", titulo: "Quem foi o melhor membro de 2026?", obrigatoria: true },
      { id: "capitao_2027", tipo: "texto", titulo: "Quem você indica para capitão na temporada 2027?", obrigatoria: true },
    ],
  },
  {
    id: "competicoes",
    titulo: "Competições 2027",
    emoji: "🏆",
    perguntas: [
      {
        id: "manter",
        tipo: "multipla",
        titulo: "Quais competições devem continuar em 2027?",
        opcoes: COMPETICOES_2026,
      },
      {
        id: "nova_competicao",
        tipo: "texto",
        titulo: "Sugestão de competição nova para 2027",
        placeholder: "Ex.: mata-mata de duplas, liga de turno e returno…",
      },
    ],
  },
  {
    id: "site",
    titulo: "Site do Palpitão",
    emoji: "🖥️",
    perguntas: [
      { id: "nota_site", tipo: "nota", titulo: "De 0 a 10, qual nota você dá para o site?" },
      {
        id: "site_mais_usa",
        tipo: "multipla",
        titulo: "O que você mais usa no site?",
        opcoes: ["Parciais ao vivo", "Classificação", "Confrontos", "Artilheiros", "Galeria de títulos", "Quase não uso"],
      },
      { id: "site_melhorias", tipo: "texto", titulo: "O que falta ou poderia melhorar no site?" },
      { id: "site_bugs", tipo: "texto", titulo: "Encontrou algum problema/bug? Conta aqui" },
    ],
  },
  {
    id: "opcionais",
    titulo: "Perguntas opcionais",
    emoji: "⚽",
    perguntas: [
      { id: "gol_mais_bonito", tipo: "texto", titulo: "Qual foi o gol mais bonito de 2026?" },
      { id: "melhor_torcedor", tipo: "texto", titulo: "Quem foi o melhor torcedor do grupo em 2026?" },
    ],
  },
  {
    id: "final",
    titulo: "Espaço livre",
    emoji: "📝",
    perguntas: [{ id: "livre", tipo: "texto", titulo: "Algo mais que queira dizer para o grupo ou para os ADMs?" }],
  },
];

export type Respostas = Record<string, string | number | string[]>;

export function normalizarNome(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}
