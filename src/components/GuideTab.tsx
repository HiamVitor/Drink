import { useState } from 'react';
import { GlassStyle } from '../types';

interface GlassGuideItem {
  style: GlassStyle;
  name: string;
  capacity: string;
  idealFor: string;
  substitute: string;
}

const GLASS_GUIDE: GlassGuideItem[] = [
  {
    style: 'rocks',
    name: 'Copo baixo (Rocks / Old Fashioned)',
    capacity: '240–300 ml',
    idealFor: 'Caipirinha, Negroni, Old Fashioned, sour no gelo e whisky.',
    substitute: 'Copo americano cheio ou copo baixo de água.',
  },
  {
    style: 'highball',
    name: 'Copo alto (Highball / Long drink)',
    capacity: '320–400 ml',
    idealFor: 'Mojito, soda italiana, limonadas, chá gelado, Cuba Libre e highballs.',
    substitute: 'Qualquer copo alto reto de suco ou refrigerante.',
  },
  {
    style: 'wine',
    name: 'Taça balão ou de vinho',
    capacity: '400–550 ml',
    idealFor: 'Gin tônica, Aperol Spritz, spritz zero e drinks bem aromáticos.',
    substitute: 'Taça de vinho tinto grande ou copo alto largo com bastante gelo.',
  },
  {
    style: 'coupe',
    name: 'Taça Coupe ou Martini',
    capacity: '150–200 ml',
    idealFor: 'Espresso Martini, Cosmopolitan, Daiquiri e drinks servidos sem gelo.',
    substitute: 'Taça de espumante curta ou copo baixo pequeno previamente gelado.',
  },
  {
    style: 'copper',
    name: 'Caneca de cobre (Mule)',
    capacity: '350–450 ml',
    idealFor: 'Moscow Mule, London Mule e drinks com gengibre bem gelados.',
    substitute: 'Copo baixo largo ou caneca de cerâmica colocada no freezer antes.',
  },
  {
    style: 'margarita',
    name: 'Taça Margarita',
    capacity: '250–320 ml',
    idealFor: 'Margaritas clássicas e frutadas com borda de sal ou açúcar.',
    substitute: 'Taça coupe ou copo baixo com meia borda de sal.',
  },
  {
    style: 'hurricane',
    name: 'Taça Hurricane / Tropical',
    capacity: '400–500 ml',
    idealFor: 'Piña Colada, frozen, smoothies e drinks cremosos ou tropicais.',
    substitute: 'Copo alto grande ou taça de milkshake.',
  },
];

const MEASURE_PRESETS = [15, 25, 30, 50, 60, 100, 150, 200];

const MEASURE_TABLE = [
  { item: 'Colher de café', ml: '2,5 ml', use: 'Gotas de bitter, essência ou sal' },
  { item: 'Colher de chá', ml: '5 ml', use: 'Xaropes fortes, sucos concentrados e especiarias' },
  { item: 'Colher de sopa', ml: '15 ml', use: 'Xarope de açúcar, limão espremido, licores' },
  { item: 'Xícara de café (cafezinho)', ml: '50 ml', use: 'Dose padrão de destilado (1 shot)' },
  { item: 'Taça de vinho (meia)', ml: '150 ml', use: 'Espumante no spritz ou suco base' },
  { item: 'Copo americano cheio', ml: '190 ml', use: 'Mixers, água com gás, tônica ou sucos' },
  { item: 'Lata padrão', ml: '350 ml', use: 'Referência rápida para lotes de festa' },
];

const ICE_GUIDE = [
  {
    title: 'Cubo grande cristalino',
    temp: 'Derrete devagar',
    when: 'Negroni, Old Fashioned e drinks mexidos de teor médio ou alto.',
    tip: 'Mantém a bebida gelada sem diluir rápido. Encha formas grandes com água filtrada.',
  },
  {
    title: 'Cubos comuns firmes',
    temp: 'Equilíbrio diário',
    when: 'Gin tônica, spritz, caipiroska, limonadas, sodas e highballs.',
    tip: 'Regra de ouro: copo cheio de gelo dilui menos do que copo com só 2 ou 3 pedras.',
  },
  {
    title: 'Gelo britado ou moído',
    temp: 'Resfriamento imediato',
    when: 'Mojito, Mule, drinks tropicais, tiki e bebidas muito refrescantes.',
    tip: 'Enrole cubos em um pano de prato limpo e bata levemente com um rolo de massa ou soquete.',
  },
  {
    title: 'Sem gelo (taça pré-gelada)',
    temp: 'Textura sedosa',
    when: 'Espresso Martini, Cosmopolitan, Daiquiri e sours sem gelo.',
    tip: 'Deixe a taça 10 minutos no freezer ou encha com água e gelo enquanto prepara o drink.',
  },
];

