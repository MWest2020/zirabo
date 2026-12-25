// Raadsel's riddles: our own stories, NL and EN. Every riddle here was written
// for Cortibo; none is copied or retold from a published collection.
// Kinds: "missing" (what was forgotten), "contradiction" (which detail cannot
// be true), "liar" (who is lying), "why" (how can this be true).
// Levels 1 (easy), 2 (medium), 3 (hard). "key" is the 0-based index of the
// story sentence that gives the answer away. nl.answer === en.answer, and the
// options are in the same order in both languages.
export const RAADSELS = [
  {
    "id": "r001",
    "kind": "missing",
    "level": 1,
    "key": 4,
    "nl": {
      "title": "Roeien op het meer",
      "story": [
        "Joost en Mila huren een roeibootje voor een middag op het meer.",
        "Ze nemen zwemvesten, broodjes en een fles water mee.",
        "Mila pakt de riemen en Joost gaat achterin zitten.",
        "Ze roeien vijf minuten zo hard als ze kunnen.",
        "Het touw aan de voorkant van de boot staat strak, en de steiger is geen meter verder."
      ],
      "question": "Wat zijn ze vergeten?",
      "options": [
        "Hun zwemvesten aantrekken",
        "De boot losmaken van de steiger",
        "De riemen goed vastzetten",
        "Op de wind letten"
      ],
      "answer": 1,
      "explain": "Het strakke touw aan de voorkant zegt het al: de boot ligt nog vast aan de steiger. Hoe hard ze ook roeien, ze komen niet weg."
    },
    "en": {
      "title": "Rowing on the lake",
      "story": [
        "Joost and Mila rent a little rowing boat for an afternoon on the lake.",
        "They bring life jackets, sandwiches and a bottle of water.",
        "Mila takes the oars and Joost sits at the back.",
        "They row as hard as they can for five minutes.",
        "The rope at the front of the boat is pulled tight, and the jetty is not a metre further away."
      ],
      "question": "What did they forget?",
      "options": [
        "To put on their life jackets",
        "To untie the boat from the jetty",
        "To fix the oars in place",
        "To check the wind"
      ],
      "answer": 1,
      "explain": "The tight rope at the front gives it away: the boat is still tied to the jetty. However hard they row, they are going nowhere."
    }
  },
  {
    "id": "r002",
    "kind": "contradiction",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Limonade in de zon",
      "story": [
        "Het is een warme middag en Fleur zit op het balkon.",
        "Ze schenkt een groot glas limonade in.",
        "Ze laat er vier ijsblokjes in vallen.",
        "De blokjes zakken meteen naar de bodem en blijven daar liggen.",
        "Na een kwartier is alles gesmolten en het glas leeg."
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "Het is een warme middag",
        "Na een kwartier is het glas leeg",
        "Het ijs smelt binnen een kwartier",
        "De blokjes zakken naar de bodem"
      ],
      "answer": 3,
      "explain": "IJs is lichter dan water en blijft drijven, ook in limonade. Blokjes die naar de bodem zakken en daar blijven liggen, kunnen dus niet."
    },
    "en": {
      "title": "Lemonade in the sun",
      "story": [
        "It is a warm afternoon and Fleur sits on the balcony.",
        "She pours herself a tall glass of lemonade.",
        "She drops in four ice cubes.",
        "The cubes sink straight to the bottom and stay there.",
        "After a quarter of an hour everything has melted and the glass is empty."
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "It is a warm afternoon",
        "The glass is empty after fifteen minutes",
        "The ice melts within fifteen minutes",
        "The cubes sink to the bottom"
      ],
      "answer": 3,
      "explain": "Ice is lighter than water and floats, in lemonade too. Cubes that sink and stay at the bottom are impossible."
    }
  },
  {
    "id": "r003",
    "kind": "liar",
    "level": 1,
    "key": 0,
    "nl": {
      "title": "De gebroken vaas",
      "story": [
        "Op zondagmiddag valt in de hele straat drie uur lang de stroom uit.",
        "Als Ingrid thuiskomt, ligt haar vaas in scherven op de vloer.",
        "Huisgenoot Bas zegt: ‘Ik lag boven te slapen en heb niks gehoord.’",
        "Wim zegt: ‘Ik zat de hele middag voor de tv, dus ik heb niks gemerkt.’",
        "Lot zegt: ‘Ik was de hele middag bij mijn moeder.’",
        "Joy zegt: ‘Ik was aan het hardlopen in het park.’"
      ],
      "question": "Wie liegt er?",
      "options": [
        "Wim",
        "Bas",
        "Lot",
        "Joy"
      ],
      "answer": 0,
      "explain": "Die middag was er drie uur lang geen stroom in de straat. Wim kan dus niet de hele middag tv hebben gekeken."
    },
    "en": {
      "title": "The broken vase",
      "story": [
        "On Sunday afternoon the power goes off in the whole street for three hours.",
        "When Ingrid gets home, her vase lies in pieces on the floor.",
        "Her housemate Bas says: ‘I was asleep upstairs and heard nothing.’",
        "Wim says: ‘I was watching the television all afternoon, so I didn’t notice a thing.’",
        "Lot says: ‘I was at my mother’s all afternoon.’",
        "Joy says: ‘I was out running in the park.’"
      ],
      "question": "Who is lying?",
      "options": [
        "Wim",
        "Bas",
        "Lot",
        "Joy"
      ],
      "answer": 0,
      "explain": "That afternoon the street had no power for three hours. Wim cannot have watched the television all afternoon."
    }
  },
  {
    "id": "r004",
    "kind": "why",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Lezen in het donker",
      "story": [
        "Femke woont alleen en komt elke avond in bed een hoofdstuk verder in haar boek.",
        "Het is een nieuw boek dat ze nog nooit gelezen heeft.",
        "Ze slaat nooit een bladzijde om en veegt nooit over een scherm.",
        "Haar ogen zijn dicht en haar handen liggen onder het dekbed.",
        "Toch weet ze de volgende ochtend precies wat er gebeurd is."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Ze leest op een e-reader",
        "Haar partner leest voor",
        "Ze luistert naar een luisterboek",
        "Ze kent het boek uit haar hoofd"
      ],
      "answer": 2,
      "explain": "Met haar ogen dicht en haar handen onder het dekbed kan ze niet lezen of vegen. Ze woont alleen, dus niemand leest voor: ze luistert naar een luisterboek."
    },
    "en": {
      "title": "Reading in the dark",
      "story": [
        "Femke lives alone and gets through a chapter of her book in bed every evening.",
        "It is a new book that she has never read before.",
        "She never turns a page and never swipes a screen.",
        "Her eyes are closed and her hands are under the duvet.",
        "Yet the next morning she knows exactly what happened."
      ],
      "question": "How can this be?",
      "options": [
        "She reads on an e-reader",
        "Her partner reads to her",
        "She listens to an audiobook",
        "She knows the book by heart"
      ],
      "answer": 2,
      "explain": "With her eyes closed and her hands under the duvet, she cannot read or swipe. She lives alone, so nobody reads to her: she is listening to an audiobook."
    }
  },
  {
    "id": "r005",
    "kind": "missing",
    "level": 1,
    "key": 4,
    "nl": {
      "title": "Een pakje voor oma",
      "story": [
        "Ruben koopt een mooie sjaal voor de verjaardag van zijn oma.",
        "Hij vouwt een doos, plakt hem stevig dicht en schrijft het adres erop.",
        "Op het postkantoor betaalt hij de verzendkosten.",
        "Twee dagen later belt oma: ‘Wat een prachtige doos, jongen.’",
        "‘Maar waarom zat er alleen vulpapier in?’"
      ],
      "question": "Wat is Ruben vergeten?",
      "options": [
        "Een postzegel",
        "Het adres",
        "De sjaal zelf",
        "Plakband"
      ],
      "answer": 2,
      "explain": "De doos kwam aan, dus adres en porto waren in orde. Maar oma vond alleen vulpapier: de sjaal zat er niet in."
    },
    "en": {
      "title": "A parcel for Gran",
      "story": [
        "Ruben buys a lovely scarf for his gran’s birthday.",
        "He folds a box, tapes it firmly shut and writes the address on it.",
        "At the post office he pays the postage.",
        "Two days later Gran rings: ‘What a beautiful box, dear.’",
        "‘But why was there only packing paper inside?’"
      ],
      "question": "What did Ruben forget?",
      "options": [
        "A stamp",
        "The address",
        "The scarf itself",
        "Tape"
      ],
      "answer": 2,
      "explain": "The box arrived, so the address and postage were fine. But Gran found only packing paper: the scarf was never put in."
    }
  },
  {
    "id": "r006",
    "kind": "contradiction",
    "level": 1,
    "key": 2,
    "nl": {
      "title": "Familiefoto",
      "story": [
        "Lieke laat een foto van haar familie zien.",
        "‘Dit is mijn tweelingbroer Sem,’ zegt ze.",
        "‘Hij is twee jaar ouder dan ik, dus hij mocht altijd langer opblijven.’",
        "‘En dit is ons kleine zusje, zij is pas zeven.’"
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "Een tweeling die twee jaar scheelt",
        "Een zusje van zeven",
        "Langer mogen opblijven",
        "Een foto van de familie"
      ],
      "answer": 0,
      "explain": "Een tweeling wordt vlak na elkaar geboren en scheelt geen twee jaar. ‘Twee jaar ouder’ kan dus niet kloppen."
    },
    "en": {
      "title": "Family photo",
      "story": [
        "Lieke shows a photo of her family.",
        "‘This is my twin brother Sem,’ she says.",
        "‘He’s two years older than me, so he was always allowed to stay up later.’",
        "‘And this is our little sister, she’s only seven.’"
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "Twins two years apart",
        "A little sister aged seven",
        "Being allowed to stay up later",
        "A photo of the family"
      ],
      "answer": 0,
      "explain": "Twins are born moments apart, not two years. ‘Two years older’ cannot be right."
    }
  },
  {
    "id": "r007",
    "kind": "liar",
    "level": 1,
    "key": 0,
    "nl": {
      "title": "Een natte zaterdag",
      "story": [
        "Op zaterdag regent het van de vroege ochtend tot laat in de avond.",
        "Op maandag vertellen vier collega’s wat ze dat weekend deden.",
        "Anouk: ‘Ik heb zaterdag de hele dag puzzels gemaakt.’",
        "Ben: ‘Ik ben zaterdag naar het zwembad geweest.’",
        "Dirk: ‘Ik heb zaterdag mijn keuken geverfd.’",
        "Cas: ‘Ik heb zaterdagmiddag uren in het park in de zon gelegen.’"
      ],
      "question": "Wie liegt er?",
      "options": [
        "Anouk",
        "Ben",
        "Dirk",
        "Cas"
      ],
      "answer": 3,
      "explain": "Het regende zaterdag de hele dag. In de zon liggen in het park kan dus niet: Cas liegt."
    },
    "en": {
      "title": "A wet Saturday",
      "story": [
        "On Saturday it rains from early morning until late at night.",
        "On Monday, four colleagues say what they did that weekend.",
        "Anouk: ‘I did puzzles all day on Saturday.’",
        "Ben: ‘I went to the swimming pool on Saturday.’",
        "Dirk: ‘I painted my kitchen on Saturday.’",
        "Cas: ‘I lay in the sun in the park for hours on Saturday afternoon.’"
      ],
      "question": "Who is lying?",
      "options": [
        "Anouk",
        "Ben",
        "Dirk",
        "Cas"
      ],
      "answer": 3,
      "explain": "It rained all day on Saturday. Lying in the sun in the park is impossible: Cas is lying."
    }
  },
  {
    "id": "r008",
    "kind": "why",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Weinig verjaardagen",
      "story": [
        "Noor is geboren in het jaar 2000.",
        "Dit jaar is ze 26 geworden.",
        "Toch heeft ze haar verjaardag pas zes keer op de echte datum gevierd.",
        "Haar geboortedag staat de meeste jaren niet eens op de kalender."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Ze was vaak op reis",
        "Ze is jarig op 29 februari",
        "Ze viert het altijd later",
        "Haar ouders vergaten het"
      ],
      "answer": 1,
      "explain": "Noor is jarig op 29 februari, en die dag bestaat alleen in schrikkeljaren. Na 2000 waren dat 2004, 2008, 2012, 2016, 2020 en 2024: zes keer."
    },
    "en": {
      "title": "Few birthdays",
      "story": [
        "Noor was born in the year 2000.",
        "This year she turned 26.",
        "Yet she has celebrated her birthday on the actual date only six times.",
        "In most years, her birthday is not even on the calendar."
      ],
      "question": "How can this be?",
      "options": [
        "She was often travelling",
        "Her birthday is 29 February",
        "She always celebrates late",
        "Her parents kept forgetting"
      ],
      "answer": 1,
      "explain": "Noor was born on 29 February, a day that only exists in leap years. Since 2000 those were 2004, 2008, 2012, 2016, 2020 and 2024: six times."
    }
  },
  {
    "id": "r009",
    "kind": "missing",
    "level": 1,
    "key": 1,
    "nl": {
      "title": "Plat brood",
      "story": [
        "Mees wil voor het eerst zelf brood bakken.",
        "Hij mengt bloem, water, zout en een scheutje olie.",
        "Hij kneedt het deeg tien minuten en zet de kom naast de warme kachel.",
        "Na twee uur is het deeg nog precies even groot."
      ],
      "question": "Wat is Mees vergeten?",
      "options": [
        "Gist",
        "Meer zout",
        "Een warme plek",
        "Langer kneden"
      ],
      "answer": 0,
      "explain": "In het rijtje ingrediënten ontbreekt gist. Zonder gist rijst het deeg niet, hoe warm het ook staat."
    },
    "en": {
      "title": "Flat bread",
      "story": [
        "Mees wants to bake his own bread for the first time.",
        "He mixes flour, water, salt and a splash of oil.",
        "He kneads the dough for ten minutes and puts the bowl next to the warm stove.",
        "Two hours later the dough is still exactly the same size."
      ],
      "question": "What did Mees forget?",
      "options": [
        "Yeast",
        "More salt",
        "A warm spot",
        "Longer kneading"
      ],
      "answer": 0,
      "explain": "The list of ingredients has no yeast. Without yeast the dough will not rise, however warm it is."
    }
  },
  {
    "id": "r010",
    "kind": "contradiction",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "De keukenklok",
      "story": [
        "Oom Hans heeft in zijn keuken een digitale klok met grote rode cijfers.",
        "Op een middag stoot de kat hem van de plank.",
        "De klok valt kapot op de tegels.",
        "‘Kijk,’ zegt Hans, ‘de wijzers zijn blijven staan op kwart over drie.’"
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "Een kat op de plank",
        "Een klok met rode cijfers",
        "Wijzers die blijven staan",
        "De klok die kapotvalt"
      ],
      "answer": 2,
      "explain": "Een digitale klok heeft cijfers, geen wijzers. Dat Hans de wijzers ziet stilstaan, kan dus niet."
    },
    "en": {
      "title": "The kitchen clock",
      "story": [
        "Uncle Hans has a digital clock with big red numbers in his kitchen.",
        "One afternoon the cat knocks it off the shelf.",
        "The clock smashes on the tiles.",
        "‘Look,’ says Hans, ‘the hands stopped at a quarter past three.’"
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "A cat on the shelf",
        "A clock with red numbers",
        "Hands that stopped",
        "The clock breaking"
      ],
      "answer": 2,
      "explain": "A digital clock has numbers, not hands. Hans cannot see its hands standing still."
    }
  },
  {
    "id": "r011",
    "kind": "liar",
    "level": 1,
    "key": 0,
    "nl": {
      "title": "De verdwenen taart",
      "story": [
        "Het kantoor van Vera heeft vier verdiepingen, meer niet.",
        "Om drie uur is de verjaardagstaart uit de keuken verdwenen.",
        "Kim zegt: ‘Ik zat toen in een overleg op de tweede verdieping.’",
        "Lars zegt: ‘Ik zat te bellen in de kantine.’",
        "Mo zegt: ‘Ik zat te werken op de vijfde verdieping.’",
        "Noa zegt: ‘Ik was even boodschappen doen.’"
      ],
      "question": "Wie liegt er?",
      "options": [
        "Kim",
        "Mo",
        "Lars",
        "Noa"
      ],
      "answer": 1,
      "explain": "Het gebouw heeft maar vier verdiepingen. Een vijfde verdieping bestaat niet, dus Mo liegt."
    },
    "en": {
      "title": "The missing cake",
      "story": [
        "Vera’s office building has four floors, no more.",
        "At three o’clock the birthday cake disappears from the kitchen.",
        "Kim says: ‘I was in a meeting on the second floor.’",
        "Lars says: ‘I was on the phone in the canteen.’",
        "Mo says: ‘I was working on the fifth floor.’",
        "Noa says: ‘I had popped out to the shops.’"
      ],
      "question": "Who is lying?",
      "options": [
        "Kim",
        "Mo",
        "Lars",
        "Noa"
      ],
      "answer": 1,
      "explain": "The building has only four floors. There is no fifth floor, so Mo is lying."
    }
  },
  {
    "id": "r012",
    "kind": "why",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Goedemorgen, mam",
      "story": [
        "Elke avond om elf uur gaat Inge naar bed.",
        "Precies dan piept haar telefoon: ‘Goedemorgen, mam!’",
        "Haar dochter Eva is niet in de war en werkt geen nachtdiensten.",
        "Eva woont sinds een jaar in Australië."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Eva maakt een grapje",
        "Eva stuurt het per ongeluk",
        "Eva’s telefoon loopt verkeerd",
        "Bij Eva is het dan ochtend"
      ],
      "answer": 3,
      "explain": "In Australië is het veel later op de dag dan bij ons. Als Inge om elf uur ’s avonds naar bed gaat, staat Eva daar net op."
    },
    "en": {
      "title": "Good morning, Mum",
      "story": [
        "Every night at eleven, Inge goes to bed.",
        "Right then her phone beeps: ‘Good morning, Mum!’",
        "Her daughter Eva is not confused and does not work nights.",
        "Eva moved to Australia a year ago."
      ],
      "question": "How can this be?",
      "options": [
        "Eva is joking",
        "Eva sends it by mistake",
        "Eva’s phone clock is wrong",
        "It is morning where Eva lives"
      ],
      "answer": 3,
      "explain": "Australia is many hours ahead of Europe. When Inge goes to bed at eleven at night, Eva is just getting up."
    }
  },
  {
    "id": "r013",
    "kind": "missing",
    "level": 1,
    "key": 1,
    "nl": {
      "title": "Taart voor iedereen",
      "story": [
        "Saar viert haar verjaardag en heeft een grote taart gebakken.",
        "Ze telt haar gasten: het zijn er precies tien.",
        "Ze snijdt de taart in tien gelijke stukken.",
        "Als iedereen een stuk heeft, kijkt ze naar haar eigen bordje.",
        "Dat is leeg."
      ],
      "question": "Wat is Saar vergeten?",
      "options": [
        "Een mes",
        "Bordjes voor de gasten",
        "Slagroom",
        "Zichzelf meetellen"
      ],
      "answer": 3,
      "explain": "Saar telde alleen haar gasten. Zelf at ze ook mee, dus ze had elf stukken nodig."
    },
    "en": {
      "title": "Cake for everyone",
      "story": [
        "Saar is celebrating her birthday and has baked a big cake.",
        "She counts her guests: exactly ten.",
        "She cuts the cake into ten equal slices.",
        "When everyone has a slice, she looks at her own plate.",
        "It is empty."
      ],
      "question": "What did Saar forget?",
      "options": [
        "A knife",
        "Plates for the guests",
        "Whipped cream",
        "To count herself"
      ],
      "answer": 3,
      "explain": "Saar only counted her guests. She wanted a slice too, so she needed eleven."
    }
  },
  {
    "id": "r014",
    "kind": "contradiction",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Vroeg op het strand",
      "story": [
        "Ruben en Lies kamperen in de duinen, vlak achter het strand.",
        "Vanuit hun tent kijken ze recht naar het westen, over zee.",
        "Ze zetten de wekker op vijf uur.",
        "Met een kop koffie zien ze de zon uit de zee opkomen."
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "Kamperen in de duinen",
        "De zon die uit zee opkomt",
        "Een wekker om vijf uur",
        "Koffie op het strand"
      ],
      "answer": 1,
      "explain": "De zon komt op in het oosten. Aan een kust met de zee in het westen komt hij boven het land op, niet uit de zee."
    },
    "en": {
      "title": "Early on the beach",
      "story": [
        "Ruben and Lies are camping in the dunes, just behind the beach.",
        "From their tent they look due west, out to sea.",
        "They set their alarm for five o’clock.",
        "With a cup of coffee, they watch the sun rise out of the sea."
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "Camping in the dunes",
        "The sun rising out of the sea",
        "An alarm at five",
        "Coffee on the beach"
      ],
      "answer": 1,
      "explain": "The sun rises in the east. On a coast with the sea to the west, it comes up over the land, not out of the sea."
    }
  },
  {
    "id": "r015",
    "kind": "liar",
    "level": 1,
    "key": 5,
    "nl": {
      "title": "De omgevallen sneeuwpop",
      "story": [
        "Om tien uur ’s ochtends begint het te sneeuwen.",
        "Om elf uur ligt de sneeuwpop van de buren om, en ze vragen wie dat was.",
        "Pim: ‘Ik was de hele ochtend de stoep aan het vegen.’",
        "Rosa: ‘Ik stond de hele ochtend binnen te bakken.’",
        "Ties: ‘Ik liep met de hond in het bos.’",
        "Jan, met verse sneeuw op zijn muts: ‘Ik ben sinds negen uur niet buiten geweest.’"
      ],
      "question": "Wie liegt er?",
      "options": [
        "Pim",
        "Rosa",
        "Jan",
        "Ties"
      ],
      "answer": 2,
      "explain": "Het sneeuwt pas sinds tien uur. Wie al sinds negen uur binnen zit, heeft geen verse sneeuw op zijn muts: Jan liegt."
    },
    "en": {
      "title": "The toppled snowman",
      "story": [
        "At ten in the morning it starts to snow.",
        "By eleven the neighbours’ snowman has been knocked over, and they ask who did it.",
        "Pim: ‘I was sweeping the pavement all morning.’",
        "Rosa: ‘I was indoors baking all morning.’",
        "Ties: ‘I was walking the dog in the woods.’",
        "Jan, with fresh snow on his hat: ‘I haven’t been outside since nine.’"
      ],
      "question": "Who is lying?",
      "options": [
        "Pim",
        "Rosa",
        "Jan",
        "Ties"
      ],
      "answer": 2,
      "explain": "It only started snowing at ten. Someone who has been indoors since nine has no fresh snow on his hat: Jan is lying."
    }
  },
  {
    "id": "r016",
    "kind": "why",
    "level": 1,
    "key": 2,
    "nl": {
      "title": "Licht in huis",
      "story": [
        "De familie De Vries is twee weken op vakantie in Spanje.",
        "Toch gaat bij hen elke avond om zeven uur het licht in de woonkamer aan.",
        "Om elf uur gaat het weer uit, elke dag op precies dezelfde minuut.",
        "Niemand anders heeft een sleutel van het huis."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Er zit een tijdschakelaar op de lamp",
        "De buren komen even kijken",
        "Er woont stiekem iemand",
        "De lamp is kapot"
      ],
      "answer": 0,
      "explain": "Elke dag op precies dezelfde minuut aan en uit: dat doet een tijdschakelaar. Zo lijkt het alsof er iemand thuis is."
    },
    "en": {
      "title": "Lights at home",
      "story": [
        "The De Vries family is on holiday in Spain for two weeks.",
        "Yet every evening at seven, the light in their living room comes on.",
        "At eleven it goes off again, at exactly the same minute every day.",
        "Nobody else has a key to the house."
      ],
      "question": "How can this be?",
      "options": [
        "The lamp is on a timer",
        "The neighbours pop in",
        "Someone is secretly living there",
        "The lamp is broken"
      ],
      "answer": 0,
      "explain": "On and off at exactly the same minute every day: that is a timer switch. It makes the house look lived in."
    }
  },
  {
    "id": "r017",
    "kind": "missing",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Lekke band",
      "story": [
        "Op een rustige landweg krijgt Petra een lekke band.",
        "Ze zet de gevarendriehoek neer en haalt het reservewiel uit de kofferbak.",
        "Met de krik tilt ze de auto een stukje op.",
        "Dan kijkt ze naar de vier wielbouten, en naar haar lege handen."
      ],
      "question": "Wat heeft Petra niet bij zich?",
      "options": [
        "Een reservewiel",
        "Een krik",
        "Een wielsleutel",
        "Een gevarendriehoek"
      ],
      "answer": 2,
      "explain": "Reservewiel, krik en driehoek heeft ze al gebruikt. Om de bouten los te draaien mist ze een wielsleutel."
    },
    "en": {
      "title": "Flat tyre",
      "story": [
        "On a quiet country road, Petra gets a flat tyre.",
        "She puts out the warning triangle and takes the spare wheel out of the boot.",
        "She lifts the car a little with the jack.",
        "Then she looks at the four wheel nuts, and at her empty hands."
      ],
      "question": "What does Petra not have with her?",
      "options": [
        "A spare wheel",
        "A jack",
        "A wheel wrench",
        "A warning triangle"
      ],
      "answer": 2,
      "explain": "She has already used the spare wheel, the jack and the triangle. To undo the nuts she needs a wheel wrench."
    }
  },
  {
    "id": "r018",
    "kind": "contradiction",
    "level": 1,
    "key": 1,
    "nl": {
      "title": "Het dagboek",
      "story": [
        "Tante Marga vindt haar oude dagboek terug op zolder.",
        "Op de eerste bladzijde staat: ‘Vandaag, 31 april, ben ik twaalf geworden.’",
        "‘We aten pannenkoeken en het regende de hele dag.’",
        "‘Morgen, op 1 mei, gaan we naar opa.’"
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "De datum 31 april",
        "Pannenkoeken op een verjaardag",
        "Regen de hele dag",
        "Naar opa op 1 mei"
      ],
      "answer": 0,
      "explain": "April heeft maar dertig dagen. Een 31 april bestaat niet, dus die datum kan niet kloppen."
    },
    "en": {
      "title": "The diary",
      "story": [
        "Aunt Marga finds her old diary in the attic.",
        "The first page says: ‘Today, 31 April, I turned twelve.’",
        "‘We had pancakes and it rained all day.’",
        "‘Tomorrow, on 1 May, we are going to Grandad’s.’"
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "The date 31 April",
        "Pancakes on a birthday",
        "Rain all day",
        "Going to Grandad’s on 1 May"
      ],
      "answer": 0,
      "explain": "April has only thirty days. There is no 31 April, so that date cannot be right."
    }
  },
  {
    "id": "r019",
    "kind": "liar",
    "level": 1,
    "key": 5,
    "nl": {
      "title": "Het nieuwe kattenvoer",
      "story": [
        "Vier huisgenoten zorgen samen voor kat Moes; vanaf vandaag krijgt ze nieuw voer uit de blauwe zak.",
        "Eef: ‘Ik heb haar vanochtend het nieuwe voer gegeven.’",
        "Fons: ‘Ik heb haar water ververst.’",
        "Gijs: ‘Ik heb de kattenbak schoongemaakt.’",
        "Hanna: ‘Ik heb een halfuur met haar gespeeld.’",
        "De blauwe zak in de kast is nog helemaal dichtgeplakt."
      ],
      "question": "Wie liegt er?",
      "options": [
        "Fons",
        "Gijs",
        "Hanna",
        "Eef"
      ],
      "answer": 3,
      "explain": "De zak met het nieuwe voer is nog dicht, dus niemand heeft eruit geschept. Eef kan Moes het nieuwe voer niet gegeven hebben."
    },
    "en": {
      "title": "The new cat food",
      "story": [
        "Four housemates share the care of Moes the cat; from today she gets new food from the blue bag.",
        "Eef: ‘I gave her the new food this morning.’",
        "Fons: ‘I changed her water.’",
        "Gijs: ‘I cleaned the litter tray.’",
        "Hanna: ‘I played with her for half an hour.’",
        "The blue bag in the cupboard is still sealed shut."
      ],
      "question": "Who is lying?",
      "options": [
        "Fons",
        "Gijs",
        "Hanna",
        "Eef"
      ],
      "answer": 3,
      "explain": "The bag of new food is still sealed, so nobody has taken any out. Eef cannot have given Moes the new food."
    }
  },
  {
    "id": "r020",
    "kind": "why",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Terug naar school",
      "story": [
        "Lotte is 34 en gaat elke werkdag naar de basisschool.",
        "Ze zit nooit aan een tafeltje en maakt nooit huiswerk.",
        "Wel neemt ze elke avond een stapel schriften mee naar huis.",
        "Daar kijkt ze alles na met een rode pen."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Ze haalt haar diploma in",
        "Ze is juf op die school",
        "Ze brengt haar kinderen",
        "Ze is de schoonmaker"
      ],
      "answer": 1,
      "explain": "Wie ’s avonds schriften nakijkt met een rode pen, is de juf. Lotte werkt op de basisschool."
    },
    "en": {
      "title": "Back to school",
      "story": [
        "Lotte is 34 and goes to primary school every weekday.",
        "She never sits at a little desk and never does homework.",
        "But every evening she takes a pile of exercise books home.",
        "There she marks them all with a red pen."
      ],
      "question": "How can this be?",
      "options": [
        "She is retaking her exams",
        "She teaches at the school",
        "She drops off her children",
        "She is the cleaner"
      ],
      "answer": 1,
      "explain": "Someone who marks exercise books with a red pen every evening is the teacher. Lotte works at the school."
    }
  },
  {
    "id": "r021",
    "kind": "missing",
    "level": 1,
    "key": 4,
    "nl": {
      "title": "Picknick in het park",
      "story": [
        "Anna en Daan gaan picknicken in het park.",
        "In de mand zitten brood, kaas, bordjes, twee glazen en een fles wijn.",
        "Ze spreiden hun kleed uit in het gras.",
        "Ze zetten alles klaar en pakken de fles.",
        "De kurk zit er stevig in, en daar blijft hij ook."
      ],
      "question": "Wat zijn ze vergeten?",
      "options": [
        "Bordjes",
        "Een kleed",
        "Glazen",
        "Een kurkentrekker"
      ],
      "answer": 3,
      "explain": "Bordjes, glazen en een kleed hebben ze bij zich. Maar de fles heeft een kurk, en zonder kurkentrekker krijgen ze die er niet uit."
    },
    "en": {
      "title": "Picnic in the park",
      "story": [
        "Anna and Daan go for a picnic in the park.",
        "The basket holds bread, cheese, plates, two glasses and a bottle of wine.",
        "They spread their blanket on the grass.",
        "They lay everything out and pick up the bottle.",
        "The cork is firmly in, and there it stays."
      ],
      "question": "What did they forget?",
      "options": [
        "Plates",
        "A blanket",
        "Glasses",
        "A corkscrew"
      ],
      "answer": 3,
      "explain": "They have plates, glasses and a blanket. But the bottle has a cork, and without a corkscrew it stays in."
    }
  },
  {
    "id": "r022",
    "kind": "contradiction",
    "level": 1,
    "key": 2,
    "nl": {
      "title": "Het schoolreisje",
      "story": [
        "Het scheepvaartmuseum in de stad ging open in 1990.",
        "Oom Ton vertelt graag over zijn schoolreisje daarheen.",
        "‘Dat was in 1985, ik was tien,’ zegt hij.",
        "‘We mochten aan het grote stuurwiel draaien.’"
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "Aan het stuurwiel draaien",
        "Tien jaar oud zijn",
        "Een schoolreisje maken",
        "Het museum bezoeken in 1985"
      ],
      "answer": 3,
      "explain": "Het museum ging pas in 1990 open. Een schoolreisje erheen in 1985 kan dus niet."
    },
    "en": {
      "title": "The school trip",
      "story": [
        "The town’s maritime museum opened in 1990.",
        "Uncle Ton loves to talk about his school trip there.",
        "‘That was in 1985, I was ten,’ he says.",
        "‘We were allowed to turn the big ship’s wheel.’"
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "Turning the ship’s wheel",
        "Being ten years old",
        "Going on a school trip",
        "Visiting the museum in 1985"
      ],
      "answer": 3,
      "explain": "The museum only opened in 1990. A school trip there in 1985 is impossible."
    }
  },
  {
    "id": "r023",
    "kind": "liar",
    "level": 1,
    "key": 0,
    "nl": {
      "title": "Het concert",
      "story": [
        "Het concert van zaterdagavond wordt die middag afgelast, omdat de zanger ziek is.",
        "Op maandag praten vier vrienden over hun weekend.",
        "Mira: ‘Ik was zaterdag op een bruiloft.’",
        "Ole: ‘Ik heb zaterdag de hele avond gekookt.’",
        "Pia: ‘Ik ben zaterdag naar de bioscoop geweest.’",
        "Rik: ‘Ik stond zaterdag vooraan bij dat concert, wat een show!’"
      ],
      "question": "Wie liegt er?",
      "options": [
        "Rik",
        "Mira",
        "Ole",
        "Pia"
      ],
      "answer": 0,
      "explain": "Het concert ging niet door. Rik kan er dus niet vooraan hebben gestaan."
    },
    "en": {
      "title": "The concert",
      "story": [
        "Saturday night’s concert is cancelled that afternoon because the singer is ill.",
        "On Monday, four friends talk about their weekend.",
        "Mira: ‘I was at a wedding on Saturday.’",
        "Ole: ‘I spent all Saturday evening cooking.’",
        "Pia: ‘I went to the cinema on Saturday.’",
        "Rik: ‘I was right at the front of that concert on Saturday, what a show!’"
      ],
      "question": "Who is lying?",
      "options": [
        "Rik",
        "Mira",
        "Ole",
        "Pia"
      ],
      "answer": 0,
      "explain": "The concert never happened. Rik cannot have been at the front of it."
    }
  },
  {
    "id": "r024",
    "kind": "why",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Dagelijks naar de garage",
      "story": [
        "Meneer Bakker rijdt elke ochtend om acht uur naar de garage.",
        "Zijn auto is nooit kapot en hoeft nooit gewassen te worden.",
        "Hij blijft er de hele dag, tot zes uur.",
        "De monteurs begroeten hem met: ‘Morgen, baas!’"
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Zijn auto is altijd kapot",
        "Hij komt voor de gratis koffie",
        "Hij is de eigenaar van de garage",
        "Hij leert er autorijden"
      ],
      "answer": 2,
      "explain": "De monteurs noemen hem baas. Hij komt niet als klant: de garage is van hem en hij gaat gewoon naar zijn werk."
    },
    "en": {
      "title": "The daily garage trip",
      "story": [
        "Every morning at eight, Mr Bakker drives to the garage.",
        "His car is never broken and never needs a wash.",
        "He stays there all day, until six.",
        "The mechanics greet him with: ‘Morning, boss!’"
      ],
      "question": "How can this be?",
      "options": [
        "His car is always broken",
        "He goes for the free coffee",
        "He owns the garage",
        "He is taking driving lessons there"
      ],
      "answer": 2,
      "explain": "The mechanics call him boss. He is not a customer: the garage is his, and he is simply going to work."
    }
  },
  {
    "id": "r025",
    "kind": "missing",
    "level": 2,
    "key": 4,
    "nl": {
      "title": "Op reis naar Londen",
      "story": [
        "Sanne vliegt vanuit Amsterdam voor drie dagen werk naar Londen.",
        "Ze pakt haar paspoort, haar laptop en een verloopstekker voor Britse stopcontacten.",
        "Haar telefoon is helemaal vol als ze vertrekt.",
        "De eerste avond in het hotel is hij leeg.",
        "Haar laptop laadt prima op via de verloopstekker, maar de laptoplader past niet in haar telefoon."
      ],
      "question": "Wat is Sanne vergeten?",
      "options": [
        "Een verloopstekker",
        "De oplaadkabel van haar telefoon",
        "Een simkaart",
        "Een powerbank"
      ],
      "answer": 1,
      "explain": "De verloopstekker werkt, want haar laptop laadt op. Wat ontbreekt is de oplaadkabel van haar telefoon; zonder kabel helpt ook een powerbank niet."
    },
    "en": {
      "title": "Off to London",
      "story": [
        "Sanne flies from Amsterdam to London for three days of work.",
        "She packs her passport, her laptop and an adapter for British sockets.",
        "Her phone is fully charged when she leaves.",
        "On the first evening in the hotel, it is dead.",
        "Her laptop charges fine through the adapter, but the laptop charger does not fit her phone."
      ],
      "question": "What did Sanne forget?",
      "options": [
        "A plug adapter",
        "Her phone charging cable",
        "A SIM card",
        "A power bank"
      ],
      "answer": 1,
      "explain": "The adapter works, because her laptop charges. What is missing is her phone’s charging cable; without a cable, a power bank would not help either."
    }
  },
  {
    "id": "r026",
    "kind": "contradiction",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Natuurfilm",
      "story": [
        "Wim kijkt een natuurfilm die volgens de maker helemaal in het wild is opgenomen.",
        "Geen dierentuin, geen trucs, alles op één ijsvlakte.",
        "Een moeder-ijsbeer loopt met twee jongen over het ijs.",
        "Een eindje verderop staat een groep pinguïns toe te kijken.",
        "Dan duikt er een zeehond op uit een wak."
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "Een ijsbeer met twee jongen",
        "Pinguïns naast ijsberen",
        "Een zeehond in een wak",
        "Alles op één ijsvlakte"
      ],
      "answer": 1,
      "explain": "IJsberen leven rond de Noordpool, en daar komen in het wild geen pinguïns voor: die leven in het zuiden. In het wild kom je ze nooit samen tegen."
    },
    "en": {
      "title": "Nature film",
      "story": [
        "Wim watches a nature film that, its maker says, was filmed entirely in the wild.",
        "No zoo, no tricks, all on one ice field.",
        "A mother polar bear walks across the ice with two cubs.",
        "A little further on, a group of penguins stands watching.",
        "Then a seal pops up through a hole in the ice."
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "A polar bear with two cubs",
        "Penguins next to polar bears",
        "A seal in a hole in the ice",
        "All on one ice field"
      ],
      "answer": 1,
      "explain": "Polar bears live in the Arctic, where there are no wild penguins: those live in the south. In the wild you never find them together."
    }
  },
  {
    "id": "r027",
    "kind": "liar",
    "level": 2,
    "key": 2,
    "nl": {
      "title": "Zomervakantie",
      "story": [
        "In september vertellen vier vrienden over hun vakantie in augustus.",
        "Daan: ‘In Spanje was het elke dag boven de dertig graden.’",
        "Eva: ‘In Australië was het hartje zomer, heerlijk.’",
        "Fenna: ‘In Noorwegen bleef het ’s avonds heel lang licht.’",
        "Gert: ‘In Schotland hebben we veel regen gehad.’"
      ],
      "question": "Wie liegt er?",
      "options": [
        "Daan",
        "Fenna",
        "Eva",
        "Gert"
      ],
      "answer": 2,
      "explain": "Australië ligt op het zuidelijk halfrond. Daar is augustus winter, geen hartje zomer: Eva liegt."
    },
    "en": {
      "title": "Summer holiday",
      "story": [
        "In September, four friends talk about their holiday in August.",
        "Daan: ‘In Spain it was over thirty degrees every day.’",
        "Eva: ‘In Australia it was the height of summer, lovely.’",
        "Fenna: ‘In Norway it stayed light until late in the evening.’",
        "Gert: ‘In Scotland we had a lot of rain.’"
      ],
      "question": "Who is lying?",
      "options": [
        "Daan",
        "Fenna",
        "Eva",
        "Gert"
      ],
      "answer": 2,
      "explain": "Australia is in the southern hemisphere, where August is winter, not the height of summer. Eva is lying."
    }
  },
  {
    "id": "r028",
    "kind": "why",
    "level": 2,
    "key": 0,
    "nl": {
      "title": "Twee keer proosten",
      "story": [
        "Joris woont in Utrecht; zijn ouders en zijn zus wonen in Engeland.",
        "Op oudejaarsavond proost hij om middernacht met zijn buren.",
        "Een uur later zit hij klaarwakker achter zijn laptop.",
        "Hij heft opnieuw zijn glas en wenst iedereen een gelukkig nieuwjaar."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Zijn familie viert een uur later middernacht",
        "Zijn klok liep een uur voor",
        "Hij vierde het per ongeluk dubbel",
        "Hij kijkt naar een herhaling"
      ],
      "answer": 0,
      "explain": "In Engeland is het een uur vroeger dan in Nederland. Joris viert middernacht eerst met zijn buren en een uur later via de laptop met zijn familie."
    },
    "en": {
      "title": "Two toasts",
      "story": [
        "Joris lives in Utrecht; his parents and sister live in England.",
        "On New Year’s Eve he raises a glass with his neighbours at midnight.",
        "An hour later he is sitting wide awake at his laptop.",
        "He raises his glass again and wishes everyone a happy new year."
      ],
      "question": "How can this be?",
      "options": [
        "His family’s midnight comes an hour later",
        "His clock was an hour fast",
        "He celebrated twice by accident",
        "He is watching a repeat"
      ],
      "answer": 0,
      "explain": "England is an hour behind the Netherlands. Joris sees in the new year with his neighbours, then an hour later with his family over the laptop."
    }
  },
  {
    "id": "r029",
    "kind": "missing",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Een lange wandeling",
      "story": [
        "Marit plant een boswandeling van zes uur op een zaterdag in december.",
        "Ze pakt twee liter water, een regenjas en een volle telefoon in.",
        "Ze vertrekt om twee uur ’s middags, na de lunch.",
        "Het is de kortste dag van het jaar."
      ],
      "question": "Wat ontbreekt er in haar plan?",
      "options": [
        "Rekening houden met het vroege donker",
        "Meer water",
        "Een regenjas",
        "Een opgeladen telefoon"
      ],
      "answer": 0,
      "explain": "Op de kortste dag van het jaar is het rond half vijf al donker. Met zes uur lopen vanaf twee uur is ze pas rond acht uur terug, dus loopt ze uren in het donker."
    },
    "en": {
      "title": "A long walk",
      "story": [
        "Marit plans a six-hour forest walk on a Saturday in December.",
        "She packs two litres of water, a raincoat and a fully charged phone.",
        "She sets off at two in the afternoon, after lunch.",
        "It is the shortest day of the year."
      ],
      "question": "What is missing from her plan?",
      "options": [
        "Allowing for the early dark",
        "More water",
        "A raincoat",
        "A charged phone"
      ],
      "answer": 0,
      "explain": "On the shortest day of the year it is dark by about half past four. Walking six hours from two o’clock, she will not be back until around eight: hours in the dark."
    }
  },
  {
    "id": "r030",
    "kind": "contradiction",
    "level": 2,
    "key": 2,
    "nl": {
      "title": "Het lange weekend",
      "story": [
        "Kim en Rob vertrekken op vrijdag de dertiende voor een weekendje aan zee.",
        "Ze blijven drie nachten in een klein hotel.",
        "‘We kwamen terug op zondag de zestiende,’ vertelt Kim later.",
        "‘Precies drie dagen na vertrek, en het was elke dag zonnig.’"
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "Vertrek op vrijdag de dertiende",
        "Drie nachten in een hotel",
        "Terug op zondag de zestiende",
        "Elke dag zonnig"
      ],
      "answer": 2,
      "explain": "Als vrijdag de dertiende is, is zondag de vijftiende. Drie dagen na vertrek is het maandag de zestiende, dus ‘zondag de zestiende’ kan niet."
    },
    "en": {
      "title": "The long weekend",
      "story": [
        "Kim and Rob leave on Friday the thirteenth for a weekend by the sea.",
        "They stay three nights in a small hotel.",
        "‘We came back on Sunday the sixteenth,’ Kim says later.",
        "‘Exactly three days after we left, and it was sunny every day.’"
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "Leaving on Friday the thirteenth",
        "Three nights in a hotel",
        "Back on Sunday the sixteenth",
        "Sunny every day"
      ],
      "answer": 2,
      "explain": "If Friday is the thirteenth, Sunday is the fifteenth. Three days after leaving is Monday the sixteenth, so ‘Sunday the sixteenth’ is impossible."
    }
  },
  {
    "id": "r031",
    "kind": "liar",
    "level": 2,
    "key": 0,
    "nl": {
      "title": "Verse croissants",
      "story": [
        "Het dorp heeft maar één bakker, en die is op zondag altijd dicht.",
        "Op maandag vertellen vier buren wat ze gisteren deden.",
        "Jop: ‘Ik ben gisteren met de trein naar mijn zus gegaan.’",
        "Kaat: ‘Ik heb gisteren de hele dag in de tuin gewerkt.’",
        "Lou: ‘Ik heb gisteren met de buren een film gekeken.’",
        "Max: ‘Ik heb gisteren verse croissants gehaald bij de bakker in het dorp.’"
      ],
      "question": "Wie liegt er?",
      "options": [
        "Jop",
        "Max",
        "Kaat",
        "Lou"
      ],
      "answer": 1,
      "explain": "Gisteren was het zondag, en dan is de enige bakker van het dorp dicht. Max kan daar geen croissants hebben gehaald."
    },
    "en": {
      "title": "Fresh croissants",
      "story": [
        "The village has only one baker’s, and it is always closed on Sundays.",
        "On Monday, four neighbours say what they did the day before.",
        "Jop: ‘Yesterday I took the train to my sister’s.’",
        "Kaat: ‘Yesterday I worked in the garden all day.’",
        "Lou: ‘Yesterday I watched a film with the neighbours.’",
        "Max: ‘Yesterday I bought fresh croissants at the village baker’s.’"
      ],
      "question": "Who is lying?",
      "options": [
        "Jop",
        "Max",
        "Kaat",
        "Lou"
      ],
      "answer": 1,
      "explain": "Yesterday was Sunday, when the village’s only baker’s is closed. Max cannot have bought croissants there."
    }
  },
  {
    "id": "r032",
    "kind": "why",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "De winnaar",
      "story": [
        "Op het dorpsfeest doen tien fietsers mee aan een wedstrijd over vijftig meter.",
        "Wie met een voet de grond raakt, ligt eruit.",
        "Iedereen moet de hele tijd rechtdoor blijven fietsen.",
        "Alle negen anderen rijden eerder over de streep, maar Tine krijgt de beker.",
        "Niemand is boos, want zo staat het in de regels."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "De anderen vielen allemaal",
        "Tine had de beste fiets",
        "De jury telde verkeerd",
        "Het is een wedstrijd langzaam fietsen"
      ],
      "answer": 3,
      "explain": "Tine kwam als laatste binnen en won volgens de regels. Het is een wedstrijd in zo langzaam mogelijk fietsen zonder de grond te raken."
    },
    "en": {
      "title": "The winner",
      "story": [
        "At the village fair, ten cyclists enter a fifty-metre race.",
        "Anyone who touches the ground with a foot is out.",
        "Everyone must keep riding straight ahead the whole time.",
        "All nine others cross the line before her, yet Tine is handed the cup.",
        "Nobody is upset, because that is what the rules say."
      ],
      "question": "How can this be?",
      "options": [
        "All the others fell off",
        "Tine had the best bike",
        "The judges counted wrong",
        "It is a slow-cycling race"
      ],
      "answer": 3,
      "explain": "Tine finished last and won by the rules. It is a race to ride as slowly as possible without touching the ground."
    }
  },
  {
    "id": "r033",
    "kind": "missing",
    "level": 2,
    "key": 1,
    "nl": {
      "title": "De uitnodiging",
      "story": [
        "Romy stuurt al haar vrienden een kaart voor een etentje.",
        "Er staat op: ‘Zaterdag om acht uur, bij ons thuis, neem een gerecht mee!’",
        "Vorige week zaterdag stonden er drie vrienden met een ovenschaal voor de deur.",
        "Romy zat zelf in haar pyjama.",
        "Twee anderen hebben laten weten dat ze volgende week komen."
      ],
      "question": "Wat ontbreekt er op de kaart?",
      "options": [
        "De tijd",
        "Het adres",
        "Wat ze moeten meenemen",
        "De datum"
      ],
      "answer": 3,
      "explain": "Er staat wel ‘zaterdag’ op de kaart, maar niet welke zaterdag. Daarom komt iedereen in een andere week."
    },
    "en": {
      "title": "The invitation",
      "story": [
        "Romy sends all her friends a card for a dinner party.",
        "It says: ‘Saturday at eight, at our place, bring a dish!’",
        "Last Saturday three friends turned up at the door with a casserole.",
        "Romy herself was in her pyjamas.",
        "Two others have said they will come next week."
      ],
      "question": "What is missing from the card?",
      "options": [
        "The time",
        "The address",
        "What to bring",
        "The date"
      ],
      "answer": 3,
      "explain": "The card says ‘Saturday’, but not which Saturday. That is why everyone turns up in a different week."
    }
  },
  {
    "id": "r034",
    "kind": "contradiction",
    "level": 2,
    "key": 2,
    "nl": {
      "title": "Eten op het balkon",
      "story": [
        "Het is half december in Amsterdam en het vriest licht.",
        "Lars en Jet trekken dikke jassen aan en eten buiten op het balkon.",
        "Om negen uur ’s avonds zien ze de zon nog boven de daken staan.",
        "Daarna drinken ze warme chocolademelk met slagroom."
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "Licht vriezen in december",
        "De zon om negen uur ’s avonds",
        "Buiten eten met dikke jassen",
        "Warme chocolademelk"
      ],
      "answer": 1,
      "explain": "In december gaat de zon in Amsterdam al rond half vijf onder. Om negen uur ’s avonds is het daar al uren donker."
    },
    "en": {
      "title": "Dinner on the balcony",
      "story": [
        "It is mid-December in Amsterdam, with a light frost.",
        "Lars and Jet put on thick coats and eat outside on the balcony.",
        "At nine in the evening they can still see the sun above the rooftops.",
        "Afterwards they drink hot chocolate with whipped cream."
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "A light frost in December",
        "The sun at nine in the evening",
        "Eating outside in thick coats",
        "Hot chocolate"
      ],
      "answer": 1,
      "explain": "In December the sun sets in Amsterdam at around half past four. By nine in the evening it has been dark for hours."
    }
  },
  {
    "id": "r035",
    "kind": "liar",
    "level": 2,
    "key": 4,
    "nl": {
      "title": "Welke dag?",
      "story": [
        "Drie vrienden in de trein doen een spelletje over welke dag het is.",
        "Hooguit één van hen houdt de anderen voor de gek; de rest spreekt de waarheid.",
        "Ali: ‘Vandaag is het dinsdag.’",
        "Bea: ‘Morgen is het donderdag.’",
        "Cor: ‘Gisteren was het maandag.’"
      ],
      "question": "Wie liegt er?",
      "options": [
        "Ali",
        "Cor",
        "Bea",
        "Niemand van hen"
      ],
      "answer": 2,
      "explain": "Ali en Cor zeggen allebei dat het dinsdag is, Bea bedoelt woensdag. Er liegt dus iemand, en hooguit één: Bea."
    },
    "en": {
      "title": "Which day?",
      "story": [
        "Three friends on a train play a game about what day it is.",
        "At most one of them is pulling the others’ leg; the rest tell the truth.",
        "Ali: ‘Today is Tuesday.’",
        "Bea: ‘Tomorrow is Thursday.’",
        "Cor: ‘Yesterday was Monday.’"
      ],
      "question": "Who is lying?",
      "options": [
        "Ali",
        "Cor",
        "Bea",
        "None of them"
      ],
      "answer": 2,
      "explain": "Ali and Cor both say it is Tuesday; Bea means Wednesday. So someone is lying, and at most one: Bea."
    }
  },
  {
    "id": "r036",
    "kind": "why",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Ontbijt en koffie",
      "story": [
        "Elke ochtend ontbijt Hilde in Nederland.",
        "Daarna loopt ze tien passen en drinkt ze haar koffie in België.",
        "Ze gaat de deur niet uit en trekt geen jas aan.",
        "Op haar voordeur staan twee huisnummers, elk met een ander vlaggetje ernaast."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Door haar huis loopt de grens",
        "Ze heeft twee huizen",
        "Ze droomt over reizen",
        "Ze werkt bij de douane"
      ],
      "answer": 0,
      "explain": "Twee huisnummers met twee verschillende vlaggen: de landsgrens loopt dwars door haar huis. Haar keuken ligt in Nederland, haar woonkamer in België."
    },
    "en": {
      "title": "Breakfast and coffee",
      "story": [
        "Every morning Hilde has breakfast in the Netherlands.",
        "Then she walks ten steps and drinks her coffee in Belgium.",
        "She does not leave the house or put on a coat.",
        "Her front door has two house numbers, each with a different little flag beside it."
      ],
      "question": "How can this be?",
      "options": [
        "The border runs through her house",
        "She has two houses",
        "She dreams of travelling",
        "She works for customs"
      ],
      "answer": 0,
      "explain": "Two house numbers with two different flags: the national border runs right through her house. Her kitchen is in the Netherlands, her living room in Belgium."
    }
  },
  {
    "id": "r037",
    "kind": "missing",
    "level": 2,
    "key": 1,
    "nl": {
      "title": "Naar het eiland",
      "story": [
        "Het eiland ligt twintig kilometer uit de kust.",
        "Met een volle tank komt hun motorbootje vijfentwintig kilometer ver.",
        "Ze tanken hem tot de rand vol en varen vrolijk weg.",
        "Ze willen er picknicken en om zes uur thuis zijn voor het eten.",
        "Op het eiland is geen tankstation."
      ],
      "question": "Wat ontbreekt er in hun plan?",
      "options": [
        "Brandstof voor de terugweg",
        "Eten voor de picknick",
        "Zwemvesten",
        "Een kaart van het eiland"
      ],
      "answer": 0,
      "explain": "Heen en terug is veertig kilometer, maar een volle tank is goed voor vijfentwintig. Zonder tankstation op het eiland komen ze niet thuis."
    },
    "en": {
      "title": "To the island",
      "story": [
        "The island lies twenty kilometres off the coast.",
        "On a full tank, their little motorboat can go twenty-five kilometres.",
        "They fill it to the brim and set off cheerfully.",
        "They plan a picnic there and to be home for dinner at six.",
        "There is nowhere to refuel on the island."
      ],
      "question": "What is missing from their plan?",
      "options": [
        "Fuel for the way back",
        "Food for the picnic",
        "Life jackets",
        "A map of the island"
      ],
      "answer": 0,
      "explain": "There and back is forty kilometres, but a full tank only covers twenty-five. With nowhere to refuel on the island, they cannot get home."
    }
  },
  {
    "id": "r038",
    "kind": "contradiction",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Nachtwandeling",
      "story": [
        "Volgens de kalender is het vannacht nieuwe maan.",
        "Wouter en Bo maken een wandeling langs het meer.",
        "Het is windstil en er staat geen wolkje aan de hemel.",
        "Het maanlicht is zo fel dat ze hun schaduw op het pad zien.",
        "In het bos horen ze een uil roepen."
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "Een windstille nacht",
        "Een uil in het bos",
        "Geen wolkje aan de hemel",
        "Fel maanlicht"
      ],
      "answer": 3,
      "explain": "Bij nieuwe maan staat de maan aan dezelfde kant als de zon en zie je hem ’s nachts niet. Fel maanlicht kan die nacht dus niet."
    },
    "en": {
      "title": "Night walk",
      "story": [
        "According to the calendar, tonight is new moon.",
        "Wouter and Bo go for a walk along the lake.",
        "There is no wind and not a cloud in the sky.",
        "The moonlight is so bright that they can see their shadows on the path.",
        "In the woods they hear an owl calling."
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "A night without wind",
        "An owl in the woods",
        "Not a cloud in the sky",
        "Bright moonlight"
      ],
      "answer": 3,
      "explain": "At new moon, the moon is on the same side as the sun and cannot be seen at night. Bright moonlight is impossible."
    }
  },
  {
    "id": "r039",
    "kind": "liar",
    "level": 2,
    "key": 4,
    "nl": {
      "title": "Scherven",
      "story": [
        "In de woonkamer ligt een kapotte vaas, en precies één van Noor, Lars en Mees heeft hem omgestoten.",
        "Hooguit één van de drie liegt; de rest spreekt de waarheid.",
        "Noor: ‘Lars heeft het gedaan.’",
        "Lars: ‘Ik heb het niet gedaan.’",
        "Mees: ‘Ik zag Noor de vaas omstoten.’"
      ],
      "question": "Wie liegt er?",
      "options": [
        "Lars",
        "Noor",
        "Mees",
        "Niemand van hen"
      ],
      "answer": 1,
      "explain": "Noor en Lars spreken elkaar tegen, dus één van die twee liegt en Mees spreekt de waarheid. Dan was het Noor, en is haar beschuldiging van Lars de leugen."
    },
    "en": {
      "title": "Shards",
      "story": [
        "A broken vase lies in the living room, and exactly one of Noor, Lars and Mees knocked it over.",
        "At most one of the three is lying; the rest tell the truth.",
        "Noor: ‘Lars did it.’",
        "Lars: ‘I didn’t do it.’",
        "Mees: ‘I saw Noor knock the vase over.’"
      ],
      "question": "Who is lying?",
      "options": [
        "Lars",
        "Noor",
        "Mees",
        "None of them"
      ],
      "answer": 1,
      "explain": "Noor and Lars contradict each other, so one of them lies and Mees tells the truth. Then Noor did it, and her blaming Lars is the lie."
    }
  },
  {
    "id": "r040",
    "kind": "why",
    "level": 2,
    "key": 0,
    "nl": {
      "title": "Slapen in de zon",
      "story": [
        "Ingrid woont ver boven de poolcirkel, in het noorden van Noorwegen.",
        "Eind juni gaat ze om middernacht naar bed.",
        "Ze trekt de dikke gordijnen dicht, want buiten schijnt de zon.",
        "Haar klok loopt gelijk en ze werkt geen nachtdiensten."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Haar klok loopt achter",
        "Er schijnt een felle straatlamp",
        "Daar gaat de zon ’s zomers niet onder",
        "Ze is net terug van vakantie"
      ],
      "answer": 2,
      "explain": "Boven de poolcirkel gaat de zon rond eind juni helemaal niet onder. Ook om middernacht schijnt hij daar nog."
    },
    "en": {
      "title": "Sleeping in the sun",
      "story": [
        "Ingrid lives far above the Arctic Circle, in the north of Norway.",
        "At the end of June she goes to bed at midnight.",
        "She draws the thick curtains, because the sun is shining outside.",
        "Her clock is right and she does not work nights."
      ],
      "question": "How can this be?",
      "options": [
        "Her clock is slow",
        "A bright streetlight shines in",
        "The sun doesn’t set there in summer",
        "She has just got back from holiday"
      ],
      "answer": 2,
      "explain": "Above the Arctic Circle the sun does not set at all around the end of June. Even at midnight it is still shining."
    }
  },
  {
    "id": "r041",
    "kind": "missing",
    "level": 2,
    "key": 2,
    "nl": {
      "title": "Afspraak bij de klok",
      "story": [
        "Floor en Jesse spreken af in een stad waar ze geen van beiden wonen.",
        "Floor appt: ‘Om zes uur bij de grote klok op het station!’",
        "De stad heeft twee stations, Centraal en Zuid.",
        "In allebei hangt een grote klok in de hal.",
        "Om kwart over zes bellen ze elkaar op, allebei onder een klok."
      ],
      "question": "Wat ontbreekt er in het berichtje?",
      "options": [
        "Het tijdstip",
        "De naam van de stad",
        "Welk station ze bedoelt",
        "Een telefoonnummer"
      ],
      "answer": 2,
      "explain": "De stad heeft twee stations met een grote klok. Floor zegt niet welk station, dus staan ze elk onder een andere klok."
    },
    "en": {
      "title": "Meet at the clock",
      "story": [
        "Floor and Jesse arrange to meet in a city where neither of them lives.",
        "Floor texts: ‘Six o’clock at the big clock at the station!’",
        "The city has two stations, Central and South.",
        "Both have a big clock in the hall.",
        "At a quarter past six they phone each other, each standing under a clock."
      ],
      "question": "What is missing from the message?",
      "options": [
        "The time",
        "The name of the city",
        "Which station she means",
        "A phone number"
      ],
      "answer": 2,
      "explain": "The city has two stations with a big clock. Floor does not say which one, so they each wait under a different clock."
    }
  },
  {
    "id": "r042",
    "kind": "contradiction",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Het oude busje",
      "story": [
        "De kust ligt driehonderd kilometer van het huis van opa.",
        "Zijn oude kampeerbusje kan niet harder dan tachtig kilometer per uur.",
        "‘Vorige zomer reden we ermee naar de kust,’ vertelt hij trots.",
        "‘We waren er in twee uur, en dat met een halfuur koffiepauze.’"
      ],
      "question": "Welk deel van opa’s verhaal kan niet kloppen?",
      "options": [
        "Dat de rit twee uur duurde",
        "Dat ze met het busje gingen",
        "Dat ze stopten voor koffie",
        "Dat ze naar de kust reden"
      ],
      "answer": 0,
      "explain": "Met hooguit tachtig per uur doe je over driehonderd kilometer bijna vier uur, zonder pauze. Twee uur kan dus niet."
    },
    "en": {
      "title": "The old van",
      "story": [
        "The coast is three hundred kilometres from Grandad’s house.",
        "His old camper van cannot go faster than eighty kilometres an hour.",
        "‘Last summer we drove it to the coast,’ he says proudly.",
        "‘We got there in two hours, and that included half an hour for coffee.’"
      ],
      "question": "Which part of Grandad’s story cannot be true?",
      "options": [
        "That the trip took two hours",
        "That they went in the van",
        "That they stopped for coffee",
        "That they drove to the coast"
      ],
      "answer": 0,
      "explain": "At eighty an hour at most, three hundred kilometres takes nearly four hours without a break. Two hours is impossible."
    }
  },
  {
    "id": "r043",
    "kind": "liar",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "De leesclub",
      "story": [
        "De leesclub leest een dikke roman van zeshonderd bladzijden.",
        "Vier leden vertellen hoe ze het boek uit kregen.",
        "Iris: ‘Ik heb het in drie weken uitgelezen, elke avond een stukje.’",
        "Jan: ‘Ik las het in een treinrit van een halfuur, van begin tot eind.’",
        "Koen: ‘Ik heb op de fiets naar het luisterboek geluisterd.’",
        "Lies: ‘Ik deed er de hele vakantie over.’"
      ],
      "question": "Wie liegt er?",
      "options": [
        "Iris",
        "Koen",
        "Lies",
        "Jan"
      ],
      "answer": 3,
      "explain": "Zeshonderd bladzijden in een halfuur is twintig bladzijden per minuut. Zo snel leest niemand echt een heel boek: Jan liegt."
    },
    "en": {
      "title": "Book club",
      "story": [
        "The book club is reading a thick six-hundred-page novel.",
        "Four members say how they got through it.",
        "Iris: ‘I finished it in three weeks, a bit every evening.’",
        "Jan: ‘I read it on a half-hour train ride, from start to finish.’",
        "Koen: ‘I listened to the audiobook on my bike.’",
        "Lies: ‘It took me the whole holiday.’"
      ],
      "question": "Who is lying?",
      "options": [
        "Iris",
        "Koen",
        "Lies",
        "Jan"
      ],
      "answer": 3,
      "explain": "Six hundred pages in half an hour is twenty pages a minute. Nobody really reads a whole book that fast: Jan is lying."
    }
  },
  {
    "id": "r044",
    "kind": "why",
    "level": 2,
    "key": 0,
    "nl": {
      "title": "De groeiende brug",
      "story": [
        "Ingenieur Sara meet een lange stalen brug in januari en nog een keer in juli.",
        "Ze meet allebei de keren met een laser vanaf dezelfde vaste punten.",
        "In juli is de brug een paar centimeter langer dan in januari.",
        "Er is niets aan verbouwd en de meting klopt."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Het meetapparaat was kapot",
        "Staal zet uit als het warm is",
        "Er is stiekem aan gebouwd",
        "De brug zakt in de winter"
      ],
      "answer": 1,
      "explain": "Staal zet uit als het warmer wordt. Op een zomerdag is een lange stalen brug daardoor een paar centimeter langer dan in de winter."
    },
    "en": {
      "title": "The growing bridge",
      "story": [
        "Engineer Sara measures a long steel bridge in January and again in July.",
        "Both times she uses a laser from the same fixed points.",
        "In July the bridge is a few centimetres longer than in January.",
        "Nothing has been built onto it and the measurement is correct."
      ],
      "question": "How can this be?",
      "options": [
        "The laser was faulty",
        "Steel expands when it is warm",
        "Someone secretly extended it",
        "The bridge sinks in winter"
      ],
      "answer": 1,
      "explain": "Steel expands as it warms up. On a summer day a long steel bridge is a few centimetres longer than in winter."
    }
  },
  {
    "id": "r045",
    "kind": "missing",
    "level": 2,
    "key": 4,
    "nl": {
      "title": "De zieke plant",
      "story": [
        "Lieve koopt een mooie plant en zet hem in een sierlijke glazen pot.",
        "Ze geeft hem precies wat het etiket zegt: één keer per week een glas water.",
        "Hij staat op een lichte plek, maar niet in de felle zon.",
        "Na een maand worden de blaadjes geel en ruikt de aarde zuur.",
        "Onderin de pot staat een laagje water dat nergens heen kan."
      ],
      "question": "Wat ontbreekt er?",
      "options": [
        "Meer licht",
        "Gaatjes in de bodem van de pot",
        "Meer water",
        "Een grotere pot"
      ],
      "answer": 1,
      "explain": "Het water kan nergens weg en blijft onderin staan, zodat de wortels gaan rotten. De pot mist gaatjes in de bodem."
    },
    "en": {
      "title": "The sickly plant",
      "story": [
        "Lieve buys a lovely plant and puts it in a pretty glass pot.",
        "She gives it exactly what the label says: a glass of water once a week.",
        "It stands in a bright spot, but out of strong sun.",
        "After a month the leaves turn yellow and the soil smells sour.",
        "At the bottom of the pot, a layer of water has nowhere to go."
      ],
      "question": "What is missing?",
      "options": [
        "More light",
        "Holes in the bottom of the pot",
        "More water",
        "A bigger pot"
      ],
      "answer": 1,
      "explain": "The water cannot drain away and stands at the bottom, so the roots rot. The pot has no drainage holes."
    }
  },
  {
    "id": "r046",
    "kind": "contradiction",
    "level": 2,
    "key": 2,
    "nl": {
      "title": "Het fotoalbum",
      "story": [
        "Mama laat een album zien van haar zomer in 1985.",
        "Op een foto staat ze met haar vriendinnen op een camping in Frankrijk.",
        "‘Die heb ik zelf gemaakt, met mijn mobiele telefoon op armlengte,’ zegt ze.",
        "‘En hier staat opa met zijn nieuwe fiets.’"
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "Een camping in Frankrijk",
        "Vriendinnen op de foto",
        "Een foto met haar mobiele telefoon",
        "Opa met een nieuwe fiets"
      ],
      "answer": 2,
      "explain": "In 1985 bestonden er nog geen mobiele telefoons met een camera; die kwamen pas rond het jaar 2000. Met haar telefoon kan ze die foto niet gemaakt hebben."
    },
    "en": {
      "title": "The photo album",
      "story": [
        "Mum shows an album of her summer in 1985.",
        "In one photo she stands with her friends at a campsite in France.",
        "‘I took that one myself, on my mobile phone at arm’s length,’ she says.",
        "‘And here’s Grandad with his new bike.’"
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "A campsite in France",
        "Friends in the photo",
        "A photo taken on her mobile phone",
        "Grandad with a new bike"
      ],
      "answer": 2,
      "explain": "In 1985 there were no mobile phones with cameras; they only appeared around the year 2000. She cannot have taken that photo on her phone."
    }
  },
  {
    "id": "r047",
    "kind": "liar",
    "level": 2,
    "key": 5,
    "nl": {
      "title": "Telefoon kapot",
      "story": [
        "Gisteren was Ard jarig, en Wout appte hem een grappig filmpje.",
        "Diezelfde middag appte Wout de hele groep dat het etentje van vandaag niet doorgaat.",
        "Yara: ‘Ik las het meteen en ben thuisgebleven.’",
        "Zeno: ‘Ik had geen bereik in het bos en zag het pas vanochtend.’",
        "Ard: ‘Mijn telefoon is al sinds eergisteren kapot, ik heb geen enkel appje gezien.’",
        "Even later zegt Ard: ‘Maar dat verjaardagsfilmpje van jou, Wout, was geweldig!’"
      ],
      "question": "Wie liegt er?",
      "options": [
        "Ard",
        "Yara",
        "Zeno",
        "Wout"
      ],
      "answer": 0,
      "explain": "Ard zegt dat hij geen enkel appje heeft gezien, maar hij weet hoe grappig Wouts filmpje was. Die twee uitspraken kunnen niet allebei waar zijn: Ard liegt."
    },
    "en": {
      "title": "Broken phone",
      "story": [
        "Yesterday was Ard’s birthday, and Wout sent him a funny video by message.",
        "That same afternoon, Wout messaged the whole group that today’s dinner was off.",
        "Yara: ‘I read it straight away and stayed at home.’",
        "Zeno: ‘I had no signal in the woods and only saw it this morning.’",
        "Ard: ‘My phone has been broken since the day before yesterday; I haven’t seen a single message.’",
        "A moment later Ard says: ‘But that birthday video of yours, Wout, was brilliant!’"
      ],
      "question": "Who is lying?",
      "options": [
        "Ard",
        "Yara",
        "Zeno",
        "Wout"
      ],
      "answer": 0,
      "explain": "Ard says he has not seen a single message, yet he knows how funny Wout’s video was. Both cannot be true: Ard is lying."
    }
  },
  {
    "id": "r048",
    "kind": "why",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Sneller naar huis",
      "story": [
        "Mila vliegt van Amsterdam naar New York en weer terug, met hetzelfde type vliegtuig.",
        "Ze meet beide vluchten met de stopwatch op haar telefoon, van opstijgen tot landen.",
        "Beide vluchten zitten vol en volgen ongeveer dezelfde route.",
        "Toch duurt de terugvlucht, richting oosten, ruim een uur korter."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Het tijdsverschil",
        "Terug was het vliegtuig lichter",
        "De piloot nam een kortere route",
        "Hoog in de lucht waait vaak harde westenwind"
      ],
      "answer": 3,
      "explain": "Boven de oceaan waait hoog in de lucht vaak een harde westenwind, de straalstroom. Op weg naar het oosten heb je die in de rug, dus ben je eerder thuis."
    },
    "en": {
      "title": "Faster home",
      "story": [
        "Mila flies from Amsterdam to New York and back, on the same type of plane.",
        "She times both flights with the stopwatch on her phone, from take-off to landing.",
        "Both flights are full and follow roughly the same route.",
        "Yet the flight back, heading east, is more than an hour shorter."
      ],
      "question": "How can this be?",
      "options": [
        "The time difference",
        "The plane was lighter on the way back",
        "The pilot took a shorter route",
        "A strong tailwind high up"
      ],
      "answer": 3,
      "explain": "High above the ocean a strong westerly wind, the jet stream, often blows. Heading east you have it behind you, so you get home sooner."
    }
  },
  {
    "id": "r049",
    "kind": "missing",
    "level": 3,
    "key": 2,
    "nl": {
      "title": "De vroege trein",
      "story": [
        "Bram moet zondag de trein van kwart over acht halen.",
        "Hij zet zijn ouderwetse opwindwekker op zeven uur en gaat vroeg slapen.",
        "Het is het laatste weekend van maart.",
        "Zijn wekker gaat keurig af als de wijzers op zeven staan.",
        "Volgens zijn horloge is hij ruim op tijd, maar de stationsklok staat op kwart voor negen."
      ],
      "question": "Wat is Bram vergeten?",
      "options": [
        "Zijn klokken een uur vooruit te zetten",
        "Zijn wekker op te winden",
        "Zijn treinkaartje",
        "De vertrektijd te checken"
      ],
      "answer": 0,
      "explain": "In de nacht naar de laatste zondag van maart gaat de klok een uur vooruit. Bram zette zijn wekker en horloge niet om, dus liep hij de hele ochtend een uur achter."
    },
    "en": {
      "title": "The early train",
      "story": [
        "On Sunday Bram has to catch the quarter past eight train.",
        "He sets his old wind-up alarm clock for seven and goes to bed early.",
        "It is the last weekend of March.",
        "His alarm rings when its hands show seven, just as he set it.",
        "By his watch he is in good time, but the station clock says a quarter to nine."
      ],
      "question": "What did Bram forget?",
      "options": [
        "To put his clocks forward an hour",
        "To wind up his alarm clock",
        "His train ticket",
        "To check the departure time"
      ],
      "answer": 0,
      "explain": "On the night before the last Sunday in March the clocks go forward an hour. Bram did not change his alarm clock or his watch, so he was an hour behind all morning."
    }
  },
  {
    "id": "r050",
    "kind": "contradiction",
    "level": 3,
    "key": 3,
    "nl": {
      "title": "Schaduw om twaalf uur",
      "story": [
        "Op een heldere dag in juni ligt Floris in een weiland in Nederland.",
        "Hij heeft een kompas bij zich en steekt een stok rechtop in de grond.",
        "Om twaalf uur ’s middags kijkt hij naar de schaduw van de stok.",
        "Volgens zijn kompas wijst de schaduw keurig naar het zuiden.",
        "Daarna eet hij zijn boterhammen op in het gras."
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "Een heldere dag in juni",
        "Een stok rechtop in de grond",
        "Boterhammen in het gras",
        "De schaduw die naar het zuiden wijst"
      ],
      "answer": 3,
      "explain": "In Nederland staat de zon rond het middaguur aan de zuidkant van de hemel. De schaduw wijst dan naar het noorden, nooit naar het zuiden."
    },
    "en": {
      "title": "Noon shadow",
      "story": [
        "On a clear day in June, Floris lies in a meadow in England.",
        "He has a compass with him and pushes a stick upright into the ground.",
        "At twelve noon he looks at the stick’s shadow.",
        "His compass shows the shadow pointing neatly to the south.",
        "Then he eats his sandwiches in the grass."
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "A clear day in June",
        "A stick upright in the ground",
        "Sandwiches in the grass",
        "The shadow pointing south"
      ],
      "answer": 3,
      "explain": "In England the sun stands in the southern part of the sky around midday. A shadow then points north, never south."
    }
  },
  {
    "id": "r051",
    "kind": "liar",
    "level": 3,
    "key": 5,
    "nl": {
      "title": "Het laatste koekje",
      "story": [
        "Iemand van de vier huisgenoten heeft het laatste koekje opgegeten.",
        "Precies één van hen liegt; de andere drie spreken de waarheid.",
        "Sanne: ‘Joost heeft het gedaan.’",
        "Joost: ‘Ik was het niet.’",
        "Kim: ‘Ik was het ook niet.’",
        "Pieter: ‘Het was Sanne of Kim.’"
      ],
      "question": "Wie liegt er?",
      "options": [
        "Joost",
        "Sanne",
        "Kim",
        "Pieter"
      ],
      "answer": 1,
      "explain": "Als Sanne de waarheid sprak, zouden Joost én Pieter liegen: dat zijn er twee. Dus liegt Sanne; dan kloppen de andere drie en at Sanne het koekje zelf."
    },
    "en": {
      "title": "The last biscuit",
      "story": [
        "One of four housemates ate the last biscuit.",
        "Exactly one of them is lying; the other three tell the truth.",
        "Sanne: ‘Joost did it.’",
        "Joost: ‘It wasn’t me.’",
        "Kim: ‘It wasn’t me either.’",
        "Pieter: ‘It was Sanne or Kim.’"
      ],
      "question": "Who is lying?",
      "options": [
        "Joost",
        "Sanne",
        "Kim",
        "Pieter"
      ],
      "answer": 1,
      "explain": "If Sanne told the truth, both Joost and Pieter would be lying: that makes two. So Sanne lies; the other three are right, and Sanne ate it herself."
    }
  },
  {
    "id": "r052",
    "kind": "why",
    "level": 3,
    "key": 3,
    "nl": {
      "title": "Heen en terug",
      "story": [
        "Sem fietst elke ochtend vijf kilometer naar zijn werk, in vijftien minuten.",
        "’s Avonds fietst hij precies dezelfde weg terug, maar dan doet hij er vijfentwintig minuten over.",
        "Hij trapt beide keren even hard, en de wind komt elke dag uit een andere hoek.",
        "Vanuit zijn slaapkamerraam ziet Sem het hele dorp onder zich liggen."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Hij heeft ’s avonds tegenwind",
        "Hij fietst ’s avonds een omweg",
        "Zijn huis staat boven op een heuvel",
        "Hij is ’s avonds moe"
      ],
      "answer": 2,
      "explain": "Sem ziet het hele dorp onder zich: hij woont hoog. ’s Ochtends rolt hij naar beneden, ’s avonds moet hij dezelfde helling op. Wind uit steeds een andere hoek verklaart geen verschil dat er elke dag is."
    },
    "en": {
      "title": "There and back",
      "story": [
        "Every morning Sem cycles five kilometres to work in fifteen minutes.",
        "In the evening he rides exactly the same road home, but it takes him twenty-five minutes.",
        "He pedals just as hard both ways, and the wind comes from a different direction every day.",
        "From his bedroom window Sem sees the whole village spread out below him."
      ],
      "question": "How can that be?",
      "options": [
        "He has a headwind in the evening",
        "He takes a detour in the evening",
        "His house is at the top of a hill",
        "He is tired in the evening"
      ],
      "answer": 2,
      "explain": "Sem sees the whole village below him: he lives up high. In the morning he rolls downhill; in the evening he climbs the same slope. A wind that changes every day cannot explain a difference that is there every day."
    }
  },
  {
    "id": "r053",
    "kind": "missing",
    "level": 3,
    "key": 0,
    "nl": {
      "title": "Koffer voor juli",
      "story": [
        "Zoë vliegt in juli voor twee weken naar Buenos Aires in Argentinië.",
        "Ze pakt korte broeken, sandalen, zonnebrand en dunne zomerjurkjes in.",
        "Haar telefoon laadt de eerste avond gewoon op.",
        "De hele eerste week blijft het droog.",
        "Toch loopt ze al op de eerste dag rillend door de stad."
      ],
      "question": "Wat is Zoë vergeten?",
      "options": [
        "Een verloopstekker",
        "Warme kleren",
        "Een paraplu",
        "Meer zonnebrand"
      ],
      "answer": 1,
      "explain": "Buenos Aires ligt op het zuidelijk halfrond, waar juli midden in de winter valt. Met alleen zomerkleren heeft Zoë het koud."
    },
    "en": {
      "title": "Packing for July",
      "story": [
        "In July, Zoë flies to Buenos Aires in Argentina for two weeks.",
        "She packs shorts, sandals, sunscreen and thin summer dresses.",
        "Her phone charges without trouble on the first evening.",
        "The whole first week stays dry.",
        "Yet on her very first day she walks around the city shivering."
      ],
      "question": "What did Zoë forget?",
      "options": [
        "A plug adapter",
        "Warm clothes",
        "An umbrella",
        "More sunscreen"
      ],
      "answer": 1,
      "explain": "Buenos Aires is in the southern hemisphere, where July is the middle of winter. With only summer clothes, Zoë is cold."
    }
  },
  {
    "id": "r054",
    "kind": "contradiction",
    "level": 3,
    "key": 2,
    "nl": {
      "title": "Volle maan",
      "story": [
        "Het is vandaag precies volle maan, staat in de krant.",
        "Ilse heeft vrij en wandelt ’s middags door de duinen.",
        "Om twaalf uur ’s middags ziet ze de volle maan hoog aan de hemel staan.",
        "De zon schijnt en er waait een zacht briesje."
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "Een wandeling door de duinen",
        "Een zonnige middag",
        "De volle maan hoog aan de middaghemel",
        "Volle maan volgens de krant"
      ],
      "answer": 2,
      "explain": "De volle maan staat altijd tegenover de zon. Als de zon rond twaalf uur hoog staat, is de volle maan juist onder de horizon."
    },
    "en": {
      "title": "Full moon",
      "story": [
        "The paper says it is exactly full moon today.",
        "Ilse has the day off and walks through the dunes in the afternoon.",
        "At twelve noon she sees the full moon high in the sky.",
        "The sun is shining and there is a gentle breeze."
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "A walk through the dunes",
        "A sunny afternoon",
        "The full moon high in the noon sky",
        "Full moon according to the paper"
      ],
      "answer": 2,
      "explain": "The full moon is always opposite the sun. When the sun is high around noon, the full moon is below the horizon."
    }
  },
  {
    "id": "r055",
    "kind": "liar",
    "level": 3,
    "key": 5,
    "nl": {
      "title": "De bakwedstrijd",
      "story": [
        "Eva, Floor en Gijs doen mee aan een bakwedstrijd; niemand is tegelijk klaar.",
        "Eva: ‘Ik was eerder klaar dan Floor.’",
        "Floor: ‘Ik was eerder klaar dan Gijs.’",
        "Gijs: ‘Ik was eerder klaar dan Eva.’",
        "Hooguit één van hen liegt.",
        "De jury verklapt alleen dat Eva als tweede klaar was."
      ],
      "question": "Wie liegt er?",
      "options": [
        "Floor",
        "Eva",
        "Gijs",
        "Niemand van hen"
      ],
      "answer": 0,
      "explain": "Met Eva als tweede is de volgorde Floor, Eva, Gijs of Gijs, Eva, Floor. Bij de eerste liegen Eva en Gijs allebei; bij de tweede alleen Floor, dus Floor liegt."
    },
    "en": {
      "title": "The bake-off",
      "story": [
        "Eva, Floor and Gijs enter a baking contest; nobody finishes at the same time.",
        "Eva: ‘I finished before Floor.’",
        "Floor: ‘I finished before Gijs.’",
        "Gijs: ‘I finished before Eva.’",
        "At most one of them is lying.",
        "The judges only reveal that Eva finished second."
      ],
      "question": "Who is lying?",
      "options": [
        "Floor",
        "Eva",
        "Gijs",
        "None of them"
      ],
      "answer": 0,
      "explain": "With Eva second, the order is Floor, Eva, Gijs or Gijs, Eva, Floor. In the first, Eva and Gijs both lie; in the second only Floor does, so Floor is lying."
    }
  },
  {
    "id": "r056",
    "kind": "why",
    "level": 3,
    "key": 2,
    "nl": {
      "title": "Het gekreukte flesje",
      "story": [
        "Op de top van een hoge berg drinkt Tim zijn plastic flesje water leeg.",
        "Hij draait de dop er stevig op en stopt het flesje in zijn rugzak.",
        "Thuis, aan zee, haalt hij het eruit: het is helemaal in elkaar gedrukt.",
        "Er lag niets zwaars op en niemand heeft eraan gezeten."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Het werd te warm in de rugzak",
        "Er lag iets zwaars op",
        "Er zat een gaatje in de dop",
        "Beneden is de luchtdruk hoger"
      ],
      "answer": 3,
      "explain": "Boven op de berg is de lucht ijler, en die ijle lucht zit opgesloten in het dichte flesje. Beneden aan zee drukt de zwaardere buitenlucht het flesje in elkaar."
    },
    "en": {
      "title": "The crumpled bottle",
      "story": [
        "At the top of a high mountain, Tim finishes his plastic bottle of water.",
        "He screws the cap on tightly and puts the bottle in his rucksack.",
        "Back home by the sea, he takes it out: it is completely crushed.",
        "Nothing heavy was on top of it and nobody touched it."
      ],
      "question": "How can this be?",
      "options": [
        "It got too warm in the rucksack",
        "Something heavy squashed it",
        "There was a hole in the cap",
        "Air pressure is higher down below"
      ],
      "answer": 3,
      "explain": "At the summit the air is thinner, and that thin air is sealed inside the bottle. Down by the sea, the denser air outside squeezes the bottle flat."
    }
  },
  {
    "id": "r057",
    "kind": "missing",
    "level": 3,
    "key": 4,
    "nl": {
      "title": "Bellen om negen uur",
      "story": [
        "Linda werkt in Amsterdam en mailt een collega in New York.",
        "‘Laten we morgen om negen uur bellen,’ schrijft ze.",
        "Haar collega antwoordt meteen: ‘Prima, negen uur!’",
        "De volgende ochtend om negen uur zit Linda klaar, maar niemand neemt op.",
        "Om drie uur ’s middags gaat haar telefoon: ‘Daar ben ik, precies op tijd!’"
      ],
      "question": "Wat is Linda vergeten te zeggen?",
      "options": [
        "Haar telefoonnummer",
        "Welke dag ze bedoelde",
        "De naam van haar collega",
        "Welke tijdzone ze bedoelde"
      ],
      "answer": 3,
      "explain": "Linda bedoelde negen uur in Amsterdam, haar collega negen uur in New York. Dat is bij Linda drie uur ’s middags: ze vergat de tijdzone te noemen."
    },
    "en": {
      "title": "A call at nine",
      "story": [
        "Linda works in Amsterdam and emails a colleague in New York.",
        "‘Let’s call tomorrow at nine,’ she writes.",
        "Her colleague replies at once: ‘Fine, nine o’clock!’",
        "The next morning at nine Linda is ready, but nobody answers.",
        "At three in the afternoon her phone rings: ‘Here I am, right on time!’"
      ],
      "question": "What did Linda forget to say?",
      "options": [
        "Her phone number",
        "Which day she meant",
        "Her colleague’s name",
        "Which time zone she meant"
      ],
      "answer": 3,
      "explain": "Linda meant nine in Amsterdam; her colleague meant nine in New York. That is three in the afternoon for Linda: she forgot to name the time zone."
    }
  },
  {
    "id": "r058",
    "kind": "contradiction",
    "level": 3,
    "key": 3,
    "nl": {
      "title": "Thee op de berg",
      "story": [
        "Na een lange klim zetten Bas en Mirte hun tent op, hoog in de Alpen.",
        "Ze koken water in een open pannetje op een brandertje, voor thee.",
        "Bas steekt zijn keukenthermometer in de pan.",
        "‘Het kookt nu, en het is precies honderd graden,’ zegt hij.",
        "Mirte vindt het te heet en laat haar thee eerst afkoelen."
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "Kokend water van precies honderd graden",
        "Thee zetten op een brandertje",
        "Een tent hoog in de bergen",
        "Thee die eerst moet afkoelen"
      ],
      "answer": 0,
      "explain": "Hoog in de bergen is de luchtdruk lager, dus kookt water daar al onder de honderd graden. Precies honderd graden kan daar dus niet bij kokend water in een open pan."
    },
    "en": {
      "title": "Tea on the mountain",
      "story": [
        "After a long climb, Bas and Mirte pitch their tent high in the Alps.",
        "They boil water for tea in an open pan on a little stove.",
        "Bas puts his kitchen thermometer in the pan.",
        "‘It’s boiling now, and it’s exactly a hundred degrees Celsius,’ he says.",
        "Mirte thinks that is too hot and lets her tea cool first."
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "Boiling water at exactly 100 °C",
        "Making tea on a little stove",
        "A tent high in the mountains",
        "Tea that has to cool first"
      ],
      "answer": 0,
      "explain": "High in the mountains the air pressure is lower, so water boils below a hundred degrees. Exactly a hundred degrees for boiling water in an open pan is impossible up there."
    }
  },
  {
    "id": "r059",
    "kind": "liar",
    "level": 3,
    "key": 5,
    "nl": {
      "title": "De afstandsbediening",
      "story": [
        "In het vakantiehuis heeft één van de vier vrienden de afstandsbediening verstopt.",
        "Precies één van hen liegt.",
        "Anna: ‘Bart heeft hem.’",
        "Bart: ‘Dirk heeft hem.’",
        "Carla: ‘Ik heb hem niet.’",
        "Dirk: ‘Bart liegt.’"
      ],
      "question": "Wie liegt er?",
      "options": [
        "Anna",
        "Dirk",
        "Bart",
        "Carla"
      ],
      "answer": 2,
      "explain": "Bart en Dirk spreken elkaar tegen, dus één van die twee liegt en Anna en Carla spreken de waarheid. Dan heeft Bart hem, en is zijn beschuldiging van Dirk de leugen."
    },
    "en": {
      "title": "The remote control",
      "story": [
        "In the holiday cottage, one of four friends has hidden the TV remote.",
        "Exactly one of them is lying.",
        "Anna: ‘Bart has it.’",
        "Bart: ‘Dirk has it.’",
        "Carla: ‘I don’t have it.’",
        "Dirk: ‘Bart is lying.’"
      ],
      "question": "Who is lying?",
      "options": [
        "Anna",
        "Dirk",
        "Bart",
        "Carla"
      ],
      "answer": 2,
      "explain": "Bart and Dirk contradict each other, so one of them lies and Anna and Carla tell the truth. Then Bart has it, and blaming Dirk is his lie."
    }
  },
  {
    "id": "r060",
    "kind": "why",
    "level": 3,
    "key": 4,
    "nl": {
      "title": "Een lege maand",
      "story": [
        "Sterrenkijker Hanna houdt al jaren bij wanneer het volle maan is.",
        "Bijna elke maand heeft er één, soms zelfs twee.",
        "Maar in één jaar was er in februari geen enkele volle maan.",
        "Het lag niet aan de wolken: ook de sterrenwacht telde er nul.",
        "Op 31 januari en op 2 maart was het wel volle maan."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Er was een maansverduistering",
        "Februari is korter dan één maancyclus",
        "Het was de hele maand bewolkt",
        "Het was een schrikkeljaar"
      ],
      "answer": 1,
      "explain": "Van volle maan tot volle maan duurt ruim 29,5 dag, en februari heeft er hooguit 29. Valt de volle maan op 31 januari, dan komt de volgende pas in maart."
    },
    "en": {
      "title": "An empty month",
      "story": [
        "Stargazer Hanna has kept track of full moons for years.",
        "Almost every month has one, sometimes even two.",
        "But one year, February had no full moon at all.",
        "It was not the clouds: the observatory counted none as well.",
        "There was a full moon on 31 January and another on 2 March."
      ],
      "question": "How can this be?",
      "options": [
        "There was an eclipse",
        "February is shorter than one moon cycle",
        "It was cloudy all month",
        "It was a leap year"
      ],
      "answer": 1,
      "explain": "From one full moon to the next takes over 29.5 days, and February has 29 at most. With a full moon on 31 January, the next one only comes in March."
    }
  },
  {
    "id": "r061",
    "kind": "missing",
    "level": 3,
    "key": 3,
    "nl": {
      "title": "Pasta voor acht",
      "story": [
        "Het recept voor vier personen: 400 gram pasta, 4 eieren, 100 gram kaas en 150 gram spek.",
        "Joost kookt voor acht, dus hij verdubbelt alles.",
        "Hij koopt 800 gram pasta, 200 gram kaas en 300 gram spek.",
        "De eieren pakt hij uit de koelkast: één doosje van zes.",
        "De saus wordt droog en dik."
      ],
      "question": "Wat ontbreekt er?",
      "options": [
        "100 gram kaas",
        "400 gram pasta",
        "Twee eieren",
        "150 gram spek"
      ],
      "answer": 2,
      "explain": "Voor acht personen zijn acht eieren nodig, maar het doosje heeft er zes. Pasta, kaas en spek heeft hij wel netjes verdubbeld."
    },
    "en": {
      "title": "Pasta for eight",
      "story": [
        "The recipe for four: 400 g pasta, 4 eggs, 100 g cheese and 150 g bacon.",
        "Joost is cooking for eight, so he doubles everything.",
        "He buys 800 g pasta, 200 g cheese and 300 g bacon.",
        "He takes the eggs from the fridge: one box of six.",
        "The sauce comes out dry and thick."
      ],
      "question": "What is missing?",
      "options": [
        "100 g of cheese",
        "400 g of pasta",
        "Two eggs",
        "150 g of bacon"
      ],
      "answer": 2,
      "explain": "Eight people need eight eggs, but the box holds six. He did double the pasta, cheese and bacon."
    }
  },
  {
    "id": "r062",
    "kind": "contradiction",
    "level": 3,
    "key": 3,
    "nl": {
      "title": "Fles in de vriezer",
      "story": [
        "Merel vult een plastic fles voor de helft met water en zet een streepje bij het waterniveau.",
        "Ze zet de fles zonder dop rechtop in de vriezer.",
        "De volgende ochtend is het water helemaal bevroren.",
        "Het ijs staat een flink stuk onder het streepje.",
        "De fles is heel gebleven."
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "Water dat in één nacht bevriest",
        "Het ijs onder het streepje",
        "Een fles die heel blijft",
        "Een rechtopstaande fles zonder dop"
      ],
      "answer": 1,
      "explain": "Water zet uit als het bevriest. Het ijs moet dus boven het streepje uitkomen, niet eronder."
    },
    "en": {
      "title": "Bottle in the freezer",
      "story": [
        "Merel half-fills a plastic bottle with water and marks the water level with a line.",
        "She stands the bottle upright in the freezer without its cap.",
        "By the next morning the water has frozen solid.",
        "The ice sits well below the line.",
        "The bottle is undamaged."
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "Water freezing in one night",
        "The ice below the line",
        "A bottle that stays whole",
        "An upright bottle without a cap"
      ],
      "answer": 1,
      "explain": "Water expands when it freezes. The ice should rise above the line, not sit below it."
    }
  },
  {
    "id": "r063",
    "kind": "liar",
    "level": 3,
    "key": 5,
    "nl": {
      "title": "De regenboog",
      "story": [
        "Vroeg in de ochtend breekt de zon door na een flinke bui.",
        "Vier vrienden op een camping vertellen wat ze zagen; precies één zegt iets wat niet kan.",
        "Ada: ‘Ik zag een prachtige regenboog in het westen.’",
        "Bob: ‘Ik stond met de zon in mijn rug en zag hem ook.’",
        "Cleo: ‘Er stond een tweede, flauwere boog boven de eerste.’",
        "Dirk: ‘Ik keek recht in de opkomende zon en zag diezelfde regenboog vlak naast de zon.’"
      ],
      "question": "Wie liegt er?",
      "options": [
        "Ada",
        "Bob",
        "Cleo",
        "Dirk"
      ],
      "answer": 3,
      "explain": "Een regenboog zie je alleen met de zon in je rug, aan de andere kant van de hemel. Wie in de opkomende zon kijkt, ziet die regenboog niet naast de zon: Dirk liegt."
    },
    "en": {
      "title": "The rainbow",
      "story": [
        "Early in the morning, the sun breaks through after a heavy shower.",
        "Four friends at a campsite say what they saw; exactly one says something impossible.",
        "Ada: ‘I saw a beautiful rainbow in the west.’",
        "Bob: ‘I stood with the sun at my back and saw it too.’",
        "Cleo: ‘There was a second, fainter bow above the first one.’",
        "Dirk: ‘I looked straight into the rising sun and saw that same rainbow right beside it.’"
      ],
      "question": "Who is lying?",
      "options": [
        "Ada",
        "Bob",
        "Cleo",
        "Dirk"
      ],
      "answer": 3,
      "explain": "You only see a rainbow with the sun behind you, on the opposite side of the sky. Looking into the rising sun, you cannot see that rainbow beside it: Dirk is lying."
    }
  },
  {
    "id": "r064",
    "kind": "why",
    "level": 3,
    "key": 4,
    "nl": {
      "title": "Vissen onder het ijs",
      "story": [
        "In januari vriest het twee weken lang hard, en de vijver in de tuin ligt dicht.",
        "Er staat geen pomp of verwarming in de vijver.",
        "Niemand haalt de vissen eruit of komt aan de vijver.",
        "In het voorjaar zwemmen alle vissen weer vrolijk rond.",
        "De vijver is anderhalve meter diep."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Het ijs drijft en onderin bleef water",
        "De vissen zaten binnen",
        "De vijver had een verwarming",
        "Het vroor maar één nacht"
      ],
      "answer": 0,
      "explain": "IJs drijft en ligt als een deken boven op het water. In een diepe vijver blijft onderin vloeibaar water over, waarin de vissen de winter doorkomen."
    },
    "en": {
      "title": "Fish under the ice",
      "story": [
        "In January it freezes hard for two weeks, and the garden pond ices over.",
        "There is no pump or heater in the pond.",
        "Nobody takes the fish out or touches the pond.",
        "In spring all the fish are happily swimming about again.",
        "The pond is a metre and a half deep."
      ],
      "question": "How can this be?",
      "options": [
        "Ice floats, so water stayed below",
        "The fish were kept indoors",
        "The pond had a heater",
        "It only froze for one night"
      ],
      "answer": 0,
      "explain": "Ice floats and lies like a blanket on top of the water. In a deep pond, liquid water stays at the bottom, and the fish get through the winter there."
    }
  },
  {
    "id": "r065",
    "kind": "missing",
    "level": 3,
    "key": 2,
    "nl": {
      "title": "De nachtwacht",
      "story": [
        "In het lammerseizoen moet er van tien uur ’s avonds tot zes uur ’s ochtends iemand bij de schapen zijn.",
        "Ans begint om tien uur en houdt het tweeënhalf uur vol.",
        "Cas neemt het van Ans over en blijft drie uur.",
        "Ben doet de laatste twee uur, tot de boer om zes uur komt.",
        "Iedereen houdt zich precies aan het rooster."
      ],
      "question": "Wat ontbreekt er in het rooster?",
      "options": [
        "Iemand van zes tot acht",
        "Iemand van half vier tot vier",
        "Iemand van tien tot half elf",
        "Iemand voor de laatste twee uur"
      ],
      "answer": 1,
      "explain": "Ans waakt van tien tot half een, Cas van half een tot half vier en Ben van vier tot zes. Van half vier tot vier is er niemand."
    },
    "en": {
      "title": "The night watch",
      "story": [
        "In lambing season, someone must be with the sheep from ten at night until six in the morning.",
        "Ans starts at ten and lasts two and a half hours.",
        "Cas takes over from Ans and stays for three hours.",
        "Ben does the last two hours, until the farmer arrives at six.",
        "Everyone sticks exactly to the rota."
      ],
      "question": "What is missing from the rota?",
      "options": [
        "Someone from six to eight",
        "Someone from half past three to four",
        "Someone from ten to half past ten",
        "Someone for the last two hours"
      ],
      "answer": 1,
      "explain": "Ans watches from ten to half past twelve, Cas from half past twelve to half past three, and Ben from four to six. From half past three to four, nobody is there."
    }
  },
  {
    "id": "r066",
    "kind": "contradiction",
    "level": 3,
    "key": 3,
    "nl": {
      "title": "Sterren kijken",
      "story": [
        "Op een heldere nacht in mei ligt Thijs in zijn tuin in Groningen.",
        "Hij heeft een sterrenkaart en een rode zaklamp bij zich.",
        "Eerst vindt hij de Grote Beer, hoog aan de hemel.",
        "Daarna wijst hij laag in het zuiden het Zuiderkruis aan.",
        "Om twee uur gaat hij tevreden naar bed."
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "Het Zuiderkruis in het zuiden",
        "Een rode zaklamp",
        "De Grote Beer hoog aan de hemel",
        "Een heldere nacht in mei"
      ],
      "answer": 0,
      "explain": "Het Zuiderkruis staat zo ver naar het zuiden dat je het vanuit Nederland nooit ziet. Daarvoor moet je veel dichter bij de evenaar zijn, of eronder."
    },
    "en": {
      "title": "Stargazing",
      "story": [
        "On a clear night in May, Thijs lies in his garden in York.",
        "He has a star map and a red torch with him.",
        "First he finds the Plough, high in the sky.",
        "Then he points out the Southern Cross, low in the south.",
        "At two o’clock he goes to bed, content."
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "The Southern Cross in the south",
        "A red torch",
        "The Plough high in the sky",
        "A clear night in May"
      ],
      "answer": 0,
      "explain": "The Southern Cross lies so far south that it can never be seen from England. You need to be much closer to the equator, or south of it."
    }
  },
  {
    "id": "r067",
    "kind": "liar",
    "level": 3,
    "key": 2,
    "nl": {
      "title": "Naar de film",
      "story": [
        "De film begint om acht uur en duurt precies drie uur, zonder pauze.",
        "Vanaf de bioscoop ben je in een halfuur thuis.",
        "Gert: ‘Ik heb de hele film gezien en was om half elf thuis.’",
        "Hanna: ‘Ik ben halverwege weggegaan en was om tien uur thuis.’",
        "Ivo: ‘Ik bleef tot het eind en was om half twaalf thuis.’",
        "Juul: ‘Ik kwam een uur te laat binnen en heb de rest gezien.’"
      ],
      "question": "Wie liegt er?",
      "options": [
        "Hanna",
        "Gert",
        "Ivo",
        "Juul"
      ],
      "answer": 1,
      "explain": "De film is om elf uur afgelopen, en dan ben je om half twaalf thuis. Na de hele film kan Gert niet al om half elf thuis zijn geweest."
    },
    "en": {
      "title": "At the cinema",
      "story": [
        "The film starts at eight and lasts exactly three hours, with no interval.",
        "From the cinema it takes half an hour to get home.",
        "Gert: ‘I watched the whole film and was home by half past ten.’",
        "Hanna: ‘I left halfway through and was home at ten.’",
        "Ivo: ‘I stayed to the end and was home at half past eleven.’",
        "Juul: ‘I came in an hour late and saw the rest.’"
      ],
      "question": "Who is lying?",
      "options": [
        "Hanna",
        "Gert",
        "Ivo",
        "Juul"
      ],
      "answer": 1,
      "explain": "The film ends at eleven, so the earliest you can be home is half past eleven. After the whole film, Gert cannot have been home by half past ten."
    }
  },
  {
    "id": "r068",
    "kind": "why",
    "level": 3,
    "key": 1,
    "nl": {
      "title": "Twee keer zonsondergang",
      "story": [
        "Kaya staat aan de voet van een heel hoge toren en ziet de zon ondergaan.",
        "Meteen daarna stapt ze in de snelle lift naar de bovenste verdieping.",
        "Een minuut later kijkt ze uit het raam en ziet ze de zon opnieuw ondergaan.",
        "Er hangt geen wolk, en het is geen weerspiegeling."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "De zon kwam even terug op",
        "Ze zag een weerspiegeling in het glas",
        "Haar horloge liep een uur achter",
        "Van hoog ligt de horizon verder weg"
      ],
      "answer": 3,
      "explain": "Hoe hoger je staat, hoe verder je over de bolling van de aarde kijkt. Boven in de toren staat de zon dus nog net boven de horizon, en zie je hem een tweede keer zakken."
    },
    "en": {
      "title": "Two sunsets",
      "story": [
        "Kaya stands at the foot of a very tall tower and watches the sun set.",
        "Straight afterwards she takes the high-speed lift to the top floor.",
        "A minute later she looks out of the window and sees the sun set again.",
        "There are no clouds, and it is not a reflection."
      ],
      "question": "How can this be?",
      "options": [
        "The sun briefly rose again",
        "She saw a reflection in the glass",
        "Her watch was an hour slow",
        "From high up the horizon lies farther away"
      ],
      "answer": 3,
      "explain": "The higher you are, the further you can see over the curve of the Earth. At the top of the tower the sun is still just above the horizon, so she watches it set a second time."
    }
  },
  {
    "id": "r069",
    "kind": "missing",
    "level": 3,
    "key": 3,
    "nl": {
      "title": "Een weekendje weg",
      "story": [
        "Mira boekt een hotel voor drie nachten, vanaf vrijdag.",
        "Zaterdag wil ze naar een museum en zondag naar de markt.",
        "Maandag wil ze nog een rondvaart maken.",
        "Haar treinkaartje naar huis heeft ze al: dinsdagochtend om tien uur."
      ],
      "question": "Wat ontbreekt er in haar plan?",
      "options": [
        "Een museumkaart",
        "Een treinkaartje",
        "Een vierde nacht",
        "Een paraplu"
      ],
      "answer": 2,
      "explain": "Drie nachten vanaf vrijdag zijn vrijdag, zaterdag en zondag; maandag moet ze uitchecken. Voor haar trein van dinsdagochtend mist ze de nacht van maandag op dinsdag."
    },
    "en": {
      "title": "A short break",
      "story": [
        "Mira books a hotel for three nights, starting on Friday.",
        "On Saturday she wants to visit a museum, and on Sunday the market.",
        "On Monday she wants to take a boat tour.",
        "She already has her train ticket home: Tuesday morning at ten."
      ],
      "question": "What is missing from her plan?",
      "options": [
        "A museum pass",
        "A train ticket",
        "A fourth night",
        "An umbrella"
      ],
      "answer": 2,
      "explain": "Three nights from Friday are Friday, Saturday and Sunday, so she checks out on Monday. For her Tuesday morning train she is missing Monday night."
    }
  },
  {
    "id": "r070",
    "kind": "contradiction",
    "level": 3,
    "key": 3,
    "nl": {
      "title": "Kaars in de ruimte",
      "story": [
        "Aan boord van het ruimtestation doet astronaut Lena een proef met vuur.",
        "Ze steekt een kaars aan in een dichte, veilige testkast.",
        "Alles in het station zweeft, ook de kruimels van haar ontbijt.",
        "De vlam staat lang en spits omhoog, net als thuis op tafel.",
        "Ze maakt er foto’s van voor haar kinderen."
      ],
      "question": "Welk detail kan niet kloppen?",
      "options": [
        "Zwevende kruimels",
        "Een proef in een dichte testkast",
        "Foto’s voor haar kinderen",
        "Een lange, spitse vlam"
      ],
      "answer": 3,
      "explain": "Op aarde stijgt warme lucht op en trekt die de vlam lang en spits. In gewichtloosheid gebeurt dat niet, en wordt een kaarsvlam een klein, rond bolletje."
    },
    "en": {
      "title": "A candle in space",
      "story": [
        "On board the space station, astronaut Lena does an experiment with fire.",
        "She lights a candle inside a sealed, safe test box.",
        "Everything on the station floats, even the crumbs from her breakfast.",
        "The flame stands tall and pointed, just like on the table at home.",
        "She takes photos of it for her children."
      ],
      "question": "Which detail cannot be true?",
      "options": [
        "Floating crumbs",
        "An experiment in a sealed box",
        "Photos for her children",
        "A tall, pointed flame"
      ],
      "answer": 3,
      "explain": "On Earth, hot air rises and pulls a flame tall and pointed. In weightlessness that does not happen, and a candle flame becomes a small, round ball."
    }
  },
  {
    "id": "r071",
    "kind": "liar",
    "level": 3,
    "key": 5,
    "nl": {
      "title": "Onweer tellen",
      "story": [
        "Vier wandelaars schuilen voor onweer; precies één van hen zegt iets wat niet kan kloppen.",
        "Geluid legt ongeveer een kilometer af in drie seconden.",
        "Ron: ‘Ik telde negen seconden tussen flits en donder, dus zo’n drie kilometer.’",
        "Sien: ‘Bij de laatste knalde het meteen: die was vlakbij.’",
        "Uma: ‘De flits zie je altijd eerder dan je de donder hoort.’",
        "Tom: ‘Ik telde drie seconden, dus die bliksem was zeker tien kilometer weg.’"
      ],
      "question": "Wie zegt iets wat niet kan kloppen?",
      "options": [
        "Ron",
        "Sien",
        "Tom",
        "Uma"
      ],
      "answer": 2,
      "explain": "Drie seconden betekent ongeveer één kilometer, niet tien. Ron, Sien en Uma hebben gelijk; Tom zit ernaast."
    },
    "en": {
      "title": "Counting thunder",
      "story": [
        "Four walkers shelter from a thunderstorm; exactly one of them says something that cannot be right.",
        "Sound travels about one kilometre in three seconds.",
        "Ron: ‘I counted nine seconds between flash and thunder, so about three kilometres.’",
        "Sien: ‘The last one cracked straight away: that was close by.’",
        "Uma: ‘You always see the flash before you hear the thunder.’",
        "Tom: ‘I counted three seconds, so that lightning was at least ten kilometres away.’"
      ],
      "question": "Who says something that cannot be right?",
      "options": [
        "Ron",
        "Sien",
        "Tom",
        "Uma"
      ],
      "answer": 2,
      "explain": "Three seconds means about one kilometre, not ten. Ron, Sien and Uma are right; Tom is wrong."
    }
  },
  {
    "id": "r072",
    "kind": "why",
    "level": 3,
    "key": 3,
    "nl": {
      "title": "Twee glazen",
      "story": [
        "In een nacht met lichte vorst, net onder nul, zet Noor twee gelijke glazen naast elkaar op het balkon.",
        "Ze vult ze allebei tot dezelfde hoogte.",
        "In het ene glas doet ze kraanwater.",
        "In het andere doet ze zeewater dat ze die middag van het strand meenam.",
        "De volgende ochtend is het kraanwater bevroren, maar in het andere glas klotst het nog."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Zeewater bevriest pas bij een lagere temperatuur",
        "Het tweede glas stond dichter bij de warme muur",
        "Het water in het tweede glas was eerst lauw",
        "Het tweede glas was eerst met heet water omgespoeld"
      ],
      "answer": 0,
      "explain": "Het tweede glas komt uit zee en is dus zout. Zeewater bevriest pas rond twee graden onder nul, kraanwater al bij nul. Naast elkaar en een hele nacht lang koelen beide glazen even ver af."
    },
    "en": {
      "title": "Two glasses",
      "story": [
        "On a night of light frost, just below zero, Noor puts two identical glasses side by side on her balcony.",
        "She fills them both to the same height.",
        "One glass gets tap water.",
        "The other gets sea water she brought home from the beach that afternoon.",
        "The next morning the tap water is frozen, but the other glass still sloshes."
      ],
      "question": "How can that be?",
      "options": [
        "Sea water freezes at a lower temperature",
        "The second glass stood closer to the warm wall",
        "The water in the second glass started out lukewarm",
        "The second glass was rinsed with hot water first"
      ],
      "answer": 0,
      "explain": "The second glass holds sea water, which is salty. Sea water only freezes at about two degrees below zero; tap water freezes at zero. Side by side for a whole night, both glasses cool down just as far."
    }
  }
];
