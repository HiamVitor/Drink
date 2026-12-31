import { DrinkRecipe } from '../types';
import { ALCOHOLIC_MORE } from './drinksAlcoholic';
import { NON_ALCOHOLIC_MORE } from './drinksNonAlcoholic';
import { PHOTO_KEYS } from './photos';

const SIGNATURE_DRINKS: DrinkRecipe[] = [
  {
    id: 'caipirinha-classica',
    name: 'Caipirinha Clássica',
    subtitle: 'Patrimônio brasileiro com equilíbrio entre acidez e doçura',
    category: 'alcoolico',
    style: 'Cítrico macerado',
    glass: 'Copo baixo (rocks)',
    glassStyle: 'rocks',
    accentHex: '#4E7A3E',
    accentSoftLight: '#EDF2EA',
    accentSoftDark: '#1A2318',
    prepMinutes: 4,
    difficulty: 'Fácil',
    abvLabel: '20% vol.',
    iceType: 'Cubos grandes',
    image: PHOTO_KEYS.caipirinha,
    description:
      'A receita clássica respeita a casca do limão-tahiti: macere com firmeza leve para soltar o suco e os óleos aromáticos sem amargar o drink.',
    tastingNotes: ['Cítrico', 'Refrescante', 'Clássico'],
    partyTip:
      'Em festas, deixe os limões já cortados e sem o miolo branco em uma tigela coberta com pano úmido; na hora é só macerar e completar com gelo.',
    counterpartId: 'mojito-zero',
    ingredients: [
      { ingredientId: 'limao-tahiti', amount: 1, unit: 'un.', note: 'cortado em gomos sem o miolo branco' },
      { ingredientId: 'acucar', amount: 2, unit: 'colher', note: 'de chá (ajuste a gosto)' },
      { ingredientId: 'cachaca', amount: 60, unit: 'ml', note: 'bem gelada' },
      { ingredientId: 'gelo', amount: 6, unit: 'cubos', note: 'para completar o copo' },
    ],
    steps: [
      {
        title: 'Corte o limão corretamente',
        instruction:
          'Lave bem o limão-tahiti, retire as pontas e corte em 4 ou 8 gomos. Retire a parte branca central para evitar amargor.',
        tip: 'Use limões de casca fina e bem lisa, pois rendem mais suco.',
      },
      {
        title: 'Macere com o açúcar',
        instruction:
          'Coloque os gomos no copo baixo com a polpa voltada para cima, adicione o açúcar e pressione suavemente com o socador apenas 4 a 5 vezes.',
        timerSeconds: 20,
        tip: 'Não triture a casca com força — isso libera óleos amargos demais.',
      },
      {
        title: 'Adicione o gelo e a cachaça',
        instruction:
          'Complete o copo até a borda com cubos de gelo filtrado e despeje a cachaça gelada por cima.',
      },
      {
        title: 'Misture e sirva imediatamente',
        instruction:
          'Mexa com uma colher bailarina de baixo para cima ou agite rapidamente na coqueteleira por 8 segundos para gelar por igual.',
        timerSeconds: 10,
      },
    ],
  },
  {
    id: 'negroni',
    name: 'Negroni Clássico',
    subtitle: 'Proporção exata em partes iguais, amargo e aromático',
    category: 'alcoolico',
    style: 'Aperitivo mexido',
    glass: 'Copo baixo (old fashioned)',
    glassStyle: 'rocks',
    accentHex: '#A62C2B',
    accentSoftLight: '#F4E9E8',
    accentSoftDark: '#261516',
    prepMinutes: 3,
    difficulty: 'Fácil',
    abvLabel: '24% vol.',
    iceType: 'Cubo grande único',
    image: PHOTO_KEYS.negroni,
    description:
      'Um dos coquetéis mais icônicos do mundo. Partes iguais de gin, Campari e vermute tinto mexidas lentamente até atingir diluição sedosa.',
    tastingNotes: ['Amargo', 'Herbal', 'Intenso'],
    partyTip:
      'Você pode preparar uma garrafa inteira antecipada (batch) com 250 ml de cada bebida e manter no congelador. Na festa, basta servir sobre gelo.',
    counterpartId: 'hibisco-spritz',
    ingredients: [
      { ingredientId: 'gin', amount: 30, unit: 'ml' },
      { ingredientId: 'campari', amount: 30, unit: 'ml' },
      { ingredientId: 'vermute-tinto', amount: 30, unit: 'ml' },
      { ingredientId: 'laranja', amount: 0.25, unit: 'un.', note: 'apenas a casca para aromatizar' },
      { ingredientId: 'gelo', amount: 5, unit: 'cubos', note: 'ou 1 cubo grande cristalino' },
    ],
    steps: [
      {
        title: 'Resfrie o copo',
        instruction:
          'Coloque o gelo no copo baixo para começar a gelar o vidro enquanto você prepara a mistura.',
      },
      {
        title: 'Adicione as três partes iguais',
        instruction:
          'Em um copo misturador (ou direto no copo com gelo), despeje 30 ml de gin, 30 ml de Campari e 30 ml de vermute tinto.',
      },
      {
        title: 'Mexa com calma para diluir',
        instruction:
          'Com uma colher longa, mexa continuamente de forma circular e silenciosa para resfriar sem aerar.',
        timerSeconds: 25,
        tip: 'Quando a parede externa do copo ficar completamente embaçada, está pronto.',
      },
      {
        title: 'Perfume com a casca de laranja',
        instruction:
          'Corte uma tira larga da casca da laranja, torça suavemente sobre a superfície do drink para borrifar os óleos e decore na borda.',
      },
    ],
  },
  {
    id: 'espresso-martini',
    name: 'Espresso Martini',
    subtitle: 'Aveludado, intenso e perfeito para manter a festa acesa',
    category: 'alcoolico',
    style: 'Batido cremoso',
    glass: 'Taça coupe gelada',
    glassStyle: 'coupe',
    accentHex: '#6F4E37',
    accentSoftLight: '#EFECE8',
    accentSoftDark: '#1F1B18',
    prepMinutes: 5,
    difficulty: 'Médio',
    abvLabel: '19% vol.',
    iceType: 'Cubos firmes na coqueteleira',
    image: PHOTO_KEYS.espresso,
    description:
      'Combinação precisa de café espresso recém-tirado, vodka e licor de café. A batida vigorosa cria uma crema espessa e sedosa sem precisar de leite.',
    tastingNotes: ['Torrado', 'Aveludado', 'Energizante'],
    partyTip:
      'Tire os espressos antes da chegada dos convidados e deixe esfriar na geladeira. Assim você não derrete o gelo na hora de bater.',
    counterpartId: 'cafe-tonica-laranja',
    ingredients: [
      { ingredientId: 'vodka', amount: 45, unit: 'ml' },
      { ingredientId: 'cafe-espresso', amount: 30, unit: 'ml', note: 'frio ou em temperatura ambiente' },
      { ingredientId: 'licor-cafe', amount: 20, unit: 'ml' },
      { ingredientId: 'xarope-acucar', amount: 10, unit: 'ml', note: 'opcional se preferir menos doce', optional: true },
      { ingredientId: 'gelo', amount: 6, unit: 'cubos' },
      { ingredientId: 'graos-cafe', amount: 3, unit: 'grãos', note: 'para decorar', optional: true },
    ],
    steps: [
      {
        title: 'Gele a taça coupe',
        instruction:
          'Deixe a taça no freezer por 5 minutos ou encha com gelo e água enquanto prepara os ingredientes.',
      },
      {
        title: 'Monte na coqueteleira',
        instruction:
          'Adicione vodka, licor de café, espresso frio e xarope simples em uma coqueteleira com bastante gelo firme.',
      },
      {
        title: 'Bata com máxima energia',
        instruction:
          'Feche bem e agite com força constante para emulsificar o café e formar a espuma característica.',
        timerSeconds: 18,
        tip: 'Quanto mais vigorosa a batida, mais alta e brilhante fica a crema.',
      },
      {
        title: 'Faça coagem dupla e finalize',
        instruction:
          'Descarte o gelo da taça, faça coagem dupla para segurar lascas de gelo e finalize com 3 grãos de café no centro da espuma.',
      },
    ],
  },
  {
    id: 'gin-tonica-alecrim',
    name: 'Gin Tônica de Alecrim e Toranja',
    subtitle: 'Botânico, leve e perfumado para noites quentes',
    category: 'alcoolico',
    style: 'Montado com gás',
    glass: 'Taça balão (copacabana)',
    glassStyle: 'wine',
    accentHex: '#B85C4E',
    accentSoftLight: '#F4ECEA',
    accentSoftDark: '#231A19',
    prepMinutes: 3,
    difficulty: 'Fácil',
    abvLabel: '12% vol.',
    iceType: 'Bastante gelo em cubos',
    image: PHOTO_KEYS.tonic,
    description:
      'Uma versão elegante e cítrica do clássico Gin Tônica. O alecrim realça as notas herbais do gin enquanto a toranja traz frescor levemente amargo.',
    tastingNotes: ['Herbal', 'Borbulhante', 'Seco'],
    partyTip:
      'Bata suavemente o ramo de alecrim na palma da mão antes de colocar na taça para despertar o perfume imediato.',
    counterpartId: 'caju-tonica',
    ingredients: [
      { ingredientId: 'gin', amount: 50, unit: 'ml' },
      { ingredientId: 'agua-tonica', amount: 150, unit: 'ml', note: 'bem gelada' },
      { ingredientId: 'toranja', amount: 0.25, unit: 'un.', note: '1 meia-lua fina' },
      { ingredientId: 'alecrim', amount: 1, unit: 'ramo', note: 'fresco' },
      { ingredientId: 'gelo', amount: 7, unit: 'cubos', note: 'taça bem cheia' },
    ],
    steps: [
      {
        title: 'Encha a taça de gelo',
        instruction:
          'Use bastante gelo para manter o drink gelado sem diluir rápido. Gire a taça com a colher por 10 segundos e descarte a água derretida.',
        timerSeconds: 10,
      },
      {
        title: 'Aromatize com gin e toranja',
        instruction:
          'Despeje o gin seco sobre o gelo e encaixe a fatia fina de toranja na lateral da taça.',
      },
      {
        title: 'Complete com tônica pela borda',
        instruction:
          'Incline levemente a taça e sirva a água tônica gelada escorrendo devagar pela parede de vidro para preservar o gás.',
      },
      {
        title: 'Desperte e posicione o alecrim',
        instruction:
          'Dê uma leve palmada no ramo de alecrim para liberar o aroma, mergulhe levemente e dê apenas meia volta com a colher.',
      },
    ],
  },
  {
    id: 'moscow-mule',
    name: 'Moscow Mule com Gengibre',
    subtitle: 'Picância refrescante com toque cítrico de limão',
    category: 'alcoolico',
    style: 'Montado gelado',
    glass: 'Caneca de cobre ou copo alto',
    glassStyle: 'copper',
    accentHex: '#B66A36',
    accentSoftLight: '#F3ECE5',
    accentSoftDark: '#231C16',
    prepMinutes: 4,
    difficulty: 'Fácil',
    abvLabel: '14% vol.',
    iceType: 'Gelo moído ou cubos',
    image: PHOTO_KEYS.mule,
    description:
      'Vodka cristalina, acidez viva de limão-tahiti e o calor aromático do gengibre fazem deste drink um sucesso imediato em qualquer encontro.',
    tastingNotes: ['Picante', 'Cítrico', 'Refrescante'],
    partyTip:
      'Se não tiver canecas de cobre, use copos altos previamente resfriados no freezer — mantém a bebida trincando de gelada.',
    counterpartId: 'moscow-mule-zero',
    ingredients: [
      { ingredientId: 'vodka', amount: 50, unit: 'ml' },
      { ingredientId: 'limao-tahiti', amount: 0.5, unit: 'un.', note: 'suco espremido na hora' },
      { ingredientId: 'xarope-gengibre', amount: 15, unit: 'ml' },
      { ingredientId: 'espuma-gengibre', amount: 100, unit: 'ml', note: 'ginger beer gelada ou espuma' },
      { ingredientId: 'gelo', amount: 7, unit: 'cubos' },
    ],
    steps: [
      {
        title: 'Base cítrica e vodka',
        instruction:
          'Esprema meio limão-tahiti direto na caneca ou copo alto. Junte o xarope de gengibre e a vodka.',
      },
      {
        title: 'Complete com gelo até o topo',
        instruction:
          'Adicione cubos de gelo ou gelo britado até preencher completamente o recipiente e mexa rapidamente.',
        timerSeconds: 10,
      },
      {
        title: 'Finalize com gengibre',
        instruction:
          'Complete com ginger beer bem gelada ou cubra com espuma de gengibre até formar uma coroa generosa.',
      },
      {
        title: 'Decore e sirva',
        instruction:
          'Apoie uma rodela fina de limão na borda e sirva imediatamente enquanto o copo transpira.',
      },
    ],
  },
  {
    id: 'margarita-classica',
    name: 'Margarita Clássica',
    subtitle: 'Contraste vibrante entre tequila, limão e borda salgada',
    category: 'alcoolico',
    style: 'Batido seco',
    glass: 'Taça coupe ou margarita',
    glassStyle: 'margarita',
    accentHex: '#7A8C3C',
    accentSoftLight: '#EFF2E7',
    accentSoftDark: '#1E2116',
    prepMinutes: 5,
    difficulty: 'Médio',
    abvLabel: '22% vol.',
    iceType: 'Cubos na coqueteleira',
    image: PHOTO_KEYS.margarita,
    description:
      'Esqueça misturas prontas: a verdadeira margarita leva apenas tequila prata, licor de laranja e suco de limão fresco — equilíbrio afiado e luminoso.',
    tastingNotes: ['Salino', 'Cítrico', 'Seco'],
    partyTip:
      'Passe sal apenas em metade da borda da taça. Assim cada convidado escolhe se quer um gole com ou sem sal.',
    counterpartId: 'margarita-zero',
    ingredients: [
      { ingredientId: 'tequila', amount: 50, unit: 'ml' },
      { ingredientId: 'licor-laranja', amount: 25, unit: 'ml' },
      { ingredientId: 'limao-tahiti', amount: 1, unit: 'un.', note: 'suco espremido na hora (25 ml)' },
      { ingredientId: 'sal', amount: 1, unit: 'pitada', note: 'para metade da borda da taça', optional: true },
      { ingredientId: 'gelo', amount: 6, unit: 'cubos' },
    ],
    steps: [
      {
        title: 'Prepare a borda com sal',
        instruction:
          'Passe uma fatia de limão em metade da borda da taça gelada e encoste suavemente em um pratinho raso com sal fino.',
      },
      {
        title: 'Reúna os ingredientes',
        instruction:
          'Na coqueteleira, adicione a tequila prata, o licor de laranja, o suco de limão fresco coado e bastante gelo.',
      },
      {
        title: 'Bata até gelar bem',
        instruction:
          'Agite com firmeza por cerca de 12 segundos até a coqueteleira ficar totalmente gelada por fora.',
        timerSeconds: 12,
      },
      {
        title: 'Coe com cuidado',
        instruction:
          'Despeje suavemente na taça sem desfazer a borda de sal e finalize com uma rodela fina de limão.',
      },
    ],
  },
  {
    id: 'mojito-zero',
    name: 'Mojito Zero Álcool',
    subtitle: 'Explosão de hortelã fresca, limão e bolhas geladas',
    category: 'sem-alcool',
    style: 'Macerado com gás',
    glass: 'Copo alto (highball)',
    glassStyle: 'highball',
    accentHex: '#3B7A57',
    accentSoftLight: '#E8F2EC',
    accentSoftDark: '#16211B',
    prepMinutes: 4,
    difficulty: 'Fácil',
    abvLabel: '0% vol.',
    iceType: 'Gelo britado ou cubos pequenos',
    image: PHOTO_KEYS.mojito,
    description:
      'Todo o frescor do clássico cubano sem uma gota de álcool. O segredo está em pressionar a hortelã com delicadeza para liberar o perfume sem rasgar as folhas.',
    tastingNotes: ['Fresco', 'Menta', 'Borbulhante'],
    partyTip:
      'Sirva com canudo reutilizável para que os convidados sintam o aroma da hortelã fresca logo no primeiro gole.',
    counterpartId: 'mojito-classico',
    ingredients: [
      { ingredientId: 'hortela', amount: 12, unit: 'folhas', note: 'frescas + 1 ramo para decorar' },
      { ingredientId: 'limao-tahiti', amount: 1, unit: 'un.', note: 'suco de meio limão + rodelas' },
      { ingredientId: 'xarope-acucar', amount: 20, unit: 'ml' },
      { ingredientId: 'agua-gas', amount: 150, unit: 'ml', note: 'bem gelada' },
      { ingredientId: 'gelo', amount: 8, unit: 'cubos', note: 'ou gelo britado' },
    ],
    steps: [
      {
        title: 'Desperte a hortelã',
        instruction:
          'Coloque as folhas de hortelã no fundo do copo alto junto com o xarope de açúcar e o suco de meio limão.',
      },
      {
        title: 'Pressione com delicadeza',
        instruction:
          'Aperte levemente com o socador apenas para perfumar o xarope — não rasgue nem escureça as folhas.',
        timerSeconds: 10,
      },
      {
        title: 'Adicione gelo e rodelas',
        instruction:
          'Preencha metade do copo com gelo, adicione as rodelas de limão na lateral e complete com mais gelo.',
      },
      {
        title: 'Complete com água com gás',
        instruction:
          'Adicione a água com gás gelada bem devagar, levante delicadamente a hortelã com uma colher longa e decore com o ramo fresco.',
      },
    ],
  },
  {
    id: 'hibisco-spritz',
    name: 'Spritz de Hibisco e Gengibre',
    subtitle: 'Cor de rubi, floral e levemente picante para brindar',
    category: 'sem-alcool',
    style: 'Spritz sem álcool',
    glass: 'Taça de vinho',
    glassStyle: 'wine',
    accentHex: '#9E2A5C',
    accentSoftLight: '#F4E8EE',
    accentSoftDark: '#26161E',
    prepMinutes: 5,
    difficulty: 'Fácil',
    abvLabel: '0% vol.',
    iceType: 'Cubos grandes',
    image: PHOTO_KEYS.hibisco,
    description:
      'Visual sofisticado de aperitivo italiano em versão zero álcool. O chá de hibisco concentrado cria um rubi translúcido que brilha à luz da festa.',
    tastingNotes: ['Floral', 'Cítrico', 'Efervescente'],
    partyTip:
      'Prepare uma jarra de infusão concentrada de hibisco (1 colher de flores para 200 ml de água quente por 5 minutos) e mantenha gelada.',
    counterpartId: 'negroni',
    ingredients: [
      { ingredientId: 'cha-hibisco', amount: 80, unit: 'ml', note: 'infusão forte e gelada' },
      { ingredientId: 'xarope-gengibre', amount: 15, unit: 'ml' },
      { ingredientId: 'agua-gas', amount: 100, unit: 'ml', note: 'bem gelada' },
      { ingredientId: 'laranja', amount: 0.25, unit: 'un.', note: '1 rodela fina' },
      { ingredientId: 'tomilho', amount: 1, unit: 'ramo', note: 'opcional para perfumar', optional: true },
      { ingredientId: 'gelo', amount: 6, unit: 'cubos' },
    ],
    steps: [
      {
        title: 'Prepare a taça gelada',
        instruction:
          'Preencha uma taça de vinho grande com cubos de gelo até três quartos da capacidade.',
      },
      {
        title: 'Combine hibisco e gengibre',
        instruction:
          'Despeje o xarope de gengibre e em seguida o chá de hibisco concentrado e gelado.',
      },
      {
        title: 'Traga efervescência',
        instruction:
          'Complete lentamente com a água com gás bem gelada e misture uma única vez com suavidade para não perder o gás.',
      },
      {
        title: 'Finalize com cítrico e erva',
        instruction:
          'Encaixe a rodela de laranja e o ramo de tomilho na borda interna da taça para um perfume fresco.',
      },
    ],
  },
  {
    id: 'pink-lemonade',
    name: 'Limonada Rosa com Manjericão',
    subtitle: 'Morango macerado, limão-siciliano e final perfumado',
    category: 'sem-alcool',
    style: 'Refresco artesanal',
    glass: 'Copo alto (highball)',
    glassStyle: 'highball',
    accentHex: '#C24A5C',
    accentSoftLight: '#F6EAEC',
    accentSoftDark: '#26171A',
    prepMinutes: 5,
    difficulty: 'Fácil',
    abvLabel: '0% vol.',
    iceType: 'Cubos filtrados',
    image: PHOTO_KEYS.berry,
    description:
      'Colorida, vibrante e muito superior às versões industrializadas. O morango amassado com manjericão dá profundidade aromática que agrada adultos e crianças.',
    tastingNotes: ['Frutado', 'Doce-ácido', 'Aromático'],
    partyTip:
      'Para render em festas grandes, multiplique por 8x dentro de uma suqueira de vidro e complete com água com gás apenas na hora de servir.',
    counterpartId: 'margarita-morango',
    ingredients: [
      { ingredientId: 'morango', amount: 3, unit: 'un.', note: 'maduros e lavados' },
      { ingredientId: 'limao-siciliano', amount: 0.5, unit: 'un.', note: 'suco espremido na hora' },
      { ingredientId: 'manjericao', amount: 4, unit: 'folhas', note: 'frescas' },
      { ingredientId: 'xarope-acucar', amount: 20, unit: 'ml' },
      { ingredientId: 'agua-gas', amount: 120, unit: 'ml' },
      { ingredientId: 'gelo', amount: 6, unit: 'cubos' },
    ],
    steps: [
      {
        title: 'Macere morangos e manjericão',
        instruction:
          'No fundo do copo ou coqueteleira, macere os morangos com o xarope de açúcar e as folhas de manjericão até virar uma calda perfumada.',
        timerSeconds: 20,
      },
      {
        title: 'Equilibre com limão-siciliano',
        instruction:
          'Adicione o suco fresco de limão-siciliano e misture bem para integrar acidez e doçura.',
      },
      {
        title: 'Monte com gelo e gás',
        instruction:
          'Coe (ou mantenha os pedacinhos de morango se preferir rústico), encha o copo com gelo e complete com água com gás gelada.',
      },
      {
        title: 'Decore com frescor',
        instruction:
          'Finalize com meia fatia de morango e uma pequena folha de manjericão na superfície.',
      },
    ],
  },
  {
    id: 'caju-tonica',
    name: 'Caju Tônica com Limão-Siciliano',
    subtitle: 'Sabor brasileiro tropical com final seco e elegante',
    category: 'sem-alcool',
    style: 'Tônica botânica',
    glass: 'Taça balão',
    glassStyle: 'wine',
    accentHex: '#C28A2B',
    accentSoftLight: '#F5F0E4',
    accentSoftDark: '#231E14',
    prepMinutes: 3,
    difficulty: 'Fácil',
    abvLabel: '0% vol.',
    iceType: 'Cubos grandes',
    image: PHOTO_KEYS.tonic,
    description:
      'Uma alternativa sofisticada ao Gin Tônica tradicional. A adstringência natural do caju casa com o amargor fino da tônica e o perfume do siciliano.',
    tastingNotes: ['Tropical', 'Seco', 'Vibrante'],
    partyTip:
      'Excelente opção para receber convidados que não bebem álcool, com presença visual idêntica à de uma taça de gin tônica.',
    counterpartId: 'gin-tonica-alecrim',
    ingredients: [
      { ingredientId: 'suco-caju', amount: 70, unit: 'ml', note: 'integral ou néctar sem açúcar' },
      { ingredientId: 'limao-siciliano', amount: 0.25, unit: 'un.', note: 'espremido + casca para decorar' },
      { ingredientId: 'agua-tonica', amount: 140, unit: 'ml', note: 'bem gelada' },
      { ingredientId: 'alecrim', amount: 1, unit: 'ramo', note: 'opcional', optional: true },
      { ingredientId: 'gelo', amount: 7, unit: 'cubos' },
    ],
    steps: [
      {
        title: 'Resfrie a taça',
        instruction:
          'Encha a taça balão com bastante gelo e gire delicadamente para gelar o vidro.',
      },
      {
        title: 'Adicione caju e limão',
        instruction:
          'Despeje o suco de caju bem gelado e esprema o gomo de limão-siciliano por cima.',
      },
      {
        title: 'Complete com água tônica',
        instruction:
          'Acrescente a tônica gelada escorrendo pela lateral da taça para manter todas as bolhas.',
      },
      {
        title: 'Perfume a taça',
        instruction:
          'Finalize com uma tira de casca de limão-siciliano ou um pequeno ramo de alecrim fresco.',
      },
    ],
  },
  {
    id: 'pina-colada-zero',
    name: 'Piña Colada Zero',
    subtitle: 'Cremosa, solar e sem álcool — clima de verão no copo',
    category: 'sem-alcool',
    style: 'Cremoso tropical',
    glass: 'Taça tropical (hurricane)',
    glassStyle: 'hurricane',
    accentHex: '#C9A227',
    accentSoftLight: '#F6F2E5',
    accentSoftDark: '#232014',
    prepMinutes: 6,
    difficulty: 'Médio',
    abvLabel: '0% vol.',
    iceType: 'Gelo batido fino',
    image: PHOTO_KEYS.tropical,
    description:
      'Leite de coco encorpado e abacaxi maduro batidos até ficarem sedosos como uma nuvem gelada. O toque de limão evita que fique enjoativa.',
    tastingNotes: ['Cremoso', 'Tropical', 'Doce suave'],
    partyTip:
      'Sirva em taças pequenas tipo shot ou copinhos baixos durante festas no verão — funciona muito bem como welcome drink.',
    counterpartId: 'pina-colada-classica',
    ingredients: [
      { ingredientId: 'suco-abacaxi', amount: 120, unit: 'ml', note: 'bem gelado' },
      { ingredientId: 'leite-coco', amount: 60, unit: 'ml' },
      { ingredientId: 'limao-tahiti', amount: 0.25, unit: 'un.', note: 'gotas para equilibrar' },
      { ingredientId: 'xarope-acucar', amount: 15, unit: 'ml', optional: true },
      { ingredientId: 'abacaxi', amount: 1, unit: 'fatia', note: 'triângulo para decorar', optional: true },
      { ingredientId: 'gelo', amount: 6, unit: 'cubos' },
    ],
    steps: [
      {
        title: 'Separe os ingredientes gelados',
        instruction:
          'Garanta que o suco de abacaxi e o leite de coco estejam bem gelados para não aguarem o creme.',
      },
      {
        title: 'Bata no liquidificador ou coqueteleira',
        instruction:
          'Adicione o suco, o leite de coco, as gotas de limão, o açúcar (se desejar) e o gelo. Bata até ficar liso e espumoso.',
        timerSeconds: 20,
      },
      {
        title: 'Sirva na taça alta',
        instruction:
          'Despeje imediatamente na taça tropical preservando a espuma densa no topo.',
      },
      {
        title: 'Decore com abacaxi',
        instruction:
          'Faça um corte fino na base do triângulo de abacaxi e encaixe na borda do copo.',
      },
    ],
  },
  {
    id: 'cafe-tonica-laranja',
    name: 'Café Tônica com Laranja',
    subtitle: 'Duas camadas contrastantes, cítrico e estimulante',
    category: 'sem-alcool',
    style: 'Café em camadas',
    glass: 'Copo alto (highball)',
    glassStyle: 'highball',
    accentHex: '#7B4B2A',
    accentSoftLight: '#F0EAE5',
    accentSoftDark: '#211A15',
    prepMinutes: 4,
    difficulty: 'Fácil',
    abvLabel: '0% vol.',
    iceType: 'Cubos grandes e cheios',
    image: PHOTO_KEYS.espresso,
    description:
      'A resposta moderna e sem álcool ao Espresso Martini. A doçura cítrica da laranja liga o amargor elegante da tônica com a torra do café espresso.',
    tastingNotes: ['Torrado', 'Cítrico', 'Leve'],
    partyTip:
      'Despeje o espresso lentamente sobre uma colher virada ao contrário para manter o efeito degradê bonito na foto e no copo.',
    counterpartId: 'espresso-martini',
    ingredients: [
      { ingredientId: 'agua-tonica', amount: 150, unit: 'ml', note: 'bem gelada' },
      { ingredientId: 'cafe-espresso', amount: 40, unit: 'ml', note: 'resfriado' },
      { ingredientId: 'laranja', amount: 0.25, unit: 'un.', note: '1 rodela ou casca aromática' },
      { ingredientId: 'gelo', amount: 7, unit: 'cubos' },
    ],
    steps: [
      {
        title: 'Prepare a base gelada',
        instruction:
          'Encha um copo alto com cubos de gelo até o topo e despeje suavemente a água tônica bem gelada.',
      },
      {
        title: 'Perfume com laranja',
        instruction:
          'Torça a casca de laranja sobre o copo ou acomode uma fatia fina entre os cubos de gelo.',
      },
      {
        title: 'Adicione o café em camadas',
        instruction:
          'Segure uma colher logo acima do gelo e despeje o espresso frio bem devagar sobre as costas da colher.',
        tip: 'Se o espresso estiver quente demais, vai formar muita espuma ao tocar a tônica.',
      },
      {
        title: 'Sirva antes de misturar',
        instruction:
          'Entregue com as camadas separadas e recomende mexer levemente antes do primeiro gole.',
      },
    ],
  },
];

export const DRINKS: DrinkRecipe[] = [
  ...SIGNATURE_DRINKS,
  ...ALCOHOLIC_MORE,
  ...NON_ALCOHOLIC_MORE,
];

export const DRINK_MAP: Record<string, DrinkRecipe> = Object.fromEntries(
  DRINKS.map((drink) => [drink.id, drink])
);