const QUICK_TIPS = [
  {
    number: '01',
    title: 'Macere sem amargar o limão',
    body: 'Na caipirinha, aperte delicadamente a polpa com as costas da colher ou soquete — evite moer a casca branca, que solta óleo amargo.',
  },
  {
    number: '02',
    title: 'Fórmula 3-2-1 do spritz',
    body: '3 partes de espumante (ou água com gás), 2 partes de aperitivo (ou suco cítrico/hibisco) e 1 parte de gás leve por cima.',
  },
  {
    number: '03',
    title: 'Equilíbrio 2 : 1 : 1 nos sours',
    body: '2 partes de base (destilado ou chá forte), 1 parte de ácido (limão fresco) e 1 parte de doce (xarope de açúcar). Ajuste a gosto.',
  },
  {
    number: '04',
    title: 'Borda de sal só pela metade',
    body: 'Passe limão e sal em apenas metade da borda da taça. Assim cada pessoa escolhe quando quer o toque salgado a cada gole.',
  },
  {
    number: '05',
    title: 'Coagem dupla sem pedaços de gelo',
    body: 'Para drinks batidos com fruta ou hortelã, passe o líquido pelo coador da coqueteleira e por uma peneira fina direto na taça.',
  },
  {
    number: '06',
    title: 'Mais gelo = bebida menos aguada',
    body: 'Parece estranho, mas um copo cheio conserva o frio por muito mais tempo e derrete menos rápido do que poucos cubos soltos.',
  },
];

function formatEquivalents(ml: number): { label: string; detail: string } {
  const tbsp = ml / 15;
  const shot = ml / 50;
  const americano = ml / 190;

  if (ml <= 45) {
    const rounded = Math.round(tbsp * 2) / 2;
    return {
      label: `${rounded.toString().replace('.', ',')} ${rounded === 1 ? 'colher de sopa' : 'colheres de sopa'}`,
      detail: `${Math.round(ml / 5)} colheres de chá`,
    };
  }
  if (ml <= 120) {
    const shotStr = (Math.round(shot * 10) / 10).toString().replace('.', ',');
    return {
      label: `${shotStr} ${shot === 1 ? 'dose padrão' : 'doses padrão'}`,
      detail: `ou ${(Math.round(tbsp * 10) / 10).toString().replace('.', ',')} colheres de sopa`,
    };
  }
  const cupStr = (Math.round(americano * 10) / 10).toString().replace('.', ',');
  return {
    label: `${cupStr} copo americano`,
    detail: `ou ${(Math.round(shot * 10) / 10).toString().replace('.', ',')} doses de 50 ml`,
  };
}

