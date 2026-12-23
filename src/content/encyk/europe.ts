/* Encykleokadia: Poland, England, Ireland, Germany and Italy. Pure data.
   Each entry: id, the English Wikipedia article its facts were checked against, name, one spoken sentence, and a second fact.
   Polish to be checked by Marta before the family voices are made. */
import type { Land } from './types';

export const EUROPE: Land[] = [
  { id: 'pl', en: 'Poland', pl: 'Polska', hello: ['Cześć!', 'Dziękuję!'], lang: ['Polish', 'po polsku'], code: 'pl-PL', find: 'poland',
    places: [
      ['wawel', 'Wawel Castle', 'Wawel Castle', 'Zamek na Wawelu', 'Polish kings and queens lived in this castle.', 'W tym zamku mieszkali polscy królowie i królowe.', 'A story says that a dragon lived in a cave under the hill.', 'Legenda mówi, że w jaskini pod wzgórzem mieszkał smok.'],
      ['tatry', 'Morskie Oko', 'Morskie Oko lake', 'Morskie Oko', 'This big green lake lies high in the Tatra Mountains.', 'To duże zielone jezioro leży wysoko w Tatrach.', 'Its name means the eye of the sea.', 'Dawniej wierzono, że jezioro łączy się z morzem.'],
      ['warsaw', 'Warsaw Old Town', 'Warsaw Old Town', 'Stare Miasto w Warszawie', 'Warsaw is the capital city of Poland.', 'Warszawa to stolica Polski.', 'The Old Town was destroyed in a war, and people built it again.', 'Stare Miasto zniszczyła wojna, a ludzie odbudowali je na nowo.'],
      ['gdansk', 'Gdańsk', 'Gdańsk', 'Gdańsk', 'Gdańsk is a city by the Baltic Sea.', 'Gdańsk to miasto nad Bałtykiem.', 'Ships have sailed here for a thousand years.', 'Statki przypływają tu od tysiąca lat.'],
    ],
    animals: [
      ['bison', 'European bison', 'European bison', 'Żubr', 'The bison is the heaviest wild land animal in Europe.', 'Żubr to najcięższe dzikie zwierzę lądowe w Europie.', 'Many bison live in the Białowieża Forest.', 'Wiele żubrów mieszka w Puszczy Białowieskiej.'],
      ['stork', 'White stork', 'White stork', 'Bocian biały', 'Storks build big nests on roofs and poles.', 'Bociany budują duże gniazda na dachach i słupach.', 'In autumn they fly all the way to Africa.', 'Jesienią odlatują aż do Afryki.'],
      ['squirrel', 'Red squirrel', 'Red squirrel', 'Wiewiórka', 'The red squirrel hides nuts for the winter.', 'Wiewiórka chowa orzechy na zimę.', 'Its bushy tail helps it to balance.', 'Puszysty ogon pomaga jej utrzymać równowagę.'],
      ['wolf', 'Eurasian wolf', 'Wolf', 'Wilk', 'Wolves live together in a family called a pack.', 'Wilki żyją razem w rodzinie, która nazywa się wataha.', 'They howl to call one another.', 'Wyją, żeby się nawoływać.'],
    ],
    food: [
      ['pierogi', 'Pierogi', 'Pierogi', 'Pierogi', 'Pierogi are little filled dumplings.', 'Pierogi to małe kluski z nadzieniem.', 'They can hide potato and cheese, cabbage, meat or fruit.', 'W środku mogą być ziemniaki z serem, kapusta, mięso albo owoce.'],
      ['barszcz', 'Borscht', 'Barszcz', 'Barszcz czerwony', 'This red soup is made from beetroot.', 'Ta czerwona zupa jest z buraków.', 'Many families eat it on Christmas Eve.', 'Wiele rodzin je ją w Wigilię.'],
      ['obwarzanek', 'Obwarzanek krakowski', 'Obwarzanek', 'Obwarzanek krakowski', 'This twisted bread ring comes from Kraków.', 'Ten pleciony precel pochodzi z Krakowa.', 'It is boiled first, and then it is baked.', 'Najpierw się go obgotowuje, a potem piecze.'],
      ['paczki', 'Pączki', 'Pączki', 'Pączki', 'Pączki are round doughnuts filled with jam.', 'Pączki są okrągłe i mają w środku dżem.', 'On Fat Thursday people in Poland eat millions of them.', 'W tłusty czwartek zjadamy ich miliony.'],
    ],
    music: [
      ['accordion', 'Accordion', 'Accordion', 'Akordeon', 'You squeeze an accordion and press its keys.', 'Akordeon się ściska i naciska klawisze.', 'The air you push makes little metal strips sing.', 'Powietrze porusza w środku małe metalowe blaszki.'],
      ['fiddle', 'Violin', 'Violin', 'Skrzypce', 'A violin has four strings and a bow.', 'Skrzypce mają cztery struny i smyczek.', 'Folk bands in the Polish mountains love to play the violin.', 'Górale bardzo lubią grać na skrzypcach.'],
      ['suka', 'Suka (musical instrument)', 'Biłgoraj suka', 'Suka biłgorajska', 'This is a very old Polish instrument with a bow.', 'To bardzo stary polski instrument ze smyczkiem.', 'The player touches the strings with fingernails.', 'Muzyk dotyka strun paznokciami.'],
    ],
    fun: [
      ['krakow', 'Krakowiak', 'Kraków costume', 'Strój krakowski', 'This is a folk costume from around Kraków.', 'To strój ludowy z okolic Krakowa.', 'The krakowiak dance has steps like a galloping horse.', 'W krakowiaku tańczy się tak, jakby galopował konik.'],
      ['lajkonik', 'Lajkonik', 'Lajkonik', 'Lajkonik', 'Every June the Lajkonik dances through Kraków on his little horse.', 'Co roku w czerwcu Lajkonik tańczy na swoim koniku po Krakowie.', 'If he taps you with his golden stick, you will have good luck.', 'Kogo dotknie złotą buławą, temu przyniesie szczęście.'],
      ['pisanki', 'Pisanka (Polish)', 'Pisanki', 'Pisanki', 'At Easter people decorate eggs with beautiful patterns.', 'Na Wielkanoc ozdabiamy jajka pięknymi wzorami.', 'Some patterns are drawn with hot wax.', 'Niektóre wzory rysuje się gorącym woskiem.'],
    ],
    kids: [['school', 'Playground', 'At the playground', 'Na placu zabaw', 'Children in Poland love the playground.', 'Dzieci w Polsce uwielbiają plac zabaw.', 'What do you like best: the swings or the slide?', 'Co lubisz najbardziej: huśtawki czy zjeżdżalnię?']],
  },
  { id: 'en', en: 'England', pl: 'Anglia', hello: ['Hello!', 'Thank you!'], lang: ['English', 'po angielsku'], code: 'en-GB', find: 'london',
    places: [
      ['bigben', 'Big Ben', 'Big Ben', 'Big Ben', 'Big Ben is the great bell inside this clock tower in London.', 'Big Ben to wielki dzwon w tej wieży zegarowej w Londynie.', 'The bell weighs more than two elephants.', 'Dzwon waży więcej niż dwa słonie.'],
      ['stonehenge', 'Stonehenge', 'Stonehenge', 'Stonehenge', 'People put up these huge stones thousands of years ago.', 'Ludzie ustawili te ogromne kamienie tysiące lat temu.', 'On the longest day of the year, the sun rises in line with the stones.', 'W najdłuższy dzień roku słońce wschodzi dokładnie na wprost kamieni.'],
      ['towerbridge', 'Tower Bridge', 'Tower Bridge', 'Tower Bridge', 'This bridge can open in the middle.', 'Ten most otwiera się pośrodku.', 'It lifts its road so that tall ships can sail through.', 'Podnosi jezdnię, żeby mogły przepłynąć wysokie statki.'],
      ['lakes', 'Lake District', 'The Lake District', 'Kraina Jezior', 'The Lake District is full of lakes and mountains.', 'Kraina Jezior jest pełna jezior i gór.', 'The highest mountain in England is here.', 'Jest tu najwyższa góra Anglii.'],
    ],
    animals: [
      ['hedgehog', 'European hedgehog', 'Hedgehog', 'Jeż', 'A hedgehog has thousands of prickly spines.', 'Jeż ma tysiące kolców.', 'When it is scared, it rolls into a ball.', 'Kiedy się boi, zwija się w kulkę.'],
      ['robin', 'European robin', 'Robin', 'Rudzik', 'The robin has a bright orange chest.', 'Rudzik ma jasnopomarańczową pierś.', 'Robins sing even in winter.', 'Rudziki śpiewają nawet zimą.'],
      ['badger', 'European badger', 'Badger', 'Borsuk', 'Badgers dig long tunnels under the ground.', 'Borsuki kopią długie tunele pod ziemią.', 'They sleep in the day and come out at night.', 'W dzień śpią, a w nocy wychodzą.'],
      ['fox', 'Red fox', 'Red fox', 'Lis', 'Foxes live in the country and in cities too.', 'Lisy żyją na wsi, ale też w miastach.', 'A fox can hear a mouse under the snow.', 'Lis słyszy myszkę nawet pod śniegiem.'],
    ],
    food: [
      ['fishchips', 'Fish and chips', 'Fish and chips', 'Ryba z frytkami', 'Crispy fried fish with thick chips.', 'Chrupiąca smażona ryba z grubymi frytkami.', 'People love to eat it by the sea.', 'Najlepiej smakuje nad morzem.'],
      ['roast', 'Sunday roast', 'Sunday roast', 'Niedzielna pieczeń', 'On Sundays many families eat a roast dinner.', 'W niedzielę wiele rodzin je pieczeń.', 'It comes with potatoes, vegetables and gravy.', 'Podaje się ją z ziemniakami, warzywami i sosem.'],
      ['scones', 'Cream tea', 'Scones', 'Bułeczki scones', 'Scones are eaten with cream and jam.', 'Bułeczki scones je się ze śmietaną i dżemem.', 'People still argue: jam first, or cream first?', 'Ludzie wciąż się spierają: najpierw dżem czy śmietana?'],
      ['toast', 'Beans on toast', 'Beans on toast', 'Tost z fasolką', 'Warm beans on crunchy toast.', 'Ciepła fasolka na chrupiącym toście.', 'It is quick and easy to make.', 'Robi się go szybko i łatwo.'],
    ],
    music: [
      ['bells', 'Change ringing', 'Church bells', 'Dzwony kościelne', 'Each person pulls a rope to ring one bell.', 'Każdy ciągnie za linę i dzwoni jednym dzwonem.', 'They ring one after another, in a pattern.', 'Dzwony biją jeden po drugim, według wzoru.'],
      ['brass', 'Brass band', 'Brass band', 'Orkiestra dęta', 'A brass band is full of big shiny instruments.', 'Orkiestra dęta ma pełno wielkich, błyszczących instrumentów.', 'Many bands were started by people who worked together.', 'Wiele orkiestr założyli ludzie, którzy razem pracowali.'],
      ['recorder', 'Recorder (musical instrument)', 'Recorder', 'Flet prosty', 'You blow into a recorder and cover its holes.', 'We flet prosty się dmucha i zakrywa dziurki.', 'Many children learn to play it at school.', 'Wiele dzieci uczy się na nim grać w szkole.'],
    ],
    fun: [
      ['guards', "King's Guard", 'The King’s Guard', 'Gwardia królewska', 'These soldiers guard the King’s palace.', 'Ci żołnierze pilnują pałacu króla.', 'Their tall black hats are called bearskins.', 'Noszą wysokie, czarne, futrzane czapy.'],
      ['morris', 'Morris dance', 'Morris dancing', 'Taniec morris', 'Morris dancers wear little bells on their legs.', 'Tancerze mają na nogach małe dzwoneczki.', 'They wave hankies or tap sticks together.', 'Machają chustkami albo stukają kijkami.'],
      ['bonfire', 'Guy Fawkes Night', 'Bonfire Night', 'Noc ognisk', 'On the fifth of November the sky is full of fireworks.', 'Piątego listopada niebo jest pełne fajerwerków.', 'People stand around a big bonfire to keep warm.', 'Ludzie grzeją się przy wielkim ognisku.'],
    ],
    kids: [['cricket', 'Cricket', 'Cricket', 'Krykiet', 'In cricket you hit a ball with a flat bat.', 'W krykiecie odbija się piłkę płaskim kijem.', 'One match can last five whole days.', 'Jeden mecz może trwać aż pięć dni.']],
  },
  { id: 'ie', en: 'Ireland', pl: 'Irlandia', hello: ['Dia duit!', 'Go raibh maith agat!'], lang: ['Irish', 'po irlandzku'], code: 'ga-IE',
    places: [
      ['moher', 'Cliffs of Moher', 'Cliffs of Moher', 'Klify Moheru', 'These cliffs stand high above the ocean.', 'Te klify wznoszą się wysoko nad oceanem.', 'Thousands of sea birds nest here.', 'Gniazdują tu tysiące morskich ptaków.'],
      ['causeway', 'Rock of Cashel', 'Rock of Cashel', 'Skała Cashel', 'Irish kings lived on this rocky hill.', 'Na tym skalistym wzgórzu mieszkali irlandzcy królowie.', 'It is many hundreds of years old.', 'Ma wiele setek lat.'],
      ['dublin', "Ha'penny Bridge", 'Dublin', 'Dublin', 'Dublin is the capital city of Ireland.', 'Dublin to stolica Irlandii.', 'Long ago people paid half a penny to cross this bridge.', 'Dawno temu za przejście tym mostem płaciło się pół pensa.'],
      ['skellig', 'Skellig Michael', 'Skellig Michael', 'Skellig Michael', 'Skellig Michael is a pointed island in the ocean.', 'Skellig Michael to spiczasta wyspa na oceanie.', 'Monks once lived here in little stone huts.', 'Kiedyś mieszkali tu mnisi w małych kamiennych chatkach.'],
    ],
    animals: [
      ['puffin', 'Atlantic puffin', 'Puffin', 'Maskonur', 'A puffin can carry many little fish in its beak.', 'Maskonur mieści w dziobie dużo małych rybek.', 'It nests in a burrow under the ground.', 'Gniazdo ma w norce pod ziemią.'],
      ['deer', 'Red deer', 'Red deer', 'Jeleń', 'The red deer is the biggest land animal in Ireland.', 'Jeleń to największe zwierzę lądowe w Irlandii.', 'The male grows new antlers every year.', 'Samcowi co roku wyrastają nowe poroża.'],
      ['seal', 'Grey seal', 'Grey seal', 'Foka szara', 'Grey seals rest on rocks and beaches.', 'Foki szare odpoczywają na skałach i plażach.', 'A baby seal has soft white fur.', 'Mała foczka ma miękkie białe futerko.'],
      ['pony', 'Connemara pony', 'Connemara pony', 'Kucyk Connemara', 'This strong and gentle pony comes from the west of Ireland.', 'Ten silny i łagodny kucyk pochodzi z zachodniej Irlandii.', 'It is very good at jumping.', 'Świetnie skacze.'],
    ],
    food: [
      ['stew', 'Irish stew', 'Irish stew', 'Gulasz irlandzki', 'Irish stew has lamb, potatoes and onions.', 'W tym gulaszu jest jagnięcina, ziemniaki i cebula.', 'It cooks slowly in one big pot.', 'Gotuje się powoli w jednym dużym garnku.'],
      ['soda', 'Soda bread', 'Soda bread', 'Chleb na sodzie', 'This bread is made without yeast.', 'Ten chleb piecze się bez drożdży.', 'People cut a cross on top before baking.', 'Przed pieczeniem nacina się na nim krzyżyk.'],
      ['colcannon', 'Colcannon', 'Colcannon', 'Colcannon', 'Colcannon is mashed potato with cabbage.', 'Colcannon to purée z ziemniaków z kapustą.', 'Families eat it at Halloween.', 'Rodziny jedzą je w Halloween.'],
      ['chowder', 'Chowder', 'Seafood chowder', 'Zupa z owoców morza', 'This creamy soup is full of fish and shellfish.', 'Ta kremowa zupa jest pełna ryb i owoców morza.', 'It warms you up on a windy day.', 'Rozgrzewa w wietrzny dzień.'],
    ],
    music: [
      ['harp', 'Celtic harp', 'Harp', 'Harfa', 'The harp is a symbol of Ireland.', 'Harfa to symbol Irlandii.', 'You can find it on Irish coins.', 'Jest nawet na irlandzkich monetach.'],
      ['whistle', 'Tin whistle', 'Tin whistle', 'Flażolet', 'This small metal whistle has six holes.', 'Ten mały metalowy flecik ma sześć dziurek.', 'It plays fast and happy tunes.', 'Gra szybkie i wesołe melodie.'],
      ['bodhran', 'Bodhrán', 'Bodhrán', 'Bodhrán', 'This Irish drum is played with a little stick.', 'Na tym irlandzkim bębnie gra się małą pałeczką.', 'The other hand presses the skin from behind.', 'Druga ręka naciska membranę od tyłu.'],
    ],
    fun: [
      ['patrick', "Saint Patrick's Day", 'Saint Patrick’s Day', 'Dzień Świętego Patryka', 'On the seventeenth of March people wear green.', 'Siedemnastego marca ludzie ubierają się na zielono.', 'There are big parades with music.', 'Są wielkie parady z muzyką.'],
      ['dance', 'Irish dance', 'Irish dancing', 'Taniec irlandzki', 'Irish dancers move their feet very fast.', 'Irlandzcy tancerze bardzo szybko poruszają nogami.', 'They often keep their arms still.', 'Ręce często trzymają nieruchomo.'],
      ['aran', 'Aran jumper', 'Aran jumper', 'Sweter z wysp Aran', 'These warm jumpers come from islands in the ocean.', 'Te ciepłe swetry pochodzą z wysp na oceanie.', 'Their patterns look like ropes and honeycomb.', 'Ich wzory wyglądają jak liny i plastry miodu.'],
    ],
    kids: [['hurling', 'Hurling', 'Hurling', 'Hurling', 'Hurling is a very fast game with sticks and a ball.', 'Hurling to bardzo szybka gra z kijami i piłką.', 'People in Ireland have played it for more than a thousand years.', 'Irlandczycy grają w nią od ponad tysiąca lat.']],
  },
  { id: 'de', en: 'Germany', pl: 'Niemcy', hello: ['Hallo!', 'Danke!'], lang: ['German', 'po niemiecku'], code: 'de-DE',
    places: [
      ['castle', 'Neuschwanstein Castle', 'Neuschwanstein Castle', 'Zamek Neuschwanstein', 'This castle looks like one from a fairy tale.', 'Ten zamek wygląda jak z bajki.', 'A king had it built high on a hill.', 'Kazał go zbudować król, wysoko na wzgórzu.'],
      ['gate', 'Brandenburg Gate', 'Brandenburg Gate', 'Brama Brandenburska', 'This big gate stands in Berlin, the capital city.', 'Ta wielka brama stoi w Berlinie, stolicy Niemiec.', 'On top there is a chariot with four horses.', 'Na górze jest rydwan z czterema końmi.'],
      ['forest', 'Black Forest', 'The Black Forest', 'Schwarzwald', 'The Black Forest is full of tall dark trees.', 'Schwarzwald to las pełen wysokich, ciemnych drzew.', 'It is famous for its cuckoo clocks.', 'Słynie z zegarów z kukułką.'],
      ['hamburg', 'Speicherstadt', 'Hamburg warehouses', 'Magazyny w Hamburgu', 'These old brick warehouses stand in the water.', 'Te stare ceglane magazyny stoją w wodzie.', 'They were built to store coffee, tea and spices.', 'Trzymano w nich kawę, herbatę i przyprawy.'],
    ],
    animals: [
      ['boar', 'Wild boar', 'Wild boar', 'Dzik', 'Wild boars dig in the ground with their snouts.', 'Dziki ryją w ziemi ryjem.', 'Their babies have stripes.', 'Małe dziki mają paski.'],
      ['dachshund', 'Dachshund', 'Dachshund', 'Jamnik', 'This long dog with short legs comes from Germany.', 'Ten długi pies na krótkich łapkach pochodzi z Niemiec.', 'It was bred to go down badger holes.', 'Wyhodowano go, żeby wchodził do nor borsuków.'],
      ['woodpecker', 'Great spotted woodpecker', 'Woodpecker', 'Dzięcioł', 'The woodpecker drums on trees with its beak.', 'Dzięcioł stuka dziobem w drzewa.', 'It drums to say: this is my tree!', 'Stuka, żeby powiedzieć: to moje drzewo!'],
      ['marmot', 'Alpine marmot', 'Marmot', 'Świstak', 'Marmots live high up in the Alps.', 'Świstaki mieszkają wysoko w Alpach.', 'They whistle to warn their family.', 'Gwiżdżą, żeby ostrzec rodzinę.'],
    ],
    food: [
      ['pretzel', 'Pretzel', 'Pretzel', 'Precel', 'A pretzel is bread tied in a knot.', 'Precel to chlebek zawiązany w supełek.', 'It often has big grains of salt on top.', 'Często jest posypany grubą solą.'],
      ['sausage', 'Bratwurst', 'Bratwurst', 'Kiełbaska bratwurst', 'Germany has many kinds of sausage.', 'W Niemczech jest wiele rodzajów kiełbasek.', 'People eat them in a roll with mustard.', 'Je się je w bułce z musztardą.'],
      ['cake', 'Black Forest gateau', 'Black Forest cake', 'Tort szwarcwaldzki', 'Chocolate cake with cherries and cream.', 'Czekoladowy tort z wiśniami i bitą śmietaną.', 'It is covered in chocolate curls.', 'Posypany jest wiórkami czekolady.'],
      ['gingerbread', 'Lebkuchen', 'Gingerbread', 'Pierniki', 'Gingerbread smells of honey and spices.', 'Pierniki pachną miodem i przyprawami.', 'Some are shaped like hearts.', 'Niektóre mają kształt serca.'],
    ],
    music: [
      ['alphorn', 'Alphorn', 'Alphorn', 'Róg alpejski', 'An alphorn is longer than a grown-up is tall.', 'Róg alpejski jest dłuższy niż dorosły człowiek.', 'You can hear it from far away in the mountains.', 'W górach słychać go z bardzo daleka.'],
      ['zither', 'Zither', 'Zither', 'Cytra', 'A zither lies flat and has many strings.', 'Cytra leży płasko i ma wiele strun.', 'The player plucks the strings with both hands.', 'Muzyk szarpie struny obiema rękami.'],
      ['organ', 'Pipe organ', 'Pipe organ', 'Organy', 'An organ has hundreds of pipes.', 'Organy mają setki piszczałek.', 'The player uses hands and feet.', 'Organista gra rękami i nogami.'],
    ],
    fun: [
      ['market', 'Christmas market', 'Christmas market', 'Jarmark bożonarodzeniowy', 'Before Christmas the squares fill with little stalls and lights.', 'Przed świętami na placach stają małe stragany i lśnią światełka.', 'You can buy toys, decorations and sweets.', 'Można tam kupić zabawki, ozdoby i słodycze.'],
      ['lantern', "Saint Martin's Day", 'Lantern parade', 'Pochód z lampionami', 'In November children walk through the dark with lanterns.', 'W listopadzie dzieci idą po ciemku z lampionami.', 'They sing songs as they walk.', 'Po drodze śpiewają piosenki.'],
      ['dress', 'Dirndl', 'Dirndl', 'Dirndl', 'This dress with an apron is worn at festivals in the south.', 'Tę sukienkę z fartuszkiem nosi się na festynach na południu.', 'Men often wear leather shorts.', 'Mężczyźni często noszą skórzane spodenki.'],
    ],
    kids: [['school', 'Schultüte', 'School cone', 'Tyta', 'On the first day of school children get a big paper cone.', 'Pierwszego dnia szkoły dzieci dostają wielki papierowy rożek.', 'It is full of sweets and little presents.', 'Jest pełen słodyczy i drobnych prezentów.']],
  },
  { id: 'it', en: 'Italy', pl: 'Włochy', hello: ['Ciao!', 'Grazie!'], lang: ['Italian', 'po włosku'], code: 'it-IT',
    places: [
      ['colosseum', 'Colosseum', 'Colosseum', 'Koloseum', 'The Colosseum in Rome is almost two thousand years old.', 'Koloseum w Rzymie ma prawie dwa tysiące lat.', 'It had seats for about fifty thousand people.', 'Mieściło około pięćdziesięciu tysięcy ludzi.'],
      ['venice', 'Grand Canal (Venice)', 'Venice', 'Wenecja', 'In Venice the streets are made of water.', 'W Wenecji zamiast ulic są kanały.', 'People travel by boat instead of by car.', 'Ludzie pływają łodziami, a nie jeżdżą autami.'],
      ['pisa', 'Leaning Tower of Pisa', 'Leaning Tower of Pisa', 'Krzywa Wieża w Pizie', 'This tower leans to one side.', 'Ta wieża przechyla się na bok.', 'It leans because the ground under it is soft.', 'Przechyla się, bo stoi na miękkiej ziemi.'],
      ['etna', 'Mount Etna', 'Mount Etna', 'Etna', 'Etna is a volcano, and it still erupts.', 'Etna to wulkan, który wciąż wybucha.', 'It is on the island of Sicily.', 'Leży na wyspie Sycylii.'],
    ],
    animals: [
      ['ibex', 'Alpine ibex', 'Ibex', 'Koziorożec', 'The ibex climbs very steep rocks.', 'Koziorożec wspina się po bardzo stromych skałach.', 'The male has long curved horns.', 'Samiec ma długie, zakrzywione rogi.'],
      ['dolphin', 'Common bottlenose dolphin', 'Dolphin', 'Delfin', 'Dolphins swim in the warm sea around Italy.', 'Delfiny pływają w ciepłym morzu wokół Włoch.', 'They talk with clicks and whistles.', 'Porozumiewają się klikaniem i gwizdami.'],
      ['porcupine', 'Crested porcupine', 'Porcupine', 'Jeżozwierz', 'A porcupine has long black and white quills.', 'Jeżozwierz ma długie czarno-białe kolce.', 'It rattles them to scare others away.', 'Grzechocze nimi, żeby odstraszyć innych.'],
      ['gecko', 'Italian wall lizard', 'Wall lizard', 'Jaszczurka murowa', 'This little lizard loves warm sunny walls.', 'Ta mała jaszczurka uwielbia ciepłe, słoneczne murki.', 'If its tail comes off, it grows a new one.', 'Gdy straci ogonek, odrośnie jej nowy.'],
    ],
    food: [
      ['pizza', 'Pizza Margherita', 'Pizza', 'Pizza', 'This pizza has tomato, cheese and basil.', 'Na tej pizzy są pomidory, ser i bazylia.', 'It is red, white and green, like the Italian flag.', 'Jest czerwona, biała i zielona, jak flaga Włoch.'],
      ['spaghetti', 'Spaghetti', 'Spaghetti', 'Spaghetti', 'Spaghetti is long thin pasta.', 'Spaghetti to długi, cienki makaron.', 'Twirl it round your fork!', 'Zakręć nim na widelcu!'],
      ['gelato', 'Gelato', 'Gelato', 'Gelato', 'Gelato is soft Italian ice cream.', 'Gelato to miękkie włoskie lody.', 'What flavour would you choose?', 'Jaki smak wybierasz?'],
      ['lasagne', 'Lasagna', 'Lasagne', 'Lazania', 'Lasagne is made in layers, like a cake.', 'Lazania ma warstwy, jak tort.', 'It has flat pasta, sauce and cheese.', 'Jest w niej płaski makaron, sos i ser.'],
    ],
    music: [
      ['mandolin', 'Mandolin', 'Mandolin', 'Mandolina', 'The mandolin has pairs of strings.', 'Mandolina ma podwójne struny.', 'You pluck them quickly with a little plectrum.', 'Szarpie się je szybko małą kostką.'],
      ['tambourine', 'Tarantella', 'Tambourine', 'Tamburyn', 'People play the tambourine for a fast dance called the tarantella.', 'Na tamburynie gra się do szybkiego tańca, tarantelli.', 'You hit it, shake it and spin!', 'Uderzasz, potrząsasz i wirujesz!'],
      ['violin', 'Stradivarius', 'Stradivarius violin', 'Skrzypce Stradivariusa', 'Antonio Stradivari made these violins more than three hundred years ago.', 'Te skrzypce zrobił ponad trzysta lat temu Antonio Stradivari.', 'Great musicians still play them today.', 'Wielcy muzycy grają na nich do dziś.'],
    ],
    fun: [
      ['carnival', 'Carnival of Venice', 'Carnival of Venice', 'Karnawał w Wenecji', 'At the carnival people wear beautiful masks.', 'W karnawale ludzie noszą piękne maski.', 'With a mask on, nobody knows who you are.', 'Za maską nikt cię nie pozna.'],
      ['palio', 'Palio di Siena', 'Palio di Siena', 'Palio w Sienie', 'In Siena horses race round the town square.', 'W Sienie konie ścigają się wokół rynku.', 'Each part of the town has its own horse and colours.', 'Każda dzielnica ma swojego konia i swoje barwy.'],
      ['flags', 'Palio di Siena', 'Flag throwers', 'Rzucanie flagami', 'Flag throwers toss flags high into the air.', 'Chorążowie wyrzucają flagi wysoko w powietrze.', 'Then they catch them again.', 'A potem znów je łapią.'],
    ],
    kids: [['football', 'Street football', 'Football', 'Piłka nożna', 'Children play football in squares and streets.', 'Dzieci grają w piłkę na placach i ulicach.', 'The Italian team wears blue.', 'Włoska drużyna gra na niebiesko.']],
  },
];
