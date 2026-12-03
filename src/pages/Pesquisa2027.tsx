import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ClipboardList, Loader2, Lock } from "lucide-react";
import { Footer } from "@/components/Footer";
import { LOGO_GRUPO } from "@/components/CompeticaoIcone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useEquipes } from "@/hooks/useEquipes";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { ADMS, PESQUISA_FECHA_EM, Pergunta, Respostas, SECOES, pesquisaAberta } from "@/data/pesquisa2027";

const CHAVE_ENVIADA = "pesquisa2027_enviada";
const SEM_CLUBE = "__sem_clube__";

function Chips({
  opcoes,
  selecionadas,
  multipla,
  onChange,
}: {
  opcoes: string[];
  selecionadas: string[];
  multipla?: boolean;
  onChange: (v: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {opcoes.map((op) => {
        const ativa = selecionadas.includes(op);
        return (
          <button
            key={op}
            type="button"
            aria-pressed={ativa}
            onClick={() => {
              if (multipla) onChange(ativa ? selecionadas.filter((s) => s !== op) : [...selecionadas, op]);
              else onChange(ativa ? [] : [op]);
            }}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm transition-colors",
              ativa
                ? "border-primary bg-primary/15 text-primary"
                : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground",
            )}
          >
            {op}
          </button>
        );
      })}
    </div>
  );
}