function GlassSilhouette({ style }: { style: GlassStyle }) {
  const common = 'w-11 h-11 shrink-0 text-[#9B111E] dark:text-[#F2C138]';
  switch (style) {
    case 'rocks':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.8" className={common} aria-hidden="true">
          <path d="M12 14h24l-2 26H14l-2-26z" strokeLinejoin="round" />
          <path d="M14 25h20" opacity="0.45" />
          <rect x="17" y="27" width="8" height="8" rx="1.5" opacity="0.55" />
        </svg>
      );
    case 'highball':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.8" className={common} aria-hidden="true">
          <path d="M16 6h16l-1.5 36h-13L16 6z" strokeLinejoin="round" />
          <path d="M17 18h14" opacity="0.45" />
          <path d="M27 4l-3 22" opacity="0.55" />
        </svg>
      );
    case 'wine':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.8" className={common} aria-hidden="true">
          <path d="M14 10c0 10 3 17 10 17s10-7 10-17H14z" strokeLinejoin="round" />
          <path d="M24 27v14" />
          <path d="M17 41h14" strokeLinecap="round" />
          <path d="M15 17h18" opacity="0.45" />
        </svg>
      );
    case 'coupe':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.8" className={common} aria-hidden="true">
          <path d="M10 15c0 7 6 11 14 11s14-4 14-11H10z" strokeLinejoin="round" />
          <path d="M24 26v15" />
          <path d="M16 41h16" strokeLinecap="round" />
        </svg>
      );
    case 'copper':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.8" className={common} aria-hidden="true">
          <path d="M11 14h20v24a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V14z" strokeLinejoin="round" />
          <path d="M31 18h4a4 4 0 0 1 0 16h-4" />
          <path d="M13 21h16" opacity="0.45" />
        </svg>
      );
    case 'margarita':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.8" className={common} aria-hidden="true">
          <path d="M8 12h32c-2 6-8 7-10 9-1 4-3 6-6 6s-5-2-6-6c-2-2-8-3-10-9z" strokeLinejoin="round" />
          <path d="M24 27v14" />
          <path d="M16 41h16" strokeLinecap="round" />
        </svg>
      );
    case 'hurricane':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.8" className={common} aria-hidden="true">
          <path d="M17 7h14c-1 6 2 10 2 15s-3 10-9 10-9-5-9-10 3-9 2-15z" strokeLinejoin="round" />
          <path d="M24 32v9" />
          <path d="M17 41h14" strokeLinecap="round" />
        </svg>
      );
  }
}

