/* Encykleokadia: the picture tabs that are not about one country. Animals, food, music and places are gathered from the
   countries; these seven have pictures of their own. Polish to be checked by Marta before the family voices are made. */
import type { Topic } from './types';

export const TOPICS: Topic[] = [
  { id: 'sp', en: 'Space', pl: 'Kosmos', items: [
    ['sun', 'Sun', 'The Sun', 'Słońce', 'The Sun is a star, a giant ball of hot glowing gas.', 'Słońce to gwiazda, olbrzymia kula gorącego, świecącego gazu.', 'Never look straight at it, not even with sunglasses.', 'Nigdy nie patrz prosto na nie, nawet w okularach.'],
    ['moon', 'Moon', 'The Moon', 'Księżyc', 'The Moon travels round the Earth.', 'Księżyc krąży wokół Ziemi.', 'Twelve people have walked on it.', 'Chodziło po nim dwunastu ludzi.'],
    ['saturn', 'Saturn', 'Saturn', 'Saturn', 'Saturn has wide bright rings.', 'Saturn ma szerokie, jasne pierścienie.', 'The rings are made of ice and rock.', 'Pierścienie są z lodu i skał.'],
    ['jupiter', 'Jupiter', 'Jupiter', 'Jowisz', 'Jupiter is the biggest planet.', 'Jowisz to największa planeta.', 'Its red spot is a storm bigger than the Earth.', 'Jego czerwona plama to burza większa od Ziemi.'],
    ['station', 'International Space Station', 'Space station', 'Stacja kosmiczna', 'Astronauts live and work here, high above the Earth.', 'Tu, wysoko nad Ziemią, mieszkają i pracują astronauci.', 'It goes round the Earth about sixteen times a day.', 'Okrąża Ziemię około szesnastu razy na dobę.'],
    ['milky', 'Milky Way', 'The Milky Way', 'Droga Mleczna', 'The Milky Way is our galaxy, with billions of stars.', 'Droga Mleczna to nasza galaktyka. Ma miliardy gwiazd.', 'On a dark night it looks like a pale path in the sky.', 'W ciemną noc wygląda jak jasna ścieżka na niebie.'],
  ] },
  { id: 'oc', en: 'Oceans', pl: 'Oceany', items: [
    ['whale', 'Humpback whale', 'Humpback whale', 'Humbak', 'This giant whale can jump out of the water.', 'Ten olbrzymi wieloryb potrafi wyskoczyć z wody.', 'Humpback whales sing long songs.', 'Humbaki śpiewają długie pieśni.'],
    ['octopus', 'Common octopus', 'Octopus', 'Ośmiornica', 'An octopus has eight arms and three hearts.', 'Ośmiornica ma osiem ramion i trzy serca.', 'It changes colour to hide.', 'Zmienia kolor, żeby się ukryć.'],
    ['shark', 'Whale shark', 'Whale shark', 'Rekin wielorybi', 'The whale shark is the biggest fish in the world.', 'Rekin wielorybi to największa ryba na świecie.', 'It eats some of the tiniest things in the sea.', 'Je jedne z najmniejszych stworzeń w morzu.'],
    ['clown', 'Ocellaris clownfish', 'Clownfish', 'Błazenek', 'The clownfish lives in a stinging sea anemone.', 'Błazenek mieszka w parzącym ukwiale.', 'The anemone keeps it safe.', 'Ukwiał go chroni.'],
    ['seahorse', 'Seahorse', 'Seahorse', 'Konik morski', 'The seahorse is a fish that swims standing up.', 'Konik morski to ryba, która pływa pionowo.', 'The daddy carries the babies in his pouch.', 'To tata nosi maluchy w torbie.'],
    ['jelly', 'Aurelia aurita', 'Jellyfish', 'Meduza', 'A jellyfish has no bones and no brain.', 'Meduza nie ma kości ani mózgu.', 'It is made mostly of water.', 'Składa się głównie z wody.'],
  ] },
  { id: 'di', en: 'Dinosaurs', pl: 'Dinozaury', items: [
    ['trex', 'Tyrannosaurus', 'Tyrannosaurus', 'Tyranozaur', 'Tyrannosaurus had huge teeth and tiny arms.', 'Tyranozaur miał ogromne zęby i malutkie ręce.', 'One tooth was as long as a banana.', 'Jeden ząb był długi jak banan.'],
    ['tricer', 'Triceratops', 'Triceratops', 'Triceratops', 'Triceratops had three horns on its head.', 'Triceratops miał na głowie trzy rogi.', 'It ate plants.', 'Jadł rośliny.'],
    ['brachi', 'Giraffatitan', 'Giraffatitan', 'Żyrafatytan', 'This dinosaur had a neck like a giraffe.', 'Ten dinozaur miał szyję jak żyrafa.', 'It was taller than a house.', 'Był wyższy niż dom.'],
    ['stego', 'Stegosaurus', 'Stegosaurus', 'Stegozaur', 'Stegosaurus had big plates along its back.', 'Stegozaur miał na grzbiecie duże płyty.', 'It had sharp spikes on its tail.', 'Na ogonie miał ostre kolce.'],
    ['ammonite', 'Ammonoidea', 'Ammonite', 'Amonit', 'Ammonites swam in the sea when dinosaurs lived.', 'Amonity pływały w morzu w czasach dinozaurów.', 'Now we find their shells in stone.', 'Dziś znajdujemy ich muszle w kamieniu.'],
    ['foot', 'Fossil track', 'Dinosaur footprint', 'Ślad dinozaura', 'A dinosaur stepped in mud, and the mud turned to stone.', 'Dinozaur stanął w błocie, a błoto zmieniło się w kamień.', 'Footprints show us how dinosaurs walked.', 'Ślady pokazują nam, jak chodziły dinozaury.'],
  ] },
  { id: 'bu', en: 'Bugs', pl: 'Robaczki', items: [
    ['bee', 'Western honey bee', 'Honey bee', 'Pszczoła miodna', 'Honey bees make honey from the nectar of flowers.', 'Pszczoły robią miód z nektaru kwiatów.', 'They dance to show the others where the flowers are.', 'Tańczą, żeby pokazać innym, gdzie są kwiaty.'],
    ['ladybird', 'Coccinella septempunctata', 'Ladybird', 'Biedronka', 'This ladybird has seven black spots.', 'Ta biedronka ma siedem czarnych kropek.', 'It eats tiny insects called aphids.', 'Zjada maleńkie owady, czyli mszyce.'],
    ['ant', 'Leafcutter ant', 'Leafcutter ant', 'Mrówka grzybiarka', 'Leafcutter ants carry pieces of leaves to their nest.', 'Te mrówki noszą kawałki liści do mrowiska.', 'They use the leaves to grow their own food.', 'Na liściach hodują swoje jedzenie.'],
    ['peacock', 'Aglais io', 'Peacock butterfly', 'Rusałka pawik', 'The spots on its wings look like big eyes.', 'Plamy na jego skrzydłach wyglądają jak wielkie oczy.', 'They can frighten hungry birds away.', 'Potrafią odstraszyć głodne ptaki.'],
    ['dragonfly', 'Dragonfly', 'Dragonfly', 'Ważka', 'A dragonfly can stay still in the air.', 'Ważka potrafi zawisnąć w powietrzu.', 'Its babies live under the water.', 'Jej młode mieszkają pod wodą.'],
    ['cricket', 'Cricket (insect)', 'Cricket', 'Świerszcz', 'A cricket sings by rubbing its wings together.', 'Świerszcz gra, pocierając skrzydłami.', 'Its ears are on its legs.', 'Uszy ma na nogach.'],
    ['spider', 'Araneus diadematus', 'Garden spider', 'Pająk krzyżak', 'A spider has eight legs, so it is not an insect.', 'Pająk ma osiem nóg, więc nie jest owadem.', 'It makes a web to catch its food.', 'Robi sieć, żeby złapać jedzenie.'],
    ['firefly', 'Firefly', 'Firefly', 'Świetlik', 'Fireflies make their own light.', 'Świetliki same wytwarzają światło.', 'They flash to find each other in the dark.', 'Błyskają, żeby odnaleźć się w ciemności.'],
  ] },
  { id: 'am', en: 'The Amazon', pl: 'Amazonia', items: [
    ['river', 'Amazon River', 'The Amazon River', 'Rzeka Amazonka', 'The Amazon carries more water than any other river.', 'Amazonka niesie więcej wody niż każda inna rzeka.', 'It flows all the way to the Atlantic Ocean.', 'Płynie aż do Oceanu Atlantyckiego.'],
    ['howler', 'Howler monkey', 'Howler monkey', 'Wyjec', 'Howler monkeys are some of the loudest animals on land.', 'Wyjce to jedne z najgłośniejszych zwierząt na lądzie.', 'You can hear them from far away in the forest.', 'W lesie słychać je z bardzo daleka.'],
    ['macaw', 'Scarlet macaw', 'Scarlet macaw', 'Ara żółtoskrzydła', 'This big parrot is red, yellow and blue.', 'Ta duża papuga jest czerwona, żółta i niebieska.', 'Its strong beak can crack hard nuts.', 'Mocnym dziobem rozłupuje twarde orzechy.'],
    ['dolphin', 'Amazon river dolphin', 'Pink river dolphin', 'Różowy delfin rzeczny', 'This dolphin lives in a river, not in the sea.', 'Ten delfin mieszka w rzece, a nie w morzu.', 'Some of them turn pink when they grow up.', 'Niektóre robią się różowe, gdy dorosną.'],
    ['frog', 'Dyeing poison dart frog', 'Poison dart frog', 'Drzewołaz', 'This little frog is blue, yellow and black.', 'Ta mała żaba jest niebieska, żółta i czarna.', 'Its bright colours say: do not touch me!', 'Jaskrawe kolory mówią: nie dotykaj mnie!'],
    ['morpho', 'Morpho menelaus', 'Blue morpho butterfly', 'Niebieski motyl morfo', 'This butterfly has shiny blue wings.', 'Ten motyl ma lśniące niebieskie skrzydła.', 'Underneath they are brown, so it can hide.', 'Od spodu są brązowe, więc umie się ukryć.'],
    ['anaconda', 'Green anaconda', 'Green anaconda', 'Anakonda zielona', 'The anaconda is one of the biggest snakes in the world.', 'Anakonda to jeden z największych węży na świecie.', 'It swims very well.', 'Świetnie pływa.'],
    ['lily', 'Victoria amazonica', 'Giant water lily', 'Wiktoria królewska', 'Its round leaves are wider than you are tall.', 'Jej okrągłe liście są szersze, niż ty masz wzrostu.', 'The flower opens white, and turns pink the next night.', 'Kwiat jest najpierw biały, a następnej nocy różowieje.'],
  ] },
  { id: 'we', en: 'Weather', pl: 'Pogoda', items: [
    ['rainbow', 'Rainbow', 'Rainbow', 'Tęcza', 'A rainbow appears when the sun shines through raindrops.', 'Tęcza pojawia się, gdy słońce świeci przez krople deszczu.', 'Stand with the sun behind you to see it.', 'Żeby ją zobaczyć, stań tyłem do słońca.'],
    ['lightning', 'Lightning', 'Lightning', 'Błyskawica', 'Lightning is a giant spark in the sky.', 'Błyskawica to olbrzymia iskra na niebie.', 'Thunder is the sound that it makes.', 'Grzmot to dźwięk, który przy tym powstaje.'],
    ['snow', 'Snowflake', 'Snowflake', 'Płatek śniegu', 'Snowflakes often have six arms.', 'Płatki śniegu często mają sześć ramion.', 'They are made of tiny ice crystals.', 'Są zrobione z maleńkich kryształków lodu.'],
    ['clouds', 'Cumulus cloud', 'Clouds', 'Chmury', 'Clouds are made of tiny drops of water.', 'Chmury składają się z maleńkich kropelek wody.', 'These fluffy ones are called cumulus.', 'Te puszyste nazywają się cumulusy.'],
    ['fog', 'Fog', 'Fog', 'Mgła', 'Fog is a cloud that touches the ground.', 'Mgła to chmura, która dotyka ziemi.', 'It is hard to see far in fog.', 'We mgle niewiele widać.'],
    ['tornado', 'Tornado', 'Tornado', 'Tornado', 'A tornado is a spinning column of wind.', 'Tornado to wirujący słup wiatru.', 'Scientists watch the sky to warn people in time.', 'Naukowcy obserwują niebo, żeby w porę ostrzec ludzi.'],
  ] },
  { id: 'bo', en: 'My body', pl: 'Moje ciało', items: [
    ['skeleton', 'Human skeleton', 'Skeleton', 'Szkielet', 'Bones hold up your body.', 'Kości podtrzymują twoje ciało.', 'A grown-up has two hundred and six bones.', 'Dorosły człowiek ma dwieście sześć kości.'],
    ['xray', 'Projectional radiography', 'X-ray', 'Zdjęcie rentgenowskie', 'An X-ray shows the bones inside your hand.', 'Rentgen pokazuje kości w środku dłoni.', 'It helps doctors to see if a bone is broken.', 'Pomaga lekarzom sprawdzić, czy kość jest złamana.'],
    ['eye', 'Human eye', 'Eye', 'Oko', 'The black dot in your eye lets the light in.', 'Czarna kropka w oku wpuszcza światło.', 'In the dark it gets bigger.', 'W ciemności robi się większa.'],
    ['ear', 'Ear', 'Ear', 'Ucho', 'Your ears catch sounds.', 'Uszy łapią dźwięki.', 'They also help you to keep your balance.', 'Pomagają też utrzymać równowagę.'],
    ['teeth', 'Deciduous teeth', 'Milk teeth', 'Mleczne zęby', 'Children have twenty milk teeth.', 'Dzieci mają dwadzieścia mlecznych zębów.', 'Later they fall out, and big teeth grow.', 'Potem wypadają i wyrastają stałe.'],
    ['finger', 'Fingerprint', 'Fingerprint', 'Odcisk palca', 'Nobody else has the same fingerprints as you.', 'Nikt inny nie ma takich odcisków palców jak ty.', 'Look at your fingertip: can you see the little lines?', 'Spójrz na opuszek palca. Widzisz małe linie?'],
  ] },
];
