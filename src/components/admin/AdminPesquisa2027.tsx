import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Pergunta, Respostas, SECOES, normalizarNome } from "@/data/pesquisa2027";

interface Resposta {
  id: string;
  created_at: string;
  nome: string;
  clube: string | null;
  adm_destaque: string | null;
  respostas: Respostas;
}

const TODAS = SECOES.flatMap((s) => s.perguntas);

/** Agrupa textos livres por nome normalizado, para contar votos em pessoas. */
function contarNomes(valores: (string | null | undefined)[]) {
  const mapa = new Map<string, { nome: string; votos: number }>();
  for (const v of valores) {
    if (!v?.trim()) continue;
    const k = normalizarNome(v);
    const atual = mapa.get(k);
    if (atual) atual.votos++;
    else mapa.set(k, { nome: v.trim(), votos: 1 });
  }
  return [...mapa.values()].sort((a, b) => b.votos - a.votos);
}

function Barras({ itens, total }: { itens: { nome: string; votos: number }[]; total: number }) {
  if (!itens.length) return <p className="text-sm text-muted-foreground">Sem respostas.</p>;
  return (
    <ul className="space-y-1.5">
      {itens.map((i) => (
        <li key={i.nome} className="text-sm">
          <div className="flex justify-between">
            <span>{i.nome}</span>
            <span className="text-muted-foreground">
              {i.votos} ({Math.round((i.votos / total) * 100)}%)
            </span>
          </div>
          <div className="h-1.5 rounded bg-secondary">
            <div className="h-1.5 rounded bg-primary" style={{ width: `${(i.votos / total) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const VOTACOES_DE_NOME = ["melhor_membro", "capitao_2027", "melhor_torcedor"];

function ResumoPergunta({ p, dados }: { p: Pergunta; dados: Resposta[] }) {
  const valores = dados.map((d) => d.respostas?.[p.id]).filter((v) => v !== undefined && v !== "");
  const total = valores.length;

  let corpo: React.ReactNode;
  if (p.tipo === "nota") {
    const nums = valores as number[];
    const media = total ? nums.reduce((a, b) => a + b, 0) / total : 0;
    corpo = (
      <p className="text-2xl font-bold text-primary">
        {total ? media.toFixed(1) : "—"}
        <span className="ml-2 text-sm font-normal text-muted-foreground">média de {total} notas</span>
      </p>
    );
  } else if (p.tipo === "escolha" || p.tipo === "multipla") {
    const lista = valores.flatMap((v) => (Array.isArray(v) ? v : [v as string]));
    const itens = p.opcoes
      .map((op) => ({ nome: op, votos: lista.filter((x) => x === op).length }))
      .filter((i) => i.votos > 0)
      .sort((a, b) => b.votos - a.votos);
    corpo = <Barras itens={itens} total={total || 1} />;
  } else if (VOTACOES_DE_NOME.includes(p.id)) {
    corpo = <Barras itens={contarNomes(valores as string[])} total={total || 1} />;
  } else {
    const comNome = dados.filter((d) => typeof d.respostas?.[p.id] === "string" && (d.respostas[p.id] as string).trim());
    corpo = comNome.length ? (
      <ul className="max-h-72 space-y-2 overflow-y-auto pr-2">
        {comNome.map((d) => (
          <li key={d.id} className="rounded-md bg-secondary/50 p-2 text-sm">
            <p className="whitespace-pre-wrap">{d.respostas[p.id] as string}</p>
            <p className="mt-1 text-xs text-muted-foreground">— {d.nome}</p>
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-sm text-muted-foreground">Sem respostas.</p>
    );
  }

  return (
    <div className="space-y-2">
      <h4 className="text-sm font-semibold text-foreground">{p.titulo}</h4>
      {corpo}
    </div>
  );
}

function baixarCsv(dados: Resposta[]) {
  const cab = ["data", "nome", "clube", "adm_destaque", ...TODAS.map((p) => p.id)];
  const esc = (v: unknown) => {
    const s = Array.isArray(v) ? v.join("; ") : v == null ? "" : String(v);
    return `"${s.replace(/"/g, '""')}"`;
  };
  const linhas = dados.map((d) =>
    [d.created_at, d.nome, d.clube, d.adm_destaque, ...TODAS.map((p) => d.respostas?.[p.id])].map(esc).join(","),
  );
  const blob = new Blob(["﻿" + [cab.join(","), ...linhas].join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "pesquisa-2027.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminPesquisa2027() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ["pesquisa_2027_respostas"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pesquisa_2027_respostas")
        .select("*")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as unknown as Resposta[];
    },
  });

  const duplicados = useMemo(() => {
    const cont = new Map<string, number>();
    data.forEach((d) => cont.set(normalizarNome(d.nome), (cont.get(normalizarNome(d.nome)) ?? 0) + 1));
    return new Set([...cont].filter(([, n]) => n > 1).map(([k]) => k));
  }, [data]);

  const apagar = async (r: Resposta) => {
    if (!confirm(`Apagar a resposta de ${r.nome}? Não dá para desfazer.`)) return;
    const { error } = await supabase.from("pesquisa_2027_respostas").delete().eq("id", r.id);
    if (error) toast({ title: "Erro ao apagar", description: error.message, variant: "destructive" });
    else qc.invalidateQueries({ queryKey: ["pesquisa_2027_respostas"] });
  };

  if (isLoading) return <Loader2 className="h-6 w-6 animate-spin text-primary" />;

  const adms = contarNomes(data.map((d) => d.adm_destaque));
  const totalAdm = data.filter((d) => d.adm_destaque?.trim()).length || 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <span className="text-2xl font-bold text-foreground">{data.length}</span> respostas
          {duplicados.size > 0 && (
            <span className="ml-3 text-amber-400">{duplicados.size} nome(s) repetido(s) — veja a lista abaixo</span>
          )}
        </p>
        <Button variant="outline" size="sm" onClick={() => baixarCsv(data)} disabled={!data.length}>
          <Download className="h-4 w-4 mr-2" /> Baixar CSV
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">🏅 Melhor da gerência (ADM destaque)</CardTitle>
        </CardHeader>
        <CardContent>
          <Barras itens={adms} total={totalAdm} />
        </CardContent>
      </Card>

      {SECOES.map((s) => (
        <Card key={s.id}>
          <CardHeader>
            <CardTitle className="text-base">
              {s.emoji} {s.titulo}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {s.perguntas.map((p) => (
              <ResumoPergunta key={p.id} p={p} dados={data} />
            ))}
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Quem respondeu</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border text-sm">
            {data.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2">
                <span>
                  <span className={duplicados.has(normalizarNome(r.nome)) ? "text-amber-400 font-semibold" : ""}>
                    {r.nome}
                  </span>
                  {r.clube && <span className="text-muted-foreground"> · {r.clube}</span>}
                  <span className="ml-2 text-xs text-muted-foreground">
                    {new Date(r.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                  </span>
                </span>
                <Button variant="ghost" size="icon" onClick={() => apagar(r)} aria-label={`Apagar resposta de ${r.nome}`}>
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </Button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