export function GuideTab() {
  const [selectedMl, setSelectedMl] = useState(50);
  const converted = formatEquivalents(selectedMl);

  return (
    <div className="space-y-12">
      {/* Intro */}
      <section className="max-w-2xl space-y-3 pt-2">
        <p className="text-xs font-medium tracking-wide text-[#625E57] dark:text-[#A5A198]">
          Referência rápida de bar em casa
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#161513] dark:text-[#F4F1EA]">
          Guia de copos, dosadores e gelo
        </h1>
        <p className="text-base leading-relaxed text-[#524F49] dark:text-[#B5B1A8]">
          Tudo para preparar drinks equilibrados sem precisar de equipamento profissional: equivalências de medidas em casa, escolha do copo certo e uso do gelo.
        </p>
      </section>

      {/* Interactive Converter */}
      <section className="p-6 sm:p-8 rounded-xl bg-white dark:bg-[#141419] border border-[#E5E3DC] dark:border-[#25252F] space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold text-[#161513] dark:text-[#F4F1EA]">
              Conversor sem dosador
            </h2>
            <p className="text-sm text-[#5C5952] dark:text-[#A8A49B]">
              Escolha o volume da receita em ml para ver o equivalente com utensílios comuns.
            </p>
          </div>
          <div className="text-left md:text-right">
            <p className="font-mono text-3xl font-semibold tabular-nums text-[#9B111E] dark:text-[#F2C138]">
              {selectedMl} ml
            </p>
            <p className="text-sm font-medium text-[#161513] dark:text-[#F4F1EA]">
              ≈ {converted.label}
            </p>
            <p className="text-xs text-[#6E6A62] dark:text-[#96928A]">{converted.detail}</p>
          </div>
        </div>

        <div className="space-y-4">
          <input
            type="range"
            min={5}
            max={250}
            step={5}
            value={selectedMl}
            onChange={(e) => setSelectedMl(Number(e.target.value))}
            aria-label="Volume em mililitros"
            className="w-full accent-[#9B111E] dark:accent-[#F2C138] cursor-pointer"
          />
          <div className="flex flex-wrap gap-2">
            {MEASURE_PRESETS.map((ml) => {
              const active = selectedMl === ml;
              return (
                <button
                  key={ml}
                  type="button"
                  onClick={() => setSelectedMl(ml)}
                  className={`px-3 py-1.5 text-xs font-mono tabular-nums rounded-md border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#161513] dark:bg-[#F2C138] border-[#161513] dark:border-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E]'
                      : 'bg-[#FAF9F6] dark:bg-[#0F0F14] border-[#DCD9D1] dark:border-[#2B2B35] text-[#4B4842] dark:text-[#C5C1B8] hover:border-[#9E9A92]'
                  }`}
                >
                  {ml} ml
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-[#ECEAE3] dark:border-[#24242E] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E5E3DC] dark:border-[#262630] text-xs font-medium text-[#625E57] dark:text-[#9E9A92]">
                <th className="py-2.5 pr-4">Medida caseira</th>
                <th className="py-2.5 pr-4">Volume</th>
                <th className="py-2.5">Melhor uso</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6] dark:divide-[#22222B]">
              {MEASURE_TABLE.map((row) => (
                <tr key={row.item}>
                  <td className="py-2.5 pr-4 font-medium text-[#161513] dark:text-[#F4F1EA]">
                    {row.item}
                  </td>
                  <td className="py-2.5 pr-4 font-mono tabular-nums text-[#9B111E] dark:text-[#F2C138] whitespace-nowrap">
                    {row.ml}
                  </td>
                  <td className="py-2.5 text-[#5C5952] dark:text-[#A8A49B]">{row.use}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Glassware Guide */}
      <section className="space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-[#161513] dark:text-[#F4F1EA]">
            Copos e taças essenciais
          </h2>
          <p className="text-sm text-[#5C5952] dark:text-[#A8A49B]">
            Não tem o copo clássico? Cada opção traz o substituto mais fácil de achar em casa.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {GLASS_GUIDE.map((glass) => (
            <article
              key={glass.style}
              className="p-5 rounded-xl bg-white dark:bg-[#141419] border border-[#E5E3DC] dark:border-[#25252F] flex items-start gap-4"
            >
              <GlassSilhouette style={glass.style} />
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-[#161513] dark:text-[#F4F1EA]">
                    {glass.name}
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-[#625E57] dark:text-[#9E9A92]">
                    {glass.capacity}
                  </span>
                </div>
                <p className="text-sm text-[#4B4842] dark:text-[#C2BEB5]">{glass.idealFor}</p>
                <p className="text-xs text-[#6E6A62] dark:text-[#96928A]">
                  <span className="font-medium text-[#161513] dark:text-[#F4F1EA]">
                    Substituto em casa:
                  </span>{' '}
                  {glass.substitute}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Ice Guide */}
      <section className="space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-[#161513] dark:text-[#F4F1EA]">
            Tipos de gelo e diluição
          </h2>
          <p className="text-sm text-[#5C5952] dark:text-[#A8A49B]">
            O gelo define a temperatura e a leveza final do drink tanto quanto o destilado ou o suco.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ICE_GUIDE.map((ice) => (
            <article
              key={ice.title}
              className="p-5 rounded-xl bg-white dark:bg-[#141419] border border-[#E5E3DC] dark:border-[#25252F] flex flex-col gap-2.5"
            >
              <p className="text-xs font-medium text-[#9B111E] dark:text-[#F2C138]">{ice.temp}</p>
              <h3 className="font-display text-lg font-semibold text-[#161513] dark:text-[#F4F1EA]">
                {ice.title}
              </h3>
              <p className="text-sm text-[#4B4842] dark:text-[#C2BEB5]">{ice.when}</p>
              <p className="mt-auto pt-3 border-t border-[#EEECE6] dark:border-[#24242E] text-xs leading-relaxed text-[#6E6A62] dark:text-[#96928A]">
                {ice.tip}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Practical Tips */}
      <section className="space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-[#161513] dark:text-[#F4F1EA]">
            Dicas rápidas de preparo
          </h2>
          <p className="text-sm text-[#5C5952] dark:text-[#A8A49B]">
            Seis truques práticos que fazem diferença imediata no sabor e na apresentação.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6 pt-2 border-t border-[#E3E1DA] dark:border-[#24242E]">
          {QUICK_TIPS.map((tip) => (
            <div key={tip.number} className="space-y-1.5 pt-2">
              <p className="font-mono text-xs tabular-nums text-[#9B111E] dark:text-[#F2C138]">
                {tip.number}
              </p>
              <h3 className="font-display text-lg font-semibold text-[#161513] dark:text-[#F4F1EA]">
                {tip.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#5C5952] dark:text-[#A8A49B]">{tip.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
