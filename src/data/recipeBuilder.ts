import {
  Difficulty,
  DrinkCategory,
  DrinkRecipe,
  GlassStyle,
  RecipeIngredient,
  RecipeStep,
} from '../types';
import { INGREDIENT_MAP } from './ingredients';
import { PHOTO_KEYS, PhotoKey } from './photos';

export type PrepMethod =
  | 'montado'
  | 'mexido'
  | 'batido'
  | 'macerado'
  | 'spritz'
  | 'liquidificador'
  | 'camadas'
  | 'quente';

export interface CompactDrinkSpec {
  id: string;
  name: string;
  subtitle: string;
  style: string;
  photo: PhotoKey;
  glass: string;
  glassStyle: GlassStyle;
  accentHex: string;
  abv: string;
  prepMinutes: number;
  difficulty: Difficulty;
  method: PrepMethod;
  ice: string;
  notes: [string, string, string];
  partyTip: string;
  ingredients: Array<[string, number, string, string?]>;
}

function buildSteps(spec: CompactDrinkSpec): RecipeStep[] {
  const ingNames = spec.ingredients
    .filter(([id]) => id !== 'gelo')
    .map(([id]) => INGREDIENT_MAP[id]?.name.toLowerCase() || id);
  const firstTwo = ingNames.slice(0, 2).join(' e ');
  const rest = ingNames.slice(2).join(', ');

  switch (spec.method) {
    case 'macerado':
      return [
        {
          title: 'Separe e higienize os ingredientes frescos',
          instruction: `Lave e corte os ingredientes frescos de ${spec.name} e separe o copo (${spec.glass.toLowerCase()}).`,
        },
        {
          title: 'Macere com suavidade',
          instruction: `Adicione ${firstTwo} no fundo do copo e pressione levemente com o socador para extrair aroma e suco sem amargar.`,
          timerSeconds: 15,
          tip: 'Macere com firmeza moderada — cascas cítricas amargam se trituradas demais.',
        },
        {
          title: 'Adicione gelo e complete',
          instruction: `Encha o copo com ${spec.ice.toLowerCase()}${rest ? ` e acrescente ${rest}` : ''}.`,
        },
        {
          title: 'Misture e sirva',
          instruction: 'Misture delicadamente de baixo para cima com colher bailarina e sirva bem gelado.',
          timerSeconds: 10,
        },
      ];
    case 'batido':
      return [
        {
          title: 'Resfrie o copo ou taça',
          instruction: `Gele o recipiente (${spec.glass.toLowerCase()}) com gelo ou no freezer por alguns minutos antes de servir.`,
        },
        {
          title: 'Monte na coqueteleira',
          instruction: `Adicione ${firstTwo}${rest ? `, ${rest}` : ''} na coqueteleira e complete com gelo firme.`,
        },
        {
          title: 'Bata vigorosamente',
          instruction: 'Feche bem a coqueteleira e agite com energia até ficar gelada por fora e aerar a mistura.',
          timerSeconds: 15,
          tip: 'Use cubos firmes para gelar rápido sem diluir em excesso.',
        },
        {
          title: 'Coe e finalize',
          instruction: 'Descarte o gelo da taça, faça coagem (dupla se houver pedaços de fruta ou ervas) e sirva imediatamente.',
        },
      ];
    case 'mexido':
      return [
        {
          title: 'Gele o copo de serviço',
          instruction: `Prepare o recipiente (${spec.glass.toLowerCase()}) com ${spec.ice.toLowerCase()} para manter a temperatura estável.`,
        },
        {
          title: 'Reúna os ingredientes no copo misturador',
          instruction: `Despeje ${firstTwo}${rest ? `, ${rest}` : ''} sobre gelo limpo.`,
        },
        {
          title: 'Mexa suavemente para diluir',
          instruction: 'Mexa em movimentos circulares silenciosos com colher longa para resfriar sem criar bolhas.',
          timerSeconds: 25,
          tip: 'Quando a lateral do vidro embaçar, a diluição está no ponto ideal.',
        },
        {
          title: 'Coe e aromatize',
          instruction: 'Transfira para o copo gelado com gelo fresco e finalize com a guarnição cítrica ou aromática.',
        },
      ];
    case 'spritz':
      return [
        {
          title: 'Encha a taça com bastante gelo',
          instruction: `Preencha a taça (${spec.glass.toLowerCase()}) com ${spec.ice.toLowerCase()} até quase a borda.`,
        },
        {
          title: 'Adicione a base aromática',
          instruction: `Despeje ${firstTwo} diretamente sobre o gelo gelado.`,
        },
        {
          title: 'Complete preservando o gás',
          instruction: `${rest ? `Acrescente ${rest} escorrendo` : 'Complete escorrendo'} devagar pela lateral da taça para manter todas as borbulhas.`,
        },
        {
          title: 'Misture uma vez e sirva',
          instruction: 'Dê uma única volta leve com a colher de baixo para cima e sirva imediatamente.',
        },
      ];
    case 'liquidificador':
      return [
        {
          title: 'Prepare ingredientes gelados',
          instruction: `Separe ${firstTwo}${rest ? `, ${rest}` : ''} previamente gelados para garantir textura cremosa.`,
        },
        {
          title: 'Bata até ficar homogêneo',
          instruction: 'Coloque tudo no liquidificador com o gelo e bata em potência alta até atingir consistência lisa e aveludada.',
          timerSeconds: 25,
          tip: 'Se quiser ainda mais cremoso, use parte das frutas congeladas.',
        },
        {
          title: 'Ajuste o equilíbrio',
          instruction: 'Prove rapidamente e ajuste doçura ou acidez com gotas de limão se necessário.',
        },
        {
          title: 'Sirva na hora',
          instruction: `Despeje em ${spec.glass.toLowerCase()} preservando a espuma fina no topo e finalize com fruta fresca.`,
        },
      ];
    case 'camadas':
      return [
        {
          title: 'Prepare a base gelada',
          instruction: `Encha ${spec.glass.toLowerCase()} com ${spec.ice.toLowerCase()} e despeje primeiro o ingrediente mais denso (${firstTwo}).`,
        },
        {
          title: 'Adicione a próxima camada com calma',
          instruction: `Segure uma colher virada logo acima do gelo e despeje ${rest || 'o restante do líquido'} bem devagar pelas costas da colher.`,
          tip: 'Verter devagar evita misturar as cores imediatamente.',
        },
        {
          title: 'Aromatize o topo',
          instruction: 'Finalize com casca cítrica, erva ou especiaria sem agitar o copo.',
        },
        {
          title: 'Sirva em contraste',
          instruction: 'Entregue o drink com as camadas aparentes para o convidado mexer antes do primeiro gole.',
        },
      ];
    case 'quente':
      return [
        {
          title: 'Aqueça a caneca ou taça',
          instruction: `Passe água quente em ${spec.glass.toLowerCase()} e descarte para manter a bebida quente por mais tempo.`,
        },
        {
          title: 'Infusione e combine',
          instruction: `Misture ${firstTwo}${rest ? ` com ${rest}` : ''} bem quente (sem ferver em excesso para preservar aromas).`,
          timerSeconds: 30,
        },
        {
          title: 'Mexa para dissolver',
          instruction: 'Misture bem até integrar completamente doçura, acidez e especiarias.',
        },
        {
          title: 'Perfume e sirva',
          instruction: 'Finalize com casca cítrica ou canela e sirva ainda fumegante.',
        },
      ];
    case 'montado':
    default:
      return [
        {
          title: 'Resfrie o copo com gelo',
          instruction: `Encha ${spec.glass.toLowerCase()} com ${spec.ice.toLowerCase()} para manter o drink firme e refrescante.`,
        },
        {
          title: 'Adicione a base',
          instruction: `Despeje ${firstTwo} diretamente sobre o gelo.`,
        },
        {
          title: 'Complete com os demais ingredientes',
          instruction: `${rest ? `Acrescente ${rest} delicadamente` : 'Complete com o mixer bem gelado'} pela lateral do copo.`,
        },
        {
          title: 'Misture levemente e sirva',
          instruction: 'Dê uma mexida suave com colher bailarina e decore conforme sua preferência.',
        },
      ];
  }
}

export function buildCompactDrinks(
  category: DrinkCategory,
  specs: CompactDrinkSpec[]
): DrinkRecipe[] {
  return specs.map((spec) => {
    const ingredients: RecipeIngredient[] = spec.ingredients.map(
      ([ingredientId, amount, unit, note]) => ({
        ingredientId,
        amount,
        unit,
        note,
      })
    );
    return {
      id: spec.id,
      name: spec.name,
      subtitle: spec.subtitle,
      category,
      style: spec.style,
      glass: spec.glass,
      glassStyle: spec.glassStyle,
      accentHex: spec.accentHex,
      accentSoftLight: '#F0EFEA',
      accentSoftDark: '#1A1A22',
      prepMinutes: spec.prepMinutes,
      difficulty: spec.difficulty,
      abvLabel: spec.abv,
      iceType: spec.ice,
      image: PHOTO_KEYS[spec.photo],
      description: spec.subtitle,
      tastingNotes: [...spec.notes],
      partyTip: spec.partyTip,
      ingredients,
      steps: buildSteps(spec),
    };
  });
}