function Nota({ valor, onChange }: { valor?: number; onChange: (v: number | undefined) => void }) {
  return (
    <div className="grid grid-cols-11 gap-1 max-w-md">
      {Array.from({ length: 11 }, (_, n) => (
        <button
          key={n}
          type="button"
          aria-pressed={valor === n}
          onClick={() => onChange(valor === n ? undefined : n)}
          className={cn(
            "h-9 rounded-md border text-sm font-semibold transition-colors",
            valor === n
              ? n <= 4
                ? "border-red-500 bg-red-500/20 text-red-400"
                : n <= 7
                  ? "border-amber-500 bg-amber-500/20 text-amber-400"
                  : "border-green-500 bg-green-500/20 text-green-400"
              : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground",
          )}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

function CampoPergunta({
  p,
  valor,
  onChange,
}: {
  p: Pergunta;
  valor: Respostas[string] | undefined;
  onChange: (v: Respostas[string] | undefined) => void;
}) {
  const obrigatoria = "obrigatoria" in p && p.obrigatoria;
  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium text-foreground">
        {p.titulo}
        {obrigatoria && <span className="text-red-400"> *</span>}
      </Label>
      {p.descricao && <p className="text-xs text-muted-foreground">{p.descricao}</p>}
      {p.tipo === "nota" && <Nota valor={valor as number | undefined} onChange={onChange} />}
      {p.tipo === "texto" && (
        <Textarea
          value={(valor as string) ?? ""}
          onChange={(e) => onChange(e.target.value || undefined)}
          placeholder={p.placeholder}
          maxLength={1500}
          rows={3}
        />
      )}
      {(p.tipo === "escolha" || p.tipo === "multipla") && (
        <Chips
          opcoes={p.opcoes}
          multipla={p.tipo === "multipla"}
          selecionadas={
            p.tipo === "multipla" ? ((valor as string[]) ?? []) : valor ? [valor as string] : []
          }
          onChange={(v) =>
            p.tipo === "multipla" ? onChange(v.length ? v : undefined) : onChange(v[0])
          }
        />
      )}
    </div>
  );
}

const Pesquisa2027 = () => {
  const { toast } = useToast();
  const { data: equipes = [] } = useEquipes();
  const [nome, setNome] = useState("");
  const [clube, setClube] = useState<string>("");
  const [adm, setAdm] = useState("");
  const [respostas, setRespostas] = useState<Respostas>({});
  const [enviando, setEnviando] = useState(false);
  const [enviada, setEnviada] = useState(() => localStorage.getItem(CHAVE_ENVIADA) === "1");

  const aberta = pesquisaAberta();

  const setResposta = (id: string, v: Respostas[string] | undefined) =>
    setRespostas((r) => {
      const novo = { ...r };
      if (v === undefined || v === "") delete novo[id];
      else novo[id] = v;
      return novo;
    });

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nome.trim().length < 2) {
      toast({ title: "Informe seu nome", variant: "destructive" });
      return;
    }
    const faltando = SECOES.flatMap((s) => s.perguntas).find(
      (p) =>
        "obrigatoria" in p &&
        p.obrigatoria &&
        (respostas[p.id] === undefined || (typeof respostas[p.id] === "string" && !(respostas[p.id] as string).trim())),
    );
    if (faltando) {
      toast({ title: "Falta responder", description: faltando.titulo, variant: "destructive" });
      return;
    }
    if (!adm.trim()) {
      toast({ title: "Falta responder", description: "Quem foi o melhor da gerência em 2026?", variant: "destructive" });
      return;
    }

    setEnviando(true);
    const textos = Object.fromEntries(
      Object.entries(respostas).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v]),
    );
    const { error } = await supabase.from("pesquisa_2027_respostas").insert({
      nome: nome.trim(),
      clube: clube && clube !== SEM_CLUBE ? clube : null,
      adm_destaque: adm.trim() || null,
      respostas: textos,
    });
    setEnviando(false);

    if (error) {
      console.error("[Pesquisa2027] erro ao enviar:", error);
      toast({ title: "Não foi possível enviar", description: "Tente de novo em instantes.", variant: "destructive" });
      return;
    }
    localStorage.setItem(CHAVE_ENVIADA, "1");
    setEnviada(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <main className="container mx-auto max-w-2xl px-4 py-8 flex-1">
        <div className="flex items-center gap-4 mb-8">
          <img src={LOGO_GRUPO} alt="" className="h-14 w-14 rounded-full object-cover" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Pesquisa Palpitão 2027</h1>
            <p className="text-sm text-muted-foreground">
              Sua opinião sobre 2026 e ideias para a próxima temporada. Leva uns 3 minutos.
            </p>
          </div>
        </div>

        {enviada ? (
          <div className="rounded-xl border border-green-500/40 bg-green-500/10 p-8 text-center space-y-3">
            <CheckCircle2 className="mx-auto h-12 w-12 text-green-400" />
            <h2 className="text-xl font-bold text-foreground">Resposta enviada. Valeu!</h2>
            <p className="text-sm text-muted-foreground">
              Os ADMs vão usar as respostas para montar a temporada 2027.
            </p>
            <Link to="/">
              <Button variant="outline" className="mt-2">Voltar ao início</Button>
            </Link>
          </div>
        ) : !aberta ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center space-y-3">
            <Lock className="mx-auto h-10 w-10 text-muted-foreground" />
            <h2 className="text-xl font-bold text-foreground">A pesquisa foi encerrada</h2>
            <p className="text-sm text-muted-foreground">Obrigado a todos que participaram!</p>
          </div>
        ) : (
          <form onSubmit={enviar} className="space-y-6">
            <section className="rounded-xl border border-border bg-card p-5 space-y-4">
              <h2 className="flex items-center gap-2 font-bold text-foreground">
                <ClipboardList className="h-5 w-5 text-primary" /> Quem é você
              </h2>
              <div className="space-y-2">
                <Label htmlFor="nome">
                  Seu nome (como aparece no grupo)<span className="text-red-400"> *</span>
                </Label>
                <Input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} autoComplete="name" />
              </div>
              <div className="space-y-2">
                <Label>Seu clube</Label>
                <Select value={clube} onValueChange={setClube}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {equipes.map((e) => (
                      <SelectItem key={e.id} value={e.nome}>
                        {e.nome}
                      </SelectItem>
                    ))}
                    <SelectItem value={SEM_CLUBE}>Não estou em um clube</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-muted-foreground">
                O nome serve só para evitar respostas repetidas. Só os ADMs veem as respostas.
              </p>
            </section>

            {SECOES.map((s) => (
              <section key={s.id} className="rounded-xl border border-border bg-card p-5 space-y-5">
                <h2 className="font-bold text-foreground">
                  <span className="mr-2">{s.emoji}</span>
                  {s.titulo}
                </h2>
                {s.id === "adm" && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">
                      Quem foi o melhor da gerência (ADM destaque) em 2026?<span className="text-red-400"> *</span>
                    </Label>
                    {ADMS.length > 0 ? (
                      <Select value={adm} onValueChange={setAdm}>
                        <SelectTrigger aria-label="ADM destaque">
                          <SelectValue placeholder="Selecione o ADM" />
                        </SelectTrigger>
                        <SelectContent>
                          {ADMS.map((nomeAdm) => (
                            <SelectItem key={nomeAdm} value={nomeAdm}>
                              {nomeAdm}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input value={adm} onChange={(e) => setAdm(e.target.value)} maxLength={80} placeholder="Nome do ADM" />
                    )}
                  </div>
                )}
                {s.perguntas.map((p) => (
                  <CampoPergunta key={p.id} p={p} valor={respostas[p.id]} onChange={(v) => setResposta(p.id, v)} />
                ))}
              </section>
            ))}

            <Button type="submit" size="lg" className="w-full" disabled={enviando}>
              {enviando && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Enviar respostas
            </Button>
            {PESQUISA_FECHA_EM && (
              <p className="text-center text-xs text-muted-foreground">
                Aberta até {new Date(PESQUISA_FECHA_EM).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
              </p>
            )}
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Pesquisa2027;
