// Raadsel's riddles: our own stories, NL and EN. Every riddle here was written
// for Cortibo; none is copied or retold from a published collection.
// Rewritten after Mark's mail of 25 Dec 2026 ("geen raadsel, maar gewoon vragen"):
// every riddle turns on a twist with an aha, never on a fact you need to know.
// Kinds: "how" (a situation that seems impossible), "word" (one word changes
// everything), "who" (a small slip gives someone away), "what" (a thing that
// describes itself in disguise). Levels 1 (easy), 2 (medium), 3 (hard). "key" is
// the 0-based index of the story sentence that holds the clue. nl.answer ===
// en.answer, and the options are in the same order in both languages.
export const RAADSELS = [
  {
    "id": "r001",
    "kind": "how",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Laatste en toch winnaar",
      "story": [
        "Op de sportdag van school kwam Bram als allerlaatste over de streep.",
        "Toch kreeg hij de beker en klapte iedereen voor hem.",
        "Hij had de hele race geen voet aan de grond gezet.",
        "De andere kinderen hadden juist veel te hard getrapt."
      ],
      "question": "Hoe kan Bram als laatste toch winnen?",
      "options": [
        "De anderen waren een rondje vergeten",
        "Hij won de prijs voor de mooiste fiets",
        "Het was een wedstrijd langzaam fietsen",
        "De snelste kinderen waren te vroeg gestart"
      ],
      "answer": 2,
      "explain": "Het was een wedstrijd langzaam fietsen: wie als laatste aankomt zonder een voet aan de grond, wint. De aanwijzing: de anderen trapten ‘te hard’, en dat is alleen fout als langzaam de bedoeling is."
    },
    "en": {
      "title": "Last, yet the winner",
      "story": [
        "On the school sports day, Bram was the very last to cross the line.",
        "Even so, he got the cup and everyone clapped for him.",
        "He had not put a foot on the ground during the whole race.",
        "The other children had simply pedalled far too fast."
      ],
      "question": "How can Bram finish last and still win?",
      "options": [
        "The others had forgotten a lap",
        "He won the prize for the nicest bike",
        "It was a slow-cycling race",
        "The fastest children had started too early"
      ],
      "answer": 2,
      "explain": "It was a slow-cycling race: whoever arrives last without putting a foot down wins. The clue: the others pedalled ‘too fast’, which is only a mistake when slow is the goal."
    }
  },
  {
    "id": "r002",
    "kind": "who",
    "level": 1,
    "key": 1,
    "nl": {
      "title": "Het modderspoor",
      "story": [
        "Om twaalf uur dweilt mama de keukenvloer, en daarna fietst ze naar de markt.",
        "Om twee uur lopen er modderige voetstappen van de achterdeur naar de koekjestrommel en de trap op, maar geen enkele terug naar buiten.",
        "Jesse voetbalt nog steeds in de natte tuin, met laarzen vol bruine prut.",
        "Noor zit sinds de lunch in de woonkamer te tekenen, en haar witte sokken zijn nog spierwit.",
        "Kai roept van boven dat hij de hele middag op zijn kamer heeft liggen lezen."
      ],
      "question": "Wie heeft er koekjes gepakt?",
      "options": [
        "Jesse, met zijn modderlaarzen",
        "Noor, die in de woonkamer tekent",
        "Kai, die op zijn kamer leest",
        "Jesse en Noor samen"
      ],
      "explain": "Jesse lijkt de dader, maar er loopt geen spoor terug naar buiten: wie binnenkwam, is binnen gebleven. Het spoor gaat de trap op, niet de woonkamer in. Dus was het Kai, die boven zit.",
      "answer": 2
    },
    "en": {
      "title": "The muddy trail",
      "story": [
        "At twelve Mum mops the kitchen floor, and then she cycles to the market.",
        "At two there are muddy footprints from the back door to the biscuit tin and up the stairs, but none back outside.",
        "Jesse is still playing football in the wet garden, in boots covered with brown mud.",
        "Noor has been drawing in the living room since lunch, and her white socks are still spotless.",
        "Kai calls from upstairs that he has been lying in his room reading all afternoon."
      ],
      "question": "Who took the biscuits?",
      "options": [
        "Jesse, with his muddy boots",
        "Noor, drawing in the living room",
        "Kai, reading in his room",
        "Jesse and Noor together"
      ],
      "explain": "Jesse looks guilty, but no track leads back outside: whoever came in stayed in. The trail goes up the stairs, not into the living room. So it was Kai, who is upstairs.",
      "answer": 2
    }
  },
  {
    "id": "r003",
    "kind": "what",
    "level": 1,
    "key": 2,
    "nl": {
      "title": "Lucht op de grond",
      "story": [
        "De lucht heeft mij gemaakt, maar ik lig op de grond.",
        "Kinderlaarzen houden van mij, ouders veel minder.",
        "Ik draag de hele hemel met alle wolken, en toch stamp je er zo doorheen.",
        "Als de zon doorbreekt, krimp ik tot er niets van me over is."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Modder",
        "Een plas",
        "Sneeuw",
        "Een spiegel"
      ],
      "answer": 1,
      "explain": "Regen maakt hem en de zon droogt hem op, maar de sleutel is de hemel die erin ligt: een plas spiegelt de wolken en toch stamp je erdoorheen. Modder en sneeuw spiegelen niet, en geen lucht maakt een spiegel."
    },
    "en": {
      "title": "Sky on the ground",
      "story": [
        "The sky made me, but I lie on the ground.",
        "Children's boots love me, parents a lot less.",
        "I hold the whole sky, clouds and all, and yet you can stamp right through it.",
        "When the sun breaks through, I shrink until nothing is left of me."
      ],
      "question": "What am I?",
      "options": [
        "Mud",
        "A puddle",
        "Snow",
        "A mirror"
      ],
      "answer": 1,
      "explain": "Rain makes it and the sun dries it up, but the key is the sky lying in it: a puddle reflects the clouds, yet you can stamp right through. Mud and snow don't reflect, and no sky ever made a mirror."
    }
  },
  {
    "id": "r004",
    "kind": "how",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Hond op de muur",
      "story": [
        "Op de slaapkamermuur van Ilse liep een grote hond met lange oren.",
        "Hij deed zijn bek open en dicht en blafte zelfs een beetje.",
        "Er was geen hond in huis, en Ilse lag giechelend onder haar dekbed.",
        "Toen opa naast de leeslamp moest niezen, viel de hond ineens in tweeën."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Er hing een poster van een hond",
        "Een nachtlampje toverde een hond op de muur",
        "Het was de schaduw van de buurhond",
        "Opa maakte de hond met zijn handen"
      ],
      "answer": 3,
      "explain": "Opa maakte met zijn handen een schaduwhond in het licht van de leeslamp en blafte er zelf bij. Toen hij niesde, gingen zijn handen uit elkaar en viel de hond in tweeën."
    },
    "en": {
      "title": "Dog on the wall",
      "story": [
        "A big dog with long ears walked across Ilse's bedroom wall.",
        "It opened and closed its mouth and even barked a little.",
        "There was no dog in the house, and Ilse lay giggling under her duvet.",
        "When Grandpa sneezed next to the reading lamp, the dog suddenly fell in two."
      ],
      "question": "How can that be?",
      "options": [
        "There was a poster of a dog",
        "A night light projected a dog on the wall",
        "It was the shadow of the neighbours' dog",
        "Grandpa made the dog with his hands"
      ],
      "answer": 3,
      "explain": "Grandpa made a shadow dog with his hands in the light of the reading lamp and did the barking himself. When he sneezed, his hands came apart and the dog fell in two."
    }
  },
  {
    "id": "r005",
    "kind": "word",
    "level": 1,
    "key": 1,
    "nl": {
      "title": "Nul punten",
      "story": [
        "Bij de quiz van zaterdagavond levert elk goed antwoord één punt op.",
        "Fenna weet het antwoord op elke vraag, en roept het zelfs nog vóór de deelnemers.",
        "Toch heeft ze aan het eind nul punten.",
        "Ze is er helemaal niet verdrietig om en pakt nog een handje chips."
      ],
      "question": "Waarom heeft Fenna nul punten?",
      "options": [
        "Ze kijkt thuis op de bank naar de quiz",
        "Ze drukte steeds te laat op de knop",
        "De quizmaster telde haar punten niet goed",
        "Alleen de laatste ronde telt mee"
      ],
      "answer": 0,
      "explain": "Lees goed: Fenna roept haar antwoorden vóór de deelnemers. Zij is dus zelf geen deelnemer. Ze kijkt thuis naar de quiz, en wie thuis meekijkt, krijgt geen punten."
    },
    "en": {
      "title": "Zero points",
      "story": [
        "In the Saturday night quiz, every correct answer is worth one point.",
        "Fenna knows the answer to every question, and even calls it out before the contestants do.",
        "Still, she ends with zero points.",
        "She isn't sad at all and grabs another handful of crisps."
      ],
      "question": "Why does Fenna have zero points?",
      "options": [
        "She is watching it at home on the sofa",
        "She kept pressing the button too late",
        "The quizmaster counted her points wrong",
        "Only the last round counts"
      ],
      "answer": 0,
      "explain": "Read carefully: Fenna calls out her answers before the contestants. So she is not a contestant herself. She is watching at home, and viewers at home score no points."
    }
  },
  {
    "id": "r006",
    "kind": "who",
    "level": 1,
    "key": 2,
    "nl": {
      "title": "De rare hap",
      "story": [
        "Sanne laat iedereen trots het gat zien waar gisteren haar voortand nog zat.",
        "'s Middags ligt er in de fruitschaal een appel met een hap eruit.",
        "Het is een kleine hap, maar net naast het midden staat een smal randje appel overeind.",
        "Jelle, die altijd honger heeft, zegt dat hij net een boterham heeft gehad.",
        "Kleine Ole kan net bij de fruitschaal en zegt dat hij niks heeft gedaan."
      ],
      "question": "Wie heeft een hap uit de appel genomen?",
      "options": [
        "Sanne, die trots rondloopt",
        "Jelle, die altijd honger heeft",
        "Ole, die net bij de schaal kan",
        "Mama, die het zelf vergeten is"
      ],
      "explain": "Kijk naar het randje net naast het midden van de hap. Daar heeft geen tand gebeten, en precies daar mist Sanne sinds gisteren één voortand. De hap is klein, maar alleen Sanne heeft een gat.",
      "answer": 0
    },
    "en": {
      "title": "The odd bite",
      "story": [
        "Sanne proudly shows everyone the gap where her front tooth was until yesterday.",
        "In the afternoon there is an apple in the fruit bowl with a bite taken out of it.",
        "It is a small bite, but just off the middle a thin ridge of apple is still standing.",
        "Jelle, who is always hungry, says he has just had a sandwich.",
        "Little Ole can just reach the fruit bowl and says he didn't do anything."
      ],
      "question": "Who took a bite out of the apple?",
      "options": [
        "Sanne, who is walking around proudly",
        "Jelle, who is always hungry",
        "Ole, who can just reach the bowl",
        "Mum, who forgot she did it"
      ],
      "explain": "Look at the ridge just off the middle of the bite. No tooth bit there, and that is exactly where Sanne has been missing a front tooth since yesterday. The bite is small, but only Sanne has a gap.",
      "answer": 0
    }
  },
  {
    "id": "r007",
    "kind": "what",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Op zijn kop",
      "story": [
        "Het hele jaar door sta ik stil op een plank, met een rustig tafereeltje achter mijn heldere ronde wand.",
        "Zelfs op de heetste dag in juli blijf ik van buiten droog en koel om aan te raken.",
        "Binnenin beweegt er niets totdat iemand mij optilt en mijn hele wereld op zijn kop zet.",
        "Zodra ze mij weer neerzetten, valt er midden in de zomer een stille winter over alles binnenin."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een sneeuwbol",
        "Een zandloper",
        "Een schip in een fles",
        "Een glazen presse-papier"
      ],
      "answer": 0,
      "explain": "Na het omkeren valt er zelfs midden in de zomer sneeuw over het tafereeltje achter de ronde glazen wand: een sneeuwbol."
    },
    "en": {
      "title": "Upside down",
      "story": [
        "All year long I sit quietly on a shelf, keeping a tiny still scene behind my clear round wall.",
        "Even on the hottest day in July, I stay dry on the outside and cool to the touch.",
        "Nothing inside me stirs until someone lifts me up and turns my whole world upside down.",
        "The moment they set me down again, a silent winter falls over everything inside, even in midsummer."
      ],
      "question": "What am I?",
      "options": [
        "A snow globe",
        "An hourglass",
        "A ship in a bottle",
        "A glass paperweight"
      ],
      "answer": 0,
      "explain": "After being turned over, snow falls on the little scene behind the round glass wall, even in midsummer: a snow globe."
    }
  },
  {
    "id": "r008",
    "kind": "how",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Regen in de zon",
      "story": [
        "Op zaterdagochtend stopt mama met haar modderige auto pal achter een blauw busje naast het tankstation.",
        "Ze klapt beide zijspiegels in, draait alle ramen dicht, zet de motor uit en laat het stuur los.",
        "Drie minuten lang glijdt de auto langzaam vooruit door kletterend water, terwijl de lucht buiten strakblauw is.",
        "Wanneer de auto weer het zonlicht in rolt, klapt mama de spiegels uit en zijn alle modderstrepen verdwenen."
      ],
      "question": "Hoe reed de auto door kletterend water op een zonnige dag?",
      "options": [
        "Ze staken de rivier over met een veerpont",
        "Ze reden door een automatische wasstraat",
        "Een sleepwagen trok hen door een natte tunnel",
        "Een kapotte buis spoot water in een garage"
      ],
      "answer": 1,
      "explain": "Naast het tankstation klapte mama haar spiegels in en zette de motor uit. Toen alle modder verdwenen was, bleek het een wasstraat."
    },
    "en": {
      "title": "Rain in the sun",
      "story": [
        "On Saturday morning, Mum stops her muddy car right behind a blue van next to the petrol station.",
        "She folds in both side mirrors, closes every window, switches off the engine and lets go of the wheel.",
        "For three minutes the car glides slowly forward through pouring water, even though the sky outside is cloudless.",
        "When the car rolls back into the sunlight, Mum unfolds the mirrors and every muddy streak has vanished."
      ],
      "question": "How did the car move through pouring water on a sunny day?",
      "options": [
        "They crossed a river on a car ferry",
        "They went through an automatic car wash",
        "A tow truck pulled them through a wet tunnel",
        "A burst pipe sprayed water in a car park"
      ],
      "answer": 1,
      "explain": "Next to the petrol station, Mum folded the mirrors and shut off the engine. Rolling out spotless shows it was a car wash."
    }
  },
  {
    "id": "r009",
    "kind": "word",
    "level": 1,
    "key": 2,
    "nl": {
      "title": "Klaar voor de post",
      "story": [
        "Op maandagavond schrijft Niels aan zijn bureau een vrolijke verjaardagskaart voor zijn opa.",
        "Hij vult het adres foutloos in, plakt een nieuwe postzegel op de envelop en laat hem daar klaarliggen.",
        "De volgende ochtend grist mama voor haar werk alle enveloppen van de keukentafel mee en doet ze in de brievenbus.",
        "De rest van de post wordt een dag later al bezorgd, maar bij opa valt de hele week geen kaart op de mat."
      ],
      "question": "Waarom kreeg opa die hele week geen kaart van Niels?",
      "options": [
        "De nieuwe postzegel liet onderweg los",
        "De envelop bleef haken in de brievenbus",
        "De kaart bleef op zijn bureau liggen",
        "De postbode bezorgde hem bij de buren"
      ],
      "answer": 2,
      "explain": "Niels schreef de kaart aan zijn bureau en liet hem daar liggen. Mama nam alleen de enveloppen van de keukentafel mee, dus zijn kaart ging nooit op de post."
    },
    "en": {
      "title": "Ready for the post",
      "story": [
        "On Monday evening, Niels sits at his desk writing a cheerful birthday card for his grandpa.",
        "He fills in the address with no mistakes, sticks a new stamp on the envelope, and leaves it ready there.",
        "The next morning, Mum grabs all the envelopes from the kitchen table before work and drops them in the postbox.",
        "The rest of the post is delivered the very next day, yet all week no card lands on Grandpa's doormat."
      ],
      "question": "Why did Grandpa get no card from Niels all week?",
      "options": [
        "The new stamp came loose on the way",
        "The envelope got stuck in the postbox",
        "The card stayed behind on his desk",
        "The postman delivered it next door"
      ],
      "answer": 2,
      "explain": "Niels wrote the card at his desk and left it ready there. Mum only took the envelopes from the kitchen table, so his card was never posted."
    }
  },
  {
    "id": "r010",
    "kind": "who",
    "level": 1,
    "key": 4,
    "nl": {
      "title": "Zout in de suiker",
      "story": [
        "Op 1 april schept papa twee lepels suiker in zijn koffie, neemt een slok en trekt een vies gezicht: zout!",
        "Anouk, nog in pyjama, giert het uit en valt bijna van haar stoel.",
        "Luuk zegt dat hij sinds gisteravond niet meer in de keuken is geweest.",
        "Mama zegt dat ze vanochtend alleen de vaatwasser heeft uitgeruimd.",
        "Floor, die altijd twee lepels suiker in haar thee doet, drinkt hem vandaag zonder: 'Ik minder een beetje.'"
      ],
      "question": "Wie heeft de suiker verwisseld voor zout?",
      "options": [
        "Anouk, die zo hard moet lachen",
        "Luuk, die niet in de keuken kwam",
        "Mama, die de vaatwasser uitruimde",
        "Floor, die vandaag geen suiker neemt"
      ],
      "answer": 3,
      "explain": "Let op wat Floor doet. Ze neemt altijd suiker, maar juist vandaag slaat ze die over. Dat doe je alleen als je al weet dat er zout in de suikerpot zit."
    },
    "en": {
      "title": "Salt in the sugar",
      "story": [
        "On the first of April, Dad stirs two spoons of sugar into his coffee, takes a sip and pulls a face: salt!",
        "Anouk, still in her pyjamas, laughs so hard she nearly falls off her chair.",
        "Luuk says he hasn't been in the kitchen since last night.",
        "Mum says she only emptied the dishwasher this morning.",
        "Floor, who always takes two spoons of sugar in her tea, drinks it without today: 'I'm cutting down a bit.'"
      ],
      "question": "Who swapped the sugar for salt?",
      "options": [
        "Anouk, who is laughing so hard",
        "Luuk, who stayed out of the kitchen",
        "Mum, who emptied the dishwasher",
        "Floor, who skips the sugar today"
      ],
      "answer": 3,
      "explain": "Watch what Floor does. She always takes sugar, yet today of all days she skips it. You only do that if you already know there is salt in the sugar bowl."
    }
  },
  {
    "id": "r011",
    "kind": "what",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Aan de ketting",
      "story": [
        "Ik heb vier wielen, maar geen motor en geen stuur.",
        "Elke dag word ik volgeladen met eten, en ik proef er nooit iets van.",
        "Het grootste deel van de dag sta ik vast aan mijn broers, in een lange rij.",
        "Pas als iemand een munt in mij stopt, laat ik los en volg ik waar je duwt."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een winkelwagen",
        "Een kinderwagen",
        "Een bolderkar",
        "Een rolkoffer"
      ],
      "answer": 0,
      "explain": "Vier wielen en duwen passen ook bij een kinderwagen. De munt maakt het af: een winkelwagen staat vast aan de andere tot je er een munt in stopt, en volgt je daarna door de supermarkt."
    },
    "en": {
      "title": "On a chain",
      "story": [
        "I have four wheels, but no engine and no steering wheel.",
        "Every day I'm loaded up with food, and I never taste a bite.",
        "Most of the day I'm chained to my brothers in a long row.",
        "Only when someone puts a coin in me do I let go and follow wherever you push."
      ],
      "question": "What am I?",
      "options": [
        "A shopping trolley",
        "A pram",
        "A pull-along wagon",
        "A wheeled suitcase"
      ],
      "answer": 0,
      "explain": "Four wheels and pushing also fit a pram. The coin settles it: a shopping trolley stays chained to the others until you put a coin in, then follows you round the supermarket."
    }
  },
  {
    "id": "r012",
    "kind": "how",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Meteen weer buiten",
      "story": [
        "Bij de ingang van het grote hotel stapt de kleine Stijn voor zijn vader uit tussen twee glanzende glasplaten.",
        "Hij blijft in hetzelfde tempo recht vooruit lopen zonder ook maar één keer stil te staan of om te keren.",
        "Hij bereikt de receptie niet, loopt geen gang in en raakt geen enkele deurklink aan.",
        "Toch stapt Stijn zes seconden later weer recht de stoep op, precies naast zijn lachende vader."
      ],
      "question": "Hoe kwam Stijn weer op de stoep zonder om te keren?",
      "options": [
        "Zijn vader liep snel naar de zij-uitgang",
        "Een glazen galerij boog langs de gevel terug",
        "Hij liep een heel rondje in de draaideur",
        "Een korte rolband bracht hem weer naar buiten"
      ],
      "answer": 2,
      "explain": "Stijn stapte tussen de glasplaten van de hotelingang en bleef doorlopen. Zes seconden later stond hij naast zijn vader: hij liep rond in de draaideur."
    },
    "en": {
      "title": "Straight back outside",
      "story": [
        "At the entrance of the big hotel, little Stijn steps ahead of his dad between two gleaming glass panels.",
        "He keeps walking steadily forward at the same pace without ever stopping or turning around.",
        "He never reaches the reception desk, enters no hallway and never touches a single door handle.",
        "Yet six seconds later, Stijn steps straight back onto the pavement right beside his laughing dad."
      ],
      "question": "How did Stijn end up back outside without turning around?",
      "options": [
        "His dad walked quickly to the side exit",
        "A curved glass porch looped back outside",
        "He walked full circle in a revolving door",
        "A short moving walkway carried him back out"
      ],
      "answer": 2,
      "explain": "Stijn stepped between the glass panels at the hotel entrance and kept walking. Emerging beside his dad six seconds later means he stayed in the revolving door."
    }
  },
  {
    "id": "r013",
    "kind": "word",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Duwen",
      "story": [
        "Op de deur van de bakker staat in grote letters: duwen.",
        "Toch trekt Lisa de deur naar zich toe, en hij gaat gewoon open.",
        "De deur is niet kapot en draait maar één kant op.",
        "Lisa heeft haar brood al onder haar arm."
      ],
      "question": "Waarom moet Lisa trekken?",
      "options": [
        "De deur zwaait beide kanten op",
        "Ze gaat de winkel uit",
        "Ze leest het bordje niet goed",
        "De bakker deed hem voor haar open"
      ],
      "answer": 1,
      "explain": "Lees goed: Lisa heeft haar brood al onder haar arm, dus ze staat binnen en gaat naar buiten. Duwen geldt voor wie binnenkomt. Van binnenuit moet je dezelfde deur juist trekken."
    },
    "en": {
      "title": "Push",
      "story": [
        "On the baker's door it says in big letters: push.",
        "Yet Lisa pulls the door towards her, and it opens just fine.",
        "The door isn't broken and only swings one way.",
        "Lisa already has her bread under her arm."
      ],
      "question": "Why does Lisa have to pull?",
      "options": [
        "The door swings both ways",
        "She is leaving the shop",
        "She misreads the sign",
        "The baker opened it for her"
      ],
      "answer": 1,
      "explain": "Read carefully: Lisa already has her bread under her arm, so she is inside and on her way out. Push is for people coming in. From the inside you pull the same door."
    }
  },
  {
    "id": "r014",
    "kind": "who",
    "level": 1,
    "key": 4,
    "nl": {
      "title": "De verdwenen pizza",
      "story": [
        "Op vrijdagavond laat papa twee koude stukken kaaspizza in de doos op het aanrecht liggen voordat hij de hond uitlaat.",
        "Als hij terugkomt is één stuk verdwenen, maar niemand in de woonkamer geeft toe in de keuken te zijn geweest.",
        "Mama eet altijd met mes en vork en Bram doet overal ketchup op.",
        "Isa laat altijd haar broodkorsten liggen en opa warmt kliekjes altijd op in de oven.",
        "Papa voelt aan de koude oven, ziet geen vuile borden of ketchup en ontdekt boven in de vuilnisbak één krom bruin randje."
      ],
      "question": "Wie heeft het stuk koude pizza stiekem opgegeten?",
      "options": [
        "Mama, die altijd met mes en vork eet",
        "Bram, die overal ketchup op doet",
        "Isa, die altijd haar broodkorsten laat liggen",
        "Opa, die kliekjes altijd opwarmt"
      ],
      "answer": 2,
      "explain": "De oven was koud en er was geen vuile vaat, maar boven in de bak lag één pizzakorst. Dat past precies bij Isa, die korsten laat liggen."
    },
    "en": {
      "title": "The missing pizza",
      "story": [
        "On Friday evening, Dad leaves two cold slices of cheese pizza in the box on the counter before walking the dog.",
        "When he returns, one slice has vanished, yet nobody in the lounge admits going into the kitchen.",
        "Mum always eats with a knife and fork, and Bram puts ketchup on everything.",
        "Isa always leaves her bread crusts behind, and Grandpa always reheats leftovers in the oven.",
        "Dad feels the cold oven, sees no dirty plates or ketchup and spots one curved brown strip lying on top of the bin."
      ],
      "question": "Who secretly ate the cold slice of pizza?",
      "options": [
        "Mum, who eats with knife and fork",
        "Bram, who puts ketchup on everything",
        "Isa, who always leaves her bread crusts",
        "Grandpa, who always reheats leftovers"
      ],
      "answer": 2,
      "explain": "The oven was cold and no plates were dirty, yet one pizza crust lay on top of the bin. That points straight to Isa, who never eats crusts."
    }
  },
  {
    "id": "r015",
    "kind": "what",
    "level": 1,
    "key": 1,
    "nl": {
      "title": "Elke ochtend minder",
      "story": [
        "Ik heb veel kleine deurtjes, maar niemand loopt er ooit doorheen.",
        "Ik tel af zonder één cijfer te zeggen: elke ochtend wordt er een dag van mij opgegeten.",
        "Wie twee deurtjes tegelijk opent, steelt een stukje van morgen.",
        "Pas als ik helemaal leeg ben, begint het feest."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een poppenhuis",
        "Een doos bonbons",
        "Een adventskalender",
        "Een scheurkalender"
      ],
      "answer": 2,
      "explain": "Een scheurkalender telt ook af, één dag per ochtend, en een doos bonbons raakt ook leeg. Maar aftellen door elke ochtend één deurtje open te maken en op te eten, tot het feest: een adventskalender."
    },
    "en": {
      "title": "Less every morning",
      "story": [
        "I have lots of little doors, but nobody ever walks through them.",
        "I count down without saying a single number: every morning, one of my days gets eaten.",
        "Anyone who opens two doors at once steals a piece of tomorrow.",
        "Only when I'm completely empty does the party begin."
      ],
      "question": "What am I?",
      "options": [
        "A doll's house",
        "A box of chocolates",
        "An advent calendar",
        "A tear-off calendar"
      ],
      "answer": 2,
      "explain": "A tear-off calendar also counts down, one day each morning, and a box of chocolates also runs empty. But counting down by opening and eating one little door each morning, until the party: an advent calendar."
    }
  },
  {
    "id": "r016",
    "kind": "how",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Zonder kaartje mee",
      "story": [
        "Elke werkdag stapt Koen in de trein van kwart over acht zonder een kaartje te kopen of een abonnement te hebben.",
        "Onderweg controleren twee conducteurs elke reiziger in de eerste en tweede klas, maar niemand vraagt Koen om een kaartje.",
        "Hij blijft van begin tot eind op dezelfde stoel zitten en loopt nooit door de gangpaden.",
        "Op het eindstation doet Koen helemaal vooraan een smalle deur achter zich op slot en wandelt het perron af."
      ],
      "question": "Hoe kon Koen elke werkdag gratis met de trein meereizen?",
      "options": [
        "Koen verstopte zich telkens op het toilet",
        "Koen was zelf een van de conducteurs",
        "Koen maakte onderweg de coupés schoon",
        "Koen was de machinist van de trein"
      ],
      "answer": 3,
      "explain": "Koen bleef de hele rit op één stoel en sloot helemaal vooraan een deur achter zich af. Hij zat in de cabine als machinist."
    },
    "en": {
      "title": "Riding with no ticket",
      "story": [
        "Every weekday morning, Koen boards the eight-fifteen train without buying a ticket or holding a travel pass.",
        "Along the way, two inspectors check every passenger in first and second class, yet nobody asks Koen for a ticket.",
        "He stays in the exact same seat from start to finish and never walks down the aisles.",
        "At the final stop, Koen locks a narrow door behind him at the very front and strolls down the platform."
      ],
      "question": "How could Koen ride the train every weekday without a ticket?",
      "options": [
        "Koen hid inside the train toilet every day",
        "Koen was one of the ticket inspectors",
        "Koen was cleaning the carriages on board",
        "Koen was the driver of the train"
      ],
      "answer": 3,
      "explain": "Koen stayed seated the whole way and locked a door at the very front behind him. He was driving the train from the front cab."
    }
  },
  {
    "id": "r017",
    "kind": "word",
    "level": 1,
    "key": 2,
    "nl": {
      "title": "De leesbril",
      "story": [
        "Opa loopt al een half uur door het huis op zoek naar zijn leesbril.",
        "‘Zonder dat ding zie ik geen letter,’ moppert hij.",
        "Ondertussen leest hij hardop de kleine lettertjes op het theedoosje voor: drie minuten laten trekken.",
        "Oma kijkt hem aan en schiet in de lach."
      ],
      "question": "Waar is de bril van opa?",
      "options": [
        "Op zijn hoofd, boven op zijn haar",
        "In zijn borstzakje",
        "Gewoon op zijn neus",
        "Bij oma, die hem heeft verstopt"
      ],
      "answer": 2,
      "explain": "Twee details samen: zonder bril ziet opa geen letter, maar de kleine lettertjes op het theedoosje leest hij zo voor. De bril staat dus gewoon op zijn neus, niet op zijn hoofd. Daarom lacht oma."
    },
    "en": {
      "title": "The reading glasses",
      "story": [
        "Grandpa has been wandering round the house for half an hour looking for his reading glasses.",
        "‘Without those things I can't see a single letter,’ he grumbles.",
        "Meanwhile he reads the tiny print on the tea box aloud: brew for three minutes.",
        "Grandma looks at him and bursts out laughing."
      ],
      "question": "Where are Grandpa's glasses?",
      "options": [
        "On his head, on top of his hair",
        "In his shirt pocket",
        "Right on his nose",
        "With Grandma, who hid them"
      ],
      "answer": 2,
      "explain": "Two details together: without his glasses Grandpa can't see a letter, yet he reads the tiny print on the tea box aloud. So the glasses are on his nose, not on his head. That is why Grandma laughs."
    }
  },
  {
    "id": "r018",
    "kind": "who",
    "level": 1,
    "key": 1,
    "nl": {
      "title": "De slaapfoto's",
      "story": [
        "Op de camping, waar het gezin van vijf in één tent slaapt, vindt mama op de tablet grappige nachtfoto's.",
        "Papa snurkt met zijn mond open, Bas ligt half uit zijn slaapzak en Eva knuffelt haar beer.",
        "Op de laatste foto slaapt mama zelf, met haar leesbril nog op haar neus.",
        "Bas, die de tablet altijd bij zich heeft, zegt dat hij er niets van weet.",
        "Lieke zegt dat ze die nacht heerlijk heeft geslapen, en Eva gaapt nog steeds."
      ],
      "question": "Wie heeft de foto's gemaakt?",
      "options": [
        "Lieke, die heerlijk sliep",
        "Bas, van wie de tablet is",
        "Eva, die nog steeds gaapt",
        "Papa, die wakker werd van het licht"
      ],
      "explain": "Wie de foto's maakt, staat er zelf niet op. Papa, Bas, Eva en mama liggen allemaal te slapen op de foto's. Alleen Lieke ontbreekt, dus zij hield de tablet vast.",
      "answer": 0
    },
    "en": {
      "title": "The sleeping photos",
      "story": [
        "At the campsite, where the family of five sleeps in one tent, Mum finds funny night-time photos on the tablet.",
        "Dad is snoring with his mouth open, Bas is half out of his sleeping bag and Eva is hugging her teddy.",
        "In the last photo Mum herself is asleep, with her reading glasses still on her nose.",
        "Bas, who always keeps the tablet with him, says he knows nothing about it.",
        "Lieke says she slept wonderfully that night, and Eva is still yawning."
      ],
      "question": "Who took the photos?",
      "options": [
        "Lieke, who slept wonderfully",
        "Bas, whose tablet it is",
        "Eva, who is still yawning",
        "Dad, woken up by the light"
      ],
      "explain": "Whoever takes the photos is not in them. Dad, Bas, Eva and Mum are all asleep in the pictures. Only Lieke is missing, so she was the one holding the tablet.",
      "answer": 0
    }
  },
  {
    "id": "r019",
    "kind": "what",
    "level": 1,
    "key": 0,
    "nl": {
      "title": "Feestje in je glas",
      "story": [
        "Ik word geboren in de kou en in het donker, in een bakje vol vriendjes.",
        "Op een feestje spring ik in je glas en word ik met de minuut kleiner.",
        "Ik maak je drinken lekkerder, maar ik smaak zelf nergens naar.",
        "Laat je me op tafel liggen, dan blijft er alleen een plasje van me over."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een suikerklontje",
        "Een ijsklontje",
        "Een ijslolly",
        "Een rietje"
      ],
      "answer": 1,
      "explain": "Een suikerklontje en een rietje gaan ook in je glas. Maar geboren worden in kou en donker, in een bakje vol vriendjes, is de vriezer met het ijsblokjesbakje. En een ijslolly springt niet in je glas."
    },
    "en": {
      "title": "Party in your glass",
      "story": [
        "I'm born in the cold and the dark, in a tray full of friends.",
        "At a party I jump into your glass and get smaller by the minute.",
        "I make your drink nicer, but I taste of nothing myself.",
        "Leave me on the table and only a little puddle remains."
      ],
      "question": "What am I?",
      "options": [
        "A sugar cube",
        "An ice cube",
        "An ice lolly",
        "A straw"
      ],
      "answer": 1,
      "explain": "A sugar cube and a straw also go into your glass. But being born in the cold and dark, in a tray full of friends, means the freezer and the ice tray. And an ice lolly doesn't jump into your drink."
    }
  },
  {
    "id": "r020",
    "kind": "how",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Laat gestart, toch goud",
      "story": [
        "Op de sportdag van school maakt Nina zich klaar voor de vierhonderd meter in haar felrode teamshirt.",
        "Wanneer het startschot klinkt, blijft Nina rustig stilstaan op het gras terwijl andere lopers voorbij sprinten.",
        "Pas bijna een minuut later zet ze aan, en ze loopt maar een kwart van de hele baan.",
        "Zodra ze over de streep komt, roept de omroeper haar team naar voren en krijgen Nina en drie vriendinnen goud."
      ],
      "question": "Hoe won Nina goud terwijl ze maar een kwart van de baan liep?",
      "options": [
        "Ze liep het laatste stuk van een estafette",
        "Alle andere teams werden gediskwalificeerd",
        "Nina kreeg bij de start een grote voorsprong",
        "Haar team won dankzij eerdere bonuspunten"
      ],
      "answer": 0,
      "explain": "Nina liep een kwart van de baan en won samen met drie vriendinnen. Elk van de vier liep een deel in een estafette."
    },
    "en": {
      "title": "Late start, still gold",
      "story": [
        "At the school sports day, Nina gets ready for the four-hundred-metre race in her bright red team shirt.",
        "When the starting gun fires, Nina stays calmly still on the grass while other runners sprint past her.",
        "Nearly a minute later she sets off at full speed, yet she only runs a quarter of the track.",
        "As soon as she crosses the line, the announcer calls her team up and hands Nina and three friends gold."
      ],
      "question": "How did Nina win gold after running only a quarter of the track?",
      "options": [
        "She ran the final leg of a relay",
        "All the other teams were disqualified",
        "Nina was given a huge head start",
        "Her team won thanks to earlier bonus points"
      ],
      "answer": 0,
      "explain": "Nina ran a quarter of the track and shared gold with three friends. Together the four of them ran a relay race."
    }
  },
  {
    "id": "r021",
    "kind": "word",
    "level": 1,
    "key": 0,
    "nl": {
      "title": "Schone blauwe jas",
      "story": [
        "Op een zonnige ochtend staat Jan in zijn gang en geeft hij de voordeur een fris geel likje verf.",
        "Hij hangt een klein waarschuwingsbriefje aan de deurklink en wandelt even naar de bakker om de hoek.",
        "Terwijl hij weg is, stopt de postbode op de stoep en leunt met zijn rug tegen de deur om zijn veter te strikken.",
        "Toch zit er geen enkel geel vlekje op de donkerblauwe jas van de postbode wanneer hij verder loopt."
      ],
      "question": "Waarom kreeg de postbode geen gele verf op zijn jas?",
      "options": [
        "De verf was in de zon al droog",
        "Jan verfde alleen de gangkant van de deur",
        "Zijn gladde jas stootte de natte verf af",
        "Het briefje ving alle natte verf op"
      ],
      "answer": 1,
      "explain": "Jan stond in de gang en verfde dus alleen de binnenkant van de deur. De postbode leunde op de stoep tegen de droge buitenkant."
    },
    "en": {
      "title": "Clean blue coat",
      "story": [
        "On a sunny morning, Jan stands in his hallway and gives the front door a fresh coat of yellow.",
        "He hangs a little warning note on the handle and strolls to the bakery round the corner.",
        "While he is out, the postman stops on the doorstep and leans his back against the door to tie his shoelace.",
        "Yet when the postman walks on, there is not a single yellow smudge on his dark blue coat."
      ],
      "question": "Why did the postman get no yellow paint on his coat?",
      "options": [
        "The paint had already dried in the sun",
        "Jan only painted the hallway side of the door",
        "His smooth coat repelled the wet paint",
        "The note caught all the wet paint"
      ],
      "answer": 1,
      "explain": "Jan stood in the hallway, so he only painted the inside of the door. The postman leaned against the dry outside from the doorstep."
    }
  },
  {
    "id": "r022",
    "kind": "who",
    "level": 1,
    "key": 4,
    "nl": {
      "title": "De verstopte sleutel",
      "story": [
        "Papa kan de sleutel van de schuur nergens vinden en vraagt zijn drie kinderen om te helpen zoeken.",
        "Lynn was gisteren boos omdat ze haar fiets niet in de schuur mocht zetten.",
        "Jip doorzoekt de jaszakken in de gang, en Lynn kijkt in alle laatjes in de keuken.",
        "Kai loopt meteen de tuin in, langs een hele rij bloempotten.",
        "Zonder te twijfelen tilt hij de derde pot op: 'Misschien ligt hij hier?'",
        "En ja hoor, daar ligt de sleutel."
      ],
      "question": "Wie had de sleutel verstopt?",
      "options": [
        "Lynn, die gisteren boos was",
        "Kai, die onder de pot keek",
        "Jip, die de jaszakken doorzocht",
        "Papa, die hem zelf kwijt was"
      ],
      "answer": 1,
      "explain": "Kai zoekt niet, hij weet het al. Uit een hele rij potten tilt hij zonder twijfel precies de goede op. Dat kan alleen als hij de sleutel er zelf onder heeft gelegd."
    },
    "en": {
      "title": "The hidden key",
      "story": [
        "Dad can't find the key to the shed anywhere and asks his three children to help look.",
        "Yesterday Lynn was cross because she wasn't allowed to put her bike in the shed.",
        "Jip searches the coat pockets in the hall, and Lynn checks every drawer in the kitchen.",
        "Kai walks straight into the garden, past a whole row of flower pots.",
        "Without hesitating, he lifts the third pot: 'Maybe it's here?'",
        "And sure enough, there is the key."
      ],
      "question": "Who hid the key?",
      "options": [
        "Lynn, who was cross yesterday",
        "Kai, who looked under the pot",
        "Jip, who searched the coat pockets",
        "Dad, who lost it himself"
      ],
      "answer": 1,
      "explain": "Kai isn't searching, he already knows. Out of a whole row of pots he picks exactly the right one without hesitating. He can only do that if he put the key there himself."
    }
  },
  {
    "id": "r023",
    "kind": "what",
    "level": 1,
    "key": 2,
    "nl": {
      "title": "Fouten maken mij klein",
      "story": [
        "Ik woon in bijna elk etui, maar ik schrijf nooit een letter.",
        "Elke keer dat jij een fout maakt, word ik een beetje kleiner.",
        "Wat ik van mezelf verlies, veeg je als kruimels van tafel.",
        "Hoe harder ik werk, hoe minder er op het papier staat."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een puntenslijper",
        "Correctievloeistof",
        "Een potlood",
        "Een gum"
      ],
      "answer": 3,
      "explain": "Correctievloeistof raakt ook op door fouten, en een puntenslijper maakt ook snippers. Alleen een gum wordt kleiner van elke fout én laat zichzelf als kruimels achter op tafel."
    },
    "en": {
      "title": "Mistakes make me small",
      "story": [
        "I live in almost every pencil case, but I never write a single letter.",
        "Every time you make a mistake, I get a little smaller.",
        "What I lose of myself, you sweep off the table as crumbs.",
        "The harder I work, the less there is on the paper."
      ],
      "question": "What am I?",
      "options": [
        "A pencil sharpener",
        "Correction fluid",
        "A pencil",
        "An eraser"
      ],
      "answer": 3,
      "explain": "Correction fluid also runs out from fixing mistakes, and a sharpener also makes shavings. Only an eraser shrinks with every mistake and leaves itself behind as crumbs on the table."
    }
  },
  {
    "id": "r024",
    "kind": "how",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Stil voor de buren",
      "story": [
        "Op het schoolfeest dansten tweehonderd kinderen de hele avond wild in de gymzaal.",
        "De dj stond achter zijn tafel en draaide het ene liedje na het andere, keihard.",
        "Alle ramen stonden open, en de buren zaten gewoon buiten in hun tuin.",
        "Ze hoorden alleen gegiechel, gestamp en af en toe iemand die vals meezong."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "De gymzaal had muren die geluid tegenhouden",
        "Iedereen had een koptelefoon op",
        "De buren hadden oordopjes in",
        "De dj draaide de muziek heel zachtjes"
      ],
      "answer": 1,
      "explain": "Het was een stille disco: de dj draaide keihard, maar alleen in de koptelefoons. Daarom hoorden de buren door de open ramen wel gestamp en kinderen die vals meezongen, maar geen muziek."
    },
    "en": {
      "title": "Quiet for the neighbours",
      "story": [
        "At the school party, two hundred children danced wildly in the gym all evening.",
        "The DJ stood behind his table playing one song after another, really loud.",
        "All the windows were open, and the neighbours were simply sitting out in their garden.",
        "They only heard giggling, stamping and now and then someone singing along off-key."
      ],
      "question": "How can that be?",
      "options": [
        "The gym had soundproof walls",
        "Everyone was wearing headphones",
        "The neighbours had earplugs in",
        "The DJ played the music very softly"
      ],
      "answer": 1,
      "explain": "It was a silent disco: the DJ played really loud, but only in the headphones. So through the open windows the neighbours heard stamping and children singing off-key, but no music."
    }
  },
  {
    "id": "r025",
    "kind": "word",
    "level": 2,
    "key": 0,
    "nl": {
      "title": "Samen op het bankje",
      "story": [
        "Femke zit in de eerste wagon van de trein, haar vriendin Bo in de laatste.",
        "Toch zitten ze de hele reis naast elkaar op hetzelfde bankje.",
        "Ze wisselen niet van plek en de trein wordt onderweg niet gesplitst.",
        "Het is het kleine treintje dat naar het dorp van oma rijdt."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Ze zitten allebei precies bij de koppeling",
        "De trein heeft maar één wagon",
        "De trein rijdt de helft van de reis achteruit",
        "Bo zit in een trein vlak ernaast"
      ],
      "answer": 1,
      "explain": "Lees goed: de eerste en de laatste wagon kunnen dezelfde zijn. Het treintje naar oma's dorp heeft maar één wagon, dus Femke en Bo zitten gewoon samen."
    },
    "en": {
      "title": "Sharing a bench",
      "story": [
        "Femke sits in the first carriage of the train, her friend Bo in the last one.",
        "Yet they sit side by side on the same bench for the whole trip.",
        "They don't swap seats and the train is not split along the way.",
        "It is the little train that runs to Grandma's village."
      ],
      "question": "How is that possible?",
      "options": [
        "They both sit right at the coupling",
        "The train has only one carriage",
        "The train runs backwards for half the trip",
        "Bo is on a train right next to theirs"
      ],
      "answer": 1,
      "explain": "Read carefully: the first and the last carriage can be the same one. The little train to Grandma's village has a single carriage, so Femke and Bo simply sit together."
    }
  },
  {
    "id": "r026",
    "kind": "who",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "De rubberen spin",
      "story": [
        "Mama doet de broodtrommel open en gilt: er zit een grote, harige spin op het brood.",
        "Pepijn, de grootste grappenmaker van het gezin, zit met een doos vol speelgoed aan tafel.",
        "Ilse rent geschrokken de kamer uit.",
        "Pim roept vanuit de deuropening: 'Rustig maar, mam, hij is gewoon van rubber!'",
        "Pas als papa de spin oppakt, ziet de rest dat Pim gelijk heeft."
      ],
      "question": "Wie heeft de spin in de broodtrommel gelegd?",
      "options": [
        "Pepijn, de grappenmaker",
        "Pim, die in de deuropening stond",
        "Ilse, die de kamer uit rende",
        "Papa, die de spin oppakte"
      ],
      "answer": 1,
      "explain": "Pim stond in de deuropening, te ver weg om te zien dat de spin nep was. Zelfs mama, vlak erbij, dacht dat hij echt was. Pim wist het al, omdat hij hem er zelf in had gelegd."
    },
    "en": {
      "title": "The rubber spider",
      "story": [
        "Mum opens the bread box and screams: there is a big hairy spider on the bread.",
        "Pepijn, the family's biggest joker, is sitting at the table with a box full of toys.",
        "Ilse runs out of the room in fright.",
        "Pim calls from the doorway: 'Relax, Mum, it's only rubber!'",
        "Only when Dad picks the spider up does everyone else see that Pim is right."
      ],
      "question": "Who put the spider in the bread box?",
      "options": [
        "Pepijn, the joker",
        "Pim, who stood in the doorway",
        "Ilse, who ran out of the room",
        "Dad, who picked the spider up"
      ],
      "answer": 1,
      "explain": "Pim was in the doorway, too far away to see the spider was fake. Even Mum, right next to it, thought it was real. Pim already knew, because he had put it there himself."
    }
  },
  {
    "id": "r027",
    "kind": "what",
    "level": 2,
    "key": 1,
    "nl": {
      "title": "Een heet bad",
      "story": [
        "Ik neem een heet bad, maar ik word er zelf niet schoner van.",
        "Ik hang aan een touwtje, en iemand laat me een paar keer op en neer dansen.",
        "Terwijl ik baad, geef ik mijn kleur en smaak weg aan het water.",
        "Daarna ben ik zwaarder dan eerst, en gooi je me weg."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een theezakje",
        "Een koffiefilter",
        "Een washandje",
        "Een schijfje citroen"
      ],
      "answer": 0,
      "explain": "Een koffiefilter geeft ook kleur en smaak aan heet water en is daarna zwaar en nat. Het touwtje verraadt het: aan een touwtje op en neer dansen in de kop doet alleen een theezakje."
    },
    "en": {
      "title": "A hot bath",
      "story": [
        "I take a hot bath, but it doesn't make me any cleaner.",
        "I hang on a string, and someone makes me dance up and down a few times.",
        "While I bathe, I give my colour and taste away to the water.",
        "Afterwards I'm heavier than before, and you throw me away."
      ],
      "question": "What am I?",
      "options": [
        "A tea bag",
        "A coffee filter",
        "A washcloth",
        "A slice of lemon"
      ],
      "answer": 0,
      "explain": "A coffee filter also gives colour and taste to hot water and ends up heavy and wet. The string gives it away: only a tea bag dangles on a string and dances up and down in the cup."
    }
  },
  {
    "id": "r028",
    "kind": "how",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Duizend stukjes",
      "story": [
        "Opa deed een hele week over de puzzel van duizend stukjes op de eettafel.",
        "Zijn kleindochter Fenna was met precies dezelfde puzzel in vijf minuten klaar.",
        "Ze had hem nooit eerder gedaan, en niemand hielp haar.",
        "Daarna kon mama eindelijk de tafel dekken voor het eten."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Fenna haalde hem weer uit elkaar",
        "Fenna is een supersnelle puzzelaar",
        "Fenna legde alleen de laatste stukjes",
        "Het was een puzzel voor kleine kinderen"
      ],
      "answer": 0,
      "explain": "Fenna was op een andere manier klaar met de puzzel: ze haalde hem uit elkaar en deed hem in de doos. Dat mama daarna de tafel kon dekken, verraadt het: er lag geen puzzel meer."
    },
    "en": {
      "title": "A thousand pieces",
      "story": [
        "Grandpa spent a whole week on the thousand-piece puzzle on the dining table.",
        "His granddaughter Fenna was done with exactly the same puzzle in five minutes.",
        "She had never done it before, and nobody helped her.",
        "Afterwards Mum could finally set the table for dinner."
      ],
      "question": "How can that be?",
      "options": [
        "Fenna took it apart again",
        "Fenna is a super-fast puzzler",
        "Fenna only put in the last pieces",
        "It was a puzzle for small children"
      ],
      "answer": 0,
      "explain": "Fenna was done with the puzzle in another way: she took it apart and put it in the box. Mum being able to set the table afterwards gives it away: there was no puzzle left on it."
    }
  },
  {
    "id": "r029",
    "kind": "word",
    "level": 2,
    "key": 1,
    "nl": {
      "title": "Pakjes voor nummer 9",
      "story": [
        "Familie Bakker woont al jaren op nummer 6.",
        "Sinds de storm van vorige week hangt hun nummerbordje nog maar aan één schroef.",
        "Nu bellen bezorgers steeds bij hen aan met pakjes voor nummer 9.",
        "Op nummer 9, aan de overkant, woont mevrouw Kok, en haar bordje is gewoon heel."
      ],
      "question": "Waarom bellen de bezorgers bij de Bakkers aan?",
      "options": [
        "Het bordje van mevrouw Kok is weggewaaid",
        "Mevrouw Kok geeft steeds het verkeerde adres op",
        "De bezorgers zien in de regen niets",
        "Hun 6 is rondgedraaid en lijkt een 9"
      ],
      "answer": 3,
      "explain": "Het zit in één detail: het bordje hangt nog maar aan één schroef. Dan zwaait het rond, en een 6 op zijn kop is een 9. Bezorgers voor nummer 9 bellen dus bij de Bakkers."
    },
    "en": {
      "title": "Parcels for number 9",
      "story": [
        "The Bakker family has lived at number 6 for years.",
        "Since last week's storm, their house number hangs from just one screw.",
        "Now delivery drivers keep ringing their bell with parcels for number 9.",
        "Mrs Kok lives at number 9, across the street, and her sign is fine."
      ],
      "question": "Why do the drivers ring at the Bakkers' door?",
      "options": [
        "Mrs Kok's sign blew away in the storm",
        "Mrs Kok keeps giving the wrong address",
        "The drivers can't see a thing in the rain",
        "Their 6 swung round and now looks like 9"
      ],
      "answer": 3,
      "explain": "One detail does it: the sign hangs from a single screw. It swings round, and a 6 upside down is a 9. So drivers looking for number 9 ring at the Bakkers'."
    }
  },
  {
    "id": "r030",
    "kind": "who",
    "level": 2,
    "key": 0,
    "nl": {
      "title": "De geverfde bank",
      "story": [
        "Om twaalf uur verfde papa het tuinbankje groen; op het blik stond dat de verf na twee uur droog zou zijn.",
        "Daarna gingen papa en mama de hele middag naar de markt.",
        "Toen ze om vijf uur terugkwamen, stond er een smiley in de verf gedrukt, die er bij vertrek nog niet was.",
        "Fien kwam om half vier met de schoolbus thuis en zei dat de groene verf op haar mouw van de tekenles kwam.",
        "Lies was van elf tot zes op een kinderfeestje, en Bram was tot één uur thuis en ging toen naar voetbal."
      ],
      "question": "Wie heeft de smiley in de verf gedrukt?",
      "options": [
        "Fien, met verf op haar mouw",
        "Bram, die naar voetbal ging",
        "Lies, die op een feestje was",
        "Fien en Lies samen"
      ],
      "explain": "Een smiley druk je alleen in natte verf, dus tussen twaalf en twee uur. Lies was op het feestje en Fien kwam pas om half vier, toen de verf al droog was. Alleen Bram was thuis toen hij nog nat was.",
      "answer": 1
    },
    "en": {
      "title": "The painted bench",
      "story": [
        "At twelve Dad painted the garden bench green; the tin said the paint would be dry after two hours.",
        "Then Dad and Mum went to the market for the whole afternoon.",
        "When they got back at five, there was a smiley pressed into the paint that hadn't been there when they left.",
        "Fien came home on the school bus at half past three and said the green paint on her sleeve was from art class.",
        "Lies was at a birthday party from eleven until six, and Bram was home until one, then went to football."
      ],
      "question": "Who pressed the smiley into the paint?",
      "options": [
        "Fien, with paint on her sleeve",
        "Bram, who went to football",
        "Lies, who was at a party",
        "Fien and Lies together"
      ],
      "explain": "You can only press a smiley into wet paint, so between twelve and two. Lies was at the party and Fien only came at half past three, when the paint was dry. Only Bram was home while it was wet.",
      "answer": 1
    }
  },
  {
    "id": "r031",
    "kind": "what",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Aan de lijn",
      "story": [
        "Ik dans hoog in de lucht, maar ik heb geen vleugels en geen motor.",
        "Ik kan alleen blijven vliegen zolang iemand mij tegenhoudt.",
        "Op een windstille dag lig ik verveeld in de schuur.",
        "Laat je mij los, dan vlieg ik niet weg, maar val ik naar beneden."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een heliumballon",
        "Een papieren vliegtuigje",
        "Een vlieger",
        "Een paardenbloemzaadje"
      ],
      "answer": 2,
      "explain": "Een heliumballon zweeft ook aan een touwtje, maar laat je die los, dan vliegt hij weg. Een vlieger valt juist naar beneden: hij vliegt alleen omdat iemand hem tegenhoudt in de wind."
    },
    "en": {
      "title": "On a leash",
      "story": [
        "I dance high in the sky, but I have no wings and no engine.",
        "I can only keep flying as long as someone holds me back.",
        "On a still day I lie bored in the shed.",
        "If you let go of me, I don't fly away, I tumble down."
      ],
      "question": "What am I?",
      "options": [
        "A helium balloon",
        "A paper plane",
        "A kite",
        "A dandelion seed"
      ],
      "answer": 2,
      "explain": "A helium balloon also floats on a string, but let go and it flies away. A kite does the opposite and falls: it only flies because someone holds it back against the wind."
    }
  },
  {
    "id": "r032",
    "kind": "how",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Het bord werd voller",
      "story": [
        "Noor kreeg in het restaurant aan zee een grote pan voor zichzelf alleen.",
        "Ze at hem helemaal leeg, tot het allerlaatste hapje.",
        "Toch lag er na afloop veel meer op haar bord dan aan het begin.",
        "Bij elke hap klonk er een zacht tikje van iets hards op het bord."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Haar broer schoof zijn restjes op haar bord",
        "Ze kreeg na afloop nog een toetje",
        "Ze legde de lege schelpen op haar bord",
        "Ze schepte alles eerst op haar bord"
      ],
      "answer": 2,
      "explain": "Noor at mosselen uit de pan en legde elke lege schelp op haar bord. Het tikje bij elke hap is een schelp die neerkomt: zo wordt een bord voller terwijl je alles opeet."
    },
    "en": {
      "title": "A fuller plate",
      "story": [
        "At the seaside restaurant, Noor got a big pot all to herself.",
        "She ate it completely empty, down to the very last bite.",
        "Yet afterwards there was much more on her plate than at the start.",
        "With every bite came a soft tap of something hard on the plate."
      ],
      "question": "How can that be?",
      "options": [
        "Her brother pushed his leftovers onto her plate",
        "She was given a dessert afterwards",
        "She put the empty shells on her plate",
        "She first scooped everything onto her plate"
      ],
      "answer": 2,
      "explain": "Noor ate mussels from the pot and put every empty shell on her plate. The tap with each bite is a shell landing: that is how a plate gets fuller while you eat everything."
    }
  },
  {
    "id": "r033",
    "kind": "word",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Geen enkele fout",
      "story": [
        "Bij het dictee van vrijdag haalt de hele klas een tien, behalve Mees.",
        "Mees is nota bene de beste speller van de klas.",
        "Juf telt alleen fouten, en Mees heeft er geen enkele gemaakt.",
        "Na afloop had juf precies één leeg blaadje over."
      ],
      "question": "Waarom heeft Mees geen tien?",
      "options": [
        "Hij was er vrijdag niet",
        "Zijn handschrift was te slordig",
        "Hij schreef met potlood in plaats van pen",
        "Hij leverde zijn blaadje te laat in"
      ],
      "answer": 0,
      "explain": "Lees goed: geen fouten klopt, want Mees heeft het dictee niet gemaakt. Hij was er vrijdag niet, daarom bleef er één leeg blaadje over. Wie niets schrijft, maakt geen fouten."
    },
    "en": {
      "title": "Not one mistake",
      "story": [
        "In Friday's spelling test the whole class scores ten out of ten, except Mees.",
        "And Mees is the best speller in the class.",
        "The teacher only counts mistakes, and Mees didn't make a single one.",
        "Afterwards the teacher had exactly one blank sheet left over."
      ],
      "question": "Why doesn't Mees have ten out of ten?",
      "options": [
        "He wasn't there on Friday",
        "His handwriting was too messy",
        "He wrote in pencil instead of pen",
        "He handed his sheet in too late"
      ],
      "answer": 0,
      "explain": "Read carefully: no mistakes is true, because Mees never took the test. He was away on Friday, which is why one blank sheet was left over. If you write nothing, you make no mistakes."
    }
  },
  {
    "id": "r034",
    "kind": "who",
    "level": 2,
    "key": 4,
    "nl": {
      "title": "De hete ovenschaal",
      "story": [
        "Mama zet een gietijzeren schaal met verse brownies uit de oven op het tuinbankje, zonder pannenlappen in de buurt.",
        "Twee minuten later is de hele schaal weg van het bankje en vindt mama hem half leeg achter het schuurtje.",
        "Vier mensen waren buiten in de tuin en allemaal zweren ze dat ze de schaal niet hebben aangeraakt.",
        "Ties schopte een bal, Noor gaf de tulpen water, opa snoeide de stekelige rozen en Floor las in de hangmat.",
        "Wanneer mama de schaal wil optillen, trekt ze haar handen terug omdat de ijzeren handvatten nog gloeiend heet zijn."
      ],
      "question": "Wie heeft de schaal achter het schuurtje verstopt?",
      "options": [
        "Ties, die met zijn voetbal speelde",
        "Opa, die de stekelige rozen snoeide",
        "Noor, die de tulpen water gaf",
        "Floor, die in de hangmat las"
      ],
      "answer": 1,
      "explain": "De ijzeren handvatten waren zonder pannenlappen veel te heet voor blote handen. Alleen opa droeg dikke handschoenen voor de stekelige rozen."
    },
    "en": {
      "title": "The hot baking dish",
      "story": [
        "Mum sets a cast-iron dish of fresh brownies from the oven on the garden bench, with no pot-holders nearby.",
        "Two minutes later, the whole dish has vanished from the bench and Mum finds it half empty behind the shed.",
        "Four people were out in the garden, and all four swear they never touched the baking dish.",
        "Ties was kicking a ball, Noor was watering tulips, Grandpa was pruning thorny roses and Floor was reading in the hammock.",
        "When Mum tries to lift the dish, she pulls her hands back because the iron handles are still scorching hot."
      ],
      "question": "Who hid the baking dish behind the shed?",
      "options": [
        "Ties, who was kicking a ball",
        "Grandpa, who was pruning thorny roses",
        "Noor, who was watering the tulips",
        "Floor, who was reading in the hammock"
      ],
      "answer": 1,
      "explain": "With no pot-holders nearby, the scorching iron handles were too hot for bare hands. Only Grandpa wore thick gloves to prune thorny roses."
    }
  },
  {
    "id": "r035",
    "kind": "what",
    "level": 2,
    "key": 1,
    "nl": {
      "title": "Altijd onderweg, nooit weg",
      "story": [
        "Ik loop de hele dag, maar ik kom geen centimeter vooruit.",
        "Ik breng mensen naar boven, maar zelf ga ik nooit mee.",
        "Ik heb treden, maar niemand hoeft zijn benen te gebruiken.",
        "Wie tegen mijn richting in loopt, blijft precies op dezelfde plek."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een lift",
        "Een roltrap",
        "Een trap",
        "Een loopband in de sportschool"
      ],
      "answer": 1,
      "explain": "Een loopband laat je ook lopen zonder vooruit te komen, en een lift brengt je ook naar boven. Maar een lift gaat zelf mee. Mensen naar boven brengen en zelf op zijn plek blijven: een roltrap."
    },
    "en": {
      "title": "Always moving, never gone",
      "story": [
        "I walk all day, but I never get a centimetre further.",
        "I carry people upstairs, but I never go up with them myself.",
        "I have steps, but nobody has to use their legs.",
        "Anyone who walks against me stays exactly where they are."
      ],
      "question": "What am I?",
      "options": [
        "A lift",
        "An escalator",
        "A staircase",
        "A treadmill at the gym"
      ],
      "answer": 1,
      "explain": "A treadmill also lets you walk without getting anywhere, and a lift also takes you up. But a lift goes up with you. Carrying people upstairs while staying in place itself: an escalator."
    }
  },
  {
    "id": "r036",
    "kind": "how",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Lezen in het donker",
      "story": [
        "Tante Nel leent een opvallend dikke detective uit een speciale kast in de bibliotheek.",
        "Die avond valt door onweer alle stroom uit, zodat de woonkamer zonder kaarsen of telefoons pikkedonker wordt.",
        "Terwijl iedereen in het donker wacht, slaat tante Nel rustig bladzijde na bladzijde om en vertelt later het hele hoofdstuk na.",
        "Zodra het licht weer aangaat, schuift ze een boekenlegger tussen de zware bladen en wrijft even in haar vermoeide vingertoppen."
      ],
      "question": "Hoe kon tante Nel een nieuw hoofdstuk lezen in een pikkedonkere kamer?",
      "options": [
        "Ze luisterde stiekem naar een luisterboek",
        "Haar ogen raakten snel gewend aan het donker",
        "Ze las een boek geschreven in braille",
        "Iemand had haar het hoofdstuk al verteld"
      ],
      "answer": 2,
      "explain": "Het dikke boek uit de speciale kast en haar vermoeide vingertoppen verraden het: tante Nel las met haar vingers in braille."
    },
    "en": {
      "title": "Reading in the dark",
      "story": [
        "Aunt Nel borrows an unusually thick detective novel from a special shelf at the library.",
        "That night a storm cuts all the power, leaving the lounge pitch dark with no candles or phones.",
        "While everyone else waits in the dark, Aunt Nel quietly turns page after page and later retells the whole chapter.",
        "When the lights come back on, she slips a bookmark between the heavy pages and rubs her tired fingertips."
      ],
      "question": "How could Aunt Nel read a new chapter in a pitch-dark room?",
      "options": [
        "She was secretly listening to an audiobook",
        "Her eyes adjusted quickly to the darkness",
        "She was reading a book in Braille",
        "Someone had told her the chapter earlier"
      ],
      "answer": 2,
      "explain": "The unusually thick book from a special shelf and her tired fingertips give it away: Aunt Nel was reading in Braille."
    }
  },
  {
    "id": "r037",
    "kind": "word",
    "level": 2,
    "key": 0,
    "nl": {
      "title": "Op één na",
      "story": [
        "In de klas van Daan stemt elk kind op één klasgenoot voor de leerlingenraad, en op jezelf stemmen mag niet.",
        "Daan krijgt alle stemmen, op één na.",
        "Hij is apetrots en zegt dat meer echt niet had gekund.",
        "Iedereen was er en elke stem is goed geteld."
      ],
      "question": "Van wie kreeg Daan geen stem?",
      "options": [
        "Van zijn beste vriend",
        "Van de juf",
        "Van zichzelf",
        "Van een klasgenoot die er niet was"
      ],
      "answer": 2,
      "explain": "Lees goed: op jezelf stemmen mag niet. De ene stem die Daan mist, is dus zijn eigen stem. Alle anderen stemden op hem, meer kon echt niet."
    },
    "en": {
      "title": "All but one",
      "story": [
        "In Daan's class every child votes for one classmate for the school council, and you may not vote for yourself.",
        "Daan gets every vote but one.",
        "He is thrilled and says he could not possibly have done better.",
        "Everyone was there and every vote was counted correctly."
      ],
      "question": "Whose vote did Daan not get?",
      "options": [
        "His best friend's",
        "The teacher's",
        "His own",
        "A classmate who was absent"
      ],
      "answer": 2,
      "explain": "Read carefully: you may not vote for yourself. So the one vote Daan is missing is his own. Everyone else voted for him; he really could not do better."
    }
  },
  {
    "id": "r038",
    "kind": "who",
    "level": 2,
    "key": 1,
    "nl": {
      "title": "Het blauwe gras",
      "story": [
        "Op de laatste schooldag ligt er een tekening zonder naam op het bureau van juf: een wei met koeien en een zon.",
        "De lucht is blauw, maar het gras ook, met hier en daar wat geel eroverheen gekleurd.",
        "Daan, de beste tekenaar van de klas, zegt dat hij juf al een kaart heeft gegeven.",
        "Sara laat trots haar nieuwe doos met vierentwintig kleurpotloden zien.",
        "Liv moppert al de hele week dat haar groene potlood zoek is."
      ],
      "question": "Wie heeft de tekening voor juf gemaakt?",
      "options": [
        "Daan, de beste tekenaar van de klas",
        "Sara, met haar nieuwe potloden",
        "Daan en Sara samen",
        "Liv, die al de hele week moppert"
      ],
      "explain": "Wie geen groen potlood heeft, kleurt het gras blauw met wat geel erover, om er toch groen van te maken. Daan en Sara hebben kleuren genoeg. Alleen Liv mist haar groene potlood.",
      "answer": 3
    },
    "en": {
      "title": "The blue grass",
      "story": [
        "On the last day of school there is an unsigned drawing on the teacher's desk: a meadow with cows and a sun.",
        "The sky is blue, but so is the grass, with a bit of yellow coloured over it here and there.",
        "Daan, the best artist in the class, says he has already given the teacher a card.",
        "Sara proudly shows off her new box of twenty-four coloured pencils.",
        "Liv has been grumbling all week that her green pencil is missing."
      ],
      "question": "Who made the drawing for the teacher?",
      "options": [
        "Daan, the best artist in the class",
        "Sara, with her new pencils",
        "Daan and Sara together",
        "Liv, who has been grumbling all week"
      ],
      "explain": "Without a green pencil, you colour the grass blue with some yellow on top, to turn it green after all. Daan and Sara have plenty of colours. Only Liv is missing her green pencil.",
      "answer": 3
    }
  },
  {
    "id": "r039",
    "kind": "how",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Meteen aan de beurt",
      "story": [
        "Om negen uur stapt Daan de volle bakkerij binnen, kijkt rond en loopt meteen weer naar buiten richting de groenteboer.",
        "Tien minuten later keert Daan terug naar de bakkerij, waar nog steeds twaalf klanten voor de toonbank wachten.",
        "Hij gaat rustig helemaal achteraan staan, zegt geen woord tegen iemand en dringt nergens voor.",
        "Even later piept het rode scherm boven het broodrek, steekt Daan een gekreukt papiertje op en helpt de bakker hem als eerste."
      ],
      "question": "Hoe kwam Daan meteen aan de beurt zonder voor te dringen?",
      "options": [
        "Hij liet de bon van een bestelling zien",
        "Een andere klant gaf hem haar nummertje",
        "De twaalf klanten wachtten op vers gebak",
        "Hij trok al een nummertje bij zijn eerste bezoek"
      ],
      "answer": 3,
      "explain": "Toen Daan om negen uur even binnenliep, trok hij alvast een volgnummertje. Na zijn boodschap naast de deur was precies zijn nummer aan de beurt."
    },
    "en": {
      "title": "Served right away",
      "story": [
        "At nine o'clock, Daan steps into the crowded bakery, glances around and walks straight back out to the greengrocer's.",
        "Ten minutes later, Daan returns to the bakery, where twelve customers are still waiting in front of the counter.",
        "He stands calmly right at the back, does not say a word to anyone and never pushes ahead.",
        "Seconds later, the red screen above the bread rack beeps, Daan raises a crumpled paper slip and the baker serves him first."
      ],
      "question": "How was Daan served first without jumping the queue?",
      "options": [
        "He showed a receipt for a pre-order",
        "Another shopper gave him her queue ticket",
        "The twelve shoppers were waiting for cakes",
        "He pulled a ticket on his first visit"
      ],
      "answer": 3,
      "explain": "When Daan popped inside at nine, he pulled a queue ticket first. Ten minutes later he returned right as his number beeped."
    }
  },
  {
    "id": "r040",
    "kind": "word",
    "level": 2,
    "key": 1,
    "nl": {
      "title": "Boven en onder",
      "story": [
        "Lotte woont boven de bakker.",
        "Toch woont ze ook onder de bakker.",
        "Er is maar één bakker in het gebouw, en het heeft drie verdiepingen.",
        "Elke ochtend om vier uur hoort Lotte boven haar hoofd een wekker, en even later ruikt ze vers brood van beneden."
      ],
      "question": "Hoe kan Lotte boven én onder de bakker wonen?",
      "options": [
        "De bakker woont in de kelder onder de winkel",
        "Beneden is zijn winkel, boven woont hij zelf",
        "Lotte slaapt in de kelder van de bakkerij",
        "Er wonen twee bakkers in het gebouw"
      ],
      "answer": 1,
      "explain": "Lees goed: de bakker betekent twee keer iets anders. Beneden zit de winkel van de bakker, boven woont de bakker zelf. Lotte woont op de middelste verdieping, ertussenin."
    },
    "en": {
      "title": "Above and below",
      "story": [
        "Lotte lives above the baker's.",
        "Yet she also lives below the baker.",
        "There is only one baker in the building, and it has three floors.",
        "Every morning at four Lotte hears an alarm clock above her head, and soon after she smells fresh bread from downstairs."
      ],
      "question": "How can Lotte live both above and below the baker?",
      "options": [
        "The baker lives in the cellar below the shop",
        "His shop is downstairs, he lives upstairs",
        "Lotte sleeps in the bakery's cellar",
        "Two bakers live in the building"
      ],
      "answer": 1,
      "explain": "Read carefully: the baker means two different things. Downstairs is the baker's shop, upstairs lives the baker himself. Lotte lives on the middle floor, in between."
    }
  },
  {
    "id": "r041",
    "kind": "who",
    "level": 2,
    "key": 4,
    "nl": {
      "title": "De bonbondoos",
      "story": [
        "Oma bewaart een doos bonbons met het deksel erop in de kast in de voorkamer, voor als er visite komt.",
        "Na de lunch ziet ze dat er een paar ontbreken, en in de keuken vraagt ze de kleinkinderen wie eraan heeft gezeten.",
        "Rik heeft een chocoladesnor van het ijsje dat hij op de markt kreeg.",
        "Yara zegt dat ze van bonbons buikpijn krijgt en ze nooit eet.",
        "Esmee zegt: 'Ik niet, oma, en waarom zou iemand er nou drie pakken?'"
      ],
      "question": "Wie heeft de bonbons gepakt?",
      "options": [
        "Rik, met zijn chocoladesnor",
        "Yara, die buikpijn krijgt",
        "Esmee, die oma een vraag stelt",
        "Rik en Yara samen"
      ],
      "answer": 2,
      "explain": "Oma zei alleen dat er een paar ontbraken, en de doos zit dicht in de kast in een andere kamer. Toch noemt Esmee meteen het precieze aantal: drie. Riks snor komt gewoon van zijn ijsje."
    },
    "en": {
      "title": "The box of chocolates",
      "story": [
        "Grandma keeps a box of chocolates, lid on, in the cupboard in the front room, for when visitors come.",
        "After lunch she notices a few are missing, and in the kitchen she asks the grandchildren who has been at them.",
        "Rik has a chocolate moustache from the ice cream he got at the market.",
        "Yara says chocolates give her a stomach ache and she never eats them.",
        "Esmee says: 'Not me, Grandma, and why would anyone take three anyway?'"
      ],
      "question": "Who took the chocolates?",
      "options": [
        "Rik, with his chocolate moustache",
        "Yara, who gets a stomach ache",
        "Esmee, who asks Grandma a question",
        "Rik and Yara together"
      ],
      "answer": 2,
      "explain": "Grandma only said a few were missing, and the box is closed in a cupboard in another room. Yet Esmee names the exact number straight away: three. Rik's moustache is just from his ice cream."
    }
  },
  {
    "id": "r042",
    "kind": "what",
    "level": 2,
    "key": 1,
    "nl": {
      "title": "Tussen de bladzijden",
      "story": [
        "Ik woon tussen de bladzijden, maar ik heb nog nooit een woord gelezen.",
        "Ik weet altijd waar jij gebleven bent, ook als je het zelf vergeten bent.",
        "Ik ben dun en plat, en je kunt me uit het ene boek halen en in het andere leggen.",
        "Als het verhaal uit is, mag ik eruit."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een ezelsoor",
        "Een gedroogd bloemetje",
        "De inhoudsopgave",
        "Een boekenlegger"
      ],
      "answer": 3,
      "explain": "Een ezelsoor onthoudt ook waar je was, maar zit vast aan één bladzijde. Een gedroogd bloemetje is plat en verhuisbaar, maar weet niet waar je bleef. Allebei tegelijk: een boekenlegger."
    },
    "en": {
      "title": "Between the pages",
      "story": [
        "I live between the pages, but I've never read a word.",
        "I always know where you stopped, even when you've forgotten.",
        "I'm thin and flat, and you can take me out of one book and put me into another.",
        "When the story is finished, I'm allowed out."
      ],
      "question": "What am I?",
      "options": [
        "A dog-eared corner",
        "A pressed flower",
        "The table of contents",
        "A bookmark"
      ],
      "answer": 3,
      "explain": "A dog-eared corner also remembers where you were, but it is stuck to one page. A pressed flower is flat and movable, but doesn't know where you stopped. Both at once: a bookmark."
    }
  },
  {
    "id": "r043",
    "kind": "how",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Plotseling alles uit",
      "story": [
        "Bij het inchecken in het grote vakantiehotel krijgt de familie maar één plastic kamerpas voor hun kamer op de vierde verdieping.",
        "Die avond ligt mama rustig op bed te lezen terwijl papa op de gang een flesje water uit de automaat gaat halen.",
        "Precies wanneer papa bij de deur staat om te vertrekken, gaan het leeslampje, de tv en de airco in één keer uit.",
        "Op de helder verlichte gang ziet mama hem de deur dichtdoen, en pas drie minuten later bij zijn terugkomst springt alles weer aan."
      ],
      "question": "Hoe gingen het licht, de tv en de airco plotseling allemaal tegelijk uit?",
      "options": [
        "Een bewegingssensor merkte mama niet meer op",
        "Papa nam de enige kamerpas uit de houder",
        "De stroom stopt zolang de deur openstaat",
        "De stroom in de kamer heeft een tijdklok"
      ],
      "answer": 1,
      "explain": "Ze hadden maar één kamerpas, die in de houder bij de deur de stroom inschakelde. Toen papa de pas meenam naar de gang, viel alles uit tot hij terugkwam."
    },
    "en": {
      "title": "Everything switched off",
      "story": [
        "At check-in at the big holiday hotel, the family is given just one plastic key card for their fourth-floor room.",
        "That evening, Mum lies calmly reading in bed while Dad heads into the corridor to fetch a bottle of water.",
        "Right as Dad stands by the door to leave, the reading lamp, the television and the air conditioning all switch off together.",
        "In the lit corridor, Mum sees him shut the door, and only when he returns three minutes later does everything spring back on."
      ],
      "question": "How did the lamp, TV and air conditioning all switch off at once?",
      "options": [
        "A motion sensor stopped noticing Mum in bed",
        "Dad pulled the only key card from its slot",
        "Power shuts off while the door is open",
        "The room electricity runs on a fixed timer"
      ],
      "answer": 1,
      "explain": "They had only one key card, slotted by the door to power the room. Taking it to get back in cut everything off until he returned, while the lit corridor rules out a power cut."
    }
  },
  {
    "id": "r044",
    "kind": "word",
    "level": 2,
    "key": 2,
    "nl": {
      "title": "De gemiste veerboot",
      "story": [
        "Op zondagavond fietst Ties met zijn weekendtas haastig naar de haven en stuurt onderweg vlug een berichtje naar zijn oma op het eiland.",
        "Precies om acht uur schiet hij hijgend de kade op, maar de loopplank is al omhoog en de boot vaart voor zijn neus weg.",
        "Op het bord bij het loket leest hij dat dit de laatste veerboot vanaf het eiland was en dat de volgende pas maandagochtend vaart.",
        "Zuchtend draait Ties zijn fiets om, maar tien minuten later zit hij toch droog bij zijn oma op het eiland aan de warme soep."
      ],
      "question": "Hoe zat Ties tien minuten later toch bij zijn oma op het eiland?",
      "options": [
        "Een snelle watertaxi bracht hem naar de overkant",
        "Hij fietste via een brug naar het eiland",
        "Ties was al de hele tijd op het eiland",
        "Oma haalde hem op met haar eigen bootje"
      ],
      "answer": 2,
      "explain": "Kijk naar het kleine woordje ‘vanaf’: het was de laatste veerboot vanaf het eiland. Ties probeerde dus te vertrekken, was al op het eiland en fietste gewoon terug naar oma."
    },
    "en": {
      "title": "The missed ferry",
      "story": [
        "On Sunday evening, Ties cycles hurriedly to the harbour with his weekend bag, quickly texting his grandma on the island along the way.",
        "At eight sharp he sprints onto the quay, but the gangway is already up and the ferry pulls away right before his eyes.",
        "On the board by the ticket booth, he reads that this was the last ferry from the island and the next sails Monday morning.",
        "Sighing, Ties turns his bike around, yet ten minutes later he is sitting dry at his grandma's on the island eating warm soup."
      ],
      "question": "How was Ties sitting at his grandma's on the island ten minutes later?",
      "options": [
        "A fast water taxi carried him across",
        "He cycled across a bridge to the island",
        "Ties was on the island the whole time",
        "Grandma picked him up in her own boat"
      ],
      "answer": 2,
      "explain": "Spot the tiny word ‘from’: it was the last ferry from the island. Ties was trying to leave after his weekend stay, so he simply cycled back to Grandma's."
    }
  },
  {
    "id": "r045",
    "kind": "who",
    "level": 2,
    "key": 4,
    "nl": {
      "title": "De bruine envelop",
      "story": [
        "Voor hij naar zijn werk gaat, legt papa een dichte bruine envelop zonder adres of logo op het haltafeltje.",
        "Bij het eten ziet papa een scheurtje bij de opnieuw dichtgeplakte klep en vraagt hij wie er stiekem in heeft gekeken.",
        "Mama lacht dat ze rekeningen negeert, Bram gokt op een schoolbrief en Noor zegt dat ze de hal niet in kwam.",
        "Oom Wim haalt zijn schouders op en zegt: ‘Waarom zou ik saaie vakantiebrochures openmaken?’",
        "Papa glimlacht rustig, scheurt de envelop open en schuift vier kleurrijke folders van een camping in Frankrijk op tafel."
      ],
      "question": "Wie heeft de bruine envelop stiekem opengemaakt?",
      "options": [
        "Mama, die dacht aan een rekening",
        "Bram, die gokte op een schoolbrief",
        "Noor, die zei dat ze buiten de hal bleef",
        "Oom Wim, die vakantiebrochures noemde"
      ],
      "answer": 3,
      "explain": "Op de dichte envelop stond geen adres of logo. Alleen iemand die al stiekem naar binnen keek, kon weten dat er vakantiebrochures in zaten."
    },
    "en": {
      "title": "The brown envelope",
      "story": [
        "Before heading to work, Dad leaves a closed plain brown envelope with no address or logo on the hall table.",
        "At dinner, Dad notices a tiny tear by the re-glued flap and asks who secretly peeked inside.",
        "Mum laughs that she ignores bills, Bram guesses a school letter and Noor says she never went into the hall.",
        "Uncle Wim shrugs and says: ‘Why on earth would I open boring holiday brochures?’",
        "Dad smiles quietly, tears the envelope open and slides four glossy brochures for a campsite in France onto the table."
      ],
      "question": "Who secretly opened the brown envelope?",
      "options": [
        "Mum, who guessed a phone bill",
        "Bram, who guessed a school letter",
        "Noor, who claims she avoided the hall",
        "Uncle Wim, who mentioned holiday brochures"
      ],
      "answer": 3,
      "explain": "The closed envelope had no address or logo on it. Only someone who had already peeked inside could know it held holiday brochures."
    }
  },
  {
    "id": "r046",
    "kind": "what",
    "level": 2,
    "key": 2,
    "nl": {
      "title": "Beleefd opstaan",
      "story": [
        "Ik lig de hele dag op mijn rug, en fietsers rijden gewoon over mij heen.",
        "Mijn voeten staan in het water, maar ik heb nog nooit gezwommen.",
        "Komt er een hoge gast langs, dan sta ik beleefd op en moeten alle fietsers wachten.",
        "Zodra de gast voorbij is, ga ik weer liggen."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een slagboom",
        "Een vaste brug",
        "Een ophaalbrug",
        "Een sluis"
      ],
      "answer": 2,
      "explain": "Een slagboom gaat ook omhoog en laat mensen wachten, maar niemand fietst eroverheen. Een vaste brug staat met zijn voeten in het water, maar staat nooit op. Opstaan voor een hoge boot: een ophaalbrug."
    },
    "en": {
      "title": "Politely standing up",
      "story": [
        "I lie on my back all day, and cyclists ride right over me.",
        "My feet are in the water, but I've never swum.",
        "When a tall guest comes by, I politely stand up and all the cyclists have to wait.",
        "As soon as the guest has passed, I lie down again."
      ],
      "question": "What am I?",
      "options": [
        "A barrier arm",
        "A fixed bridge",
        "A drawbridge",
        "A canal lock"
      ],
      "answer": 2,
      "explain": "A barrier arm also lifts and makes people wait, but nobody cycles over it. A fixed bridge has its feet in the water but never stands up. Standing up for a tall boat: a drawbridge."
    }
  },
  {
    "id": "r047",
    "kind": "how",
    "level": 3,
    "key": 4,
    "nl": {
      "title": "De verdwenen handtas",
      "story": [
        "Op oma's verjaardag neemt de familie de lift naar een rond restaurant boven in een hoge toren.",
        "Ze gaan aan een raamtafel zitten met uitzicht op de haven, en oma zet haar rode handtas op de houten vensterbank.",
        "Tijdens de hele maaltijd blijft iedereen rustig aan tafel zitten terwijl ze gezellig kletsen en soep eten.",
        "Een halfuur later reikt oma opzij naar haar tas, maar de vensterbank naast haar stoel is helemaal leeg.",
        "Verbaasd kijkt ze naar buiten: de haven is weg en ze ziet het station aan de andere kant van de stad."
      ],
      "question": "Wat is er met oma's rode handtas gebeurd?",
      "options": [
        "Een ober zette de tas ergens anders neer",
        "De tas gleed achter haar stoel op de grond",
        "Haar kleinzoon verstopte de tas onder zijn jas",
        "De restaurantvloer draaide langzaam van de tas weg"
      ],
      "answer": 3,
      "explain": "Het ronde torenrestaurant heeft een draaiende vloer, terwijl de buitenmuur met vensterbank stilstaat. Daardoor draaide hun tafel weg van oma's tas en het havenuitzicht."
    },
    "en": {
      "title": "The vanished handbag",
      "story": [
        "On Grandma's birthday, the family takes the lift to a round restaurant at the top of a tall tower.",
        "They sit at a window table overlooking the harbour, and Grandma sets her red handbag on the wooden windowsill.",
        "During the whole meal, nobody gets up from the table while they chat happily over their soup.",
        "Half an hour later, Grandma reaches sideways for her bag, only to find the windowsill beside her chair completely empty.",
        "Surprised, she looks outside: the harbour is gone, and she sees the train station on the far side of town."
      ],
      "question": "What happened to Grandma's red handbag?",
      "options": [
        "A waiter moved her bag somewhere else",
        "The bag slipped behind her chair to the floor",
        "Her grandson hid the bag under his coat",
        "The restaurant floor slowly rotated away from it"
      ],
      "answer": 3,
      "explain": "The round tower restaurant has a revolving floor while the outer wall and windowsill stay still. Their table slowly turned away from both the harbour and Grandma's bag."
    }
  },
  {
    "id": "r048",
    "kind": "word",
    "level": 3,
    "key": 0,
    "nl": {
      "title": "Drie keer raak",
      "story": [
        "In de finale schiet het team van Mees de bal drie keer in het net.",
        "Het andere team doet dat maar één keer.",
        "Toch verliest het team van Mees met 1-3.",
        "Er waren geen strafschoppen en de scheidsrechter keurde elk doelpunt goed.",
        "Hun eigen keeper had het die middag drukker dan ooit."
      ],
      "question": "Hoe kan het team van Mees verliezen?",
      "options": [
        "Twee doelpunten werden later afgekeurd",
        "Ze verloren na strafschoppen",
        "Twee keer schoten ze in hun eigen doel",
        "De tegenstander scoorde nog in de verlenging"
      ],
      "answer": 2,
      "explain": "Lees goed: er staat niet in wélk net. Het team van Mees schoot één keer in het doel van de tegenstander en twee keer in het eigen doel. Met het ene doelpunt van de tegenstander wordt dat 1-3."
    },
    "en": {
      "title": "Three in the net",
      "story": [
        "In the final, Mees's team kicks the ball into the net three times.",
        "The other team does that only once.",
        "Still, Mees's team loses 1-3.",
        "There were no penalties and the referee allowed every goal.",
        "Their own goalkeeper was busier that afternoon than ever before."
      ],
      "question": "How can Mees's team lose?",
      "options": [
        "Two goals were disallowed later",
        "They lost on penalties",
        "Twice they shot into their own goal",
        "The other team scored again in extra time"
      ],
      "answer": 2,
      "explain": "Read carefully: it never says which net. Mees's team scored once in the other team's goal and twice in their own. Add the other team's one goal and it is 1-3."
    }
  },
  {
    "id": "r049",
    "kind": "who",
    "level": 3,
    "key": 2,
    "nl": {
      "title": "De verschoven muis",
      "story": [
        "Papa ziet dat er stiekem op zijn computer is gespeeld: er staat nog een spelletje open.",
        "Sven, die altijd om de computer zeurt, schiet en schrijft met rechts, en zegt dat hij aan het voetballen was.",
        "Aan tafel zit Lot zoals altijd links van Ward, zodat hun ellebogen niet tegen elkaar stoten.",
        "Ward zegt dat hij de hele middag op zijn kamer met Lego bouwde.",
        "De muis ligt nu aan de linkerkant van het toetsenbord, terwijl papa hem altijd rechts legt."
      ],
      "question": "Wie heeft er op papa's computer gespeeld?",
      "options": [
        "Lot, die naast Ward zit",
        "Sven, die altijd om de computer zeurt",
        "Ward, die met Lego bouwde",
        "Sven en Ward samen"
      ],
      "explain": "De muis ligt links, dus de speler is linkshandig. Sven doet alles met rechts. Lot zit links van Ward zodat hun ellebogen niet botsen: dat lukt alleen als zij links is en Ward rechts.",
      "answer": 0
    },
    "en": {
      "title": "The moved mouse",
      "story": [
        "Dad notices that someone has secretly been playing on his computer: a game is still open.",
        "Sven, who is always nagging about the computer, kicks and writes with his right, and says he was playing football.",
        "At the table Lot always sits on Ward's left, so that their elbows don't bump.",
        "Ward says he spent the whole afternoon building Lego in his room.",
        "The mouse is now on the left of the keyboard, while Dad always keeps it on the right."
      ],
      "question": "Who was playing on Dad's computer?",
      "options": [
        "Lot, who sits next to Ward",
        "Sven, who always nags about the computer",
        "Ward, who was building Lego",
        "Sven and Ward together"
      ],
      "explain": "The mouse is on the left, so the player is left-handed. Sven does everything with his right. Lot sits on Ward's left so their elbows don't bump, which only works if she is left-handed and Ward is not.",
      "answer": 0
    }
  },
  {
    "id": "r050",
    "kind": "what",
    "level": 3,
    "key": 3,
    "nl": {
      "title": "Besmettelijk maar onschuldig",
      "story": [
        "Ik ben besmettelijk, maar geen dokter heeft ooit een medicijn tegen mij gezocht.",
        "Ik spring van het ene gezicht naar het andere, dwars door een stille kamer.",
        "Ik zet je mond wijd open, maar er komt geen woord uit.",
        "Ik kom het liefst op bezoek als je moe bent of je verveelt.",
        "Zelfs wie over mij leest, krijgt mij soms al."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een gaap",
        "Een lachbui",
        "Een glimlach",
        "Een nies"
      ],
      "answer": 0,
      "explain": "Een lachbui en een glimlach zijn ook besmettelijk en springen van gezicht naar gezicht. Maar wat komt vooral als je moe bent of je verveelt? Een gaap. Grote kans dat je er nu zelf een voelt aankomen."
    },
    "en": {
      "title": "Catching but harmless",
      "story": [
        "I'm contagious, but no doctor has ever looked for a medicine against me.",
        "I jump from one face to the next, straight across a silent room.",
        "I open your mouth wide, but not a word comes out.",
        "I like to visit most when you're tired or bored.",
        "Even someone reading about me sometimes catches me."
      ],
      "question": "What am I?",
      "options": [
        "A yawn",
        "A fit of giggles",
        "A smile",
        "A sneeze"
      ],
      "answer": 0,
      "explain": "A fit of giggles and a smile are also catching and jump from face to face. But what visits most when you're tired or bored? A yawn. Chances are you can feel one coming right now."
    }
  },
  {
    "id": "r051",
    "kind": "how",
    "level": 3,
    "key": 4,
    "nl": {
      "title": "Gestopt zonder remmen",
      "story": [
        "Op dinsdagmiddag rijdt de achttienjarige Sem door het rustige dorp, met Karin naast hem op de passagiersstoel.",
        "Vlak voor een zebrapad stuitert plotseling een losse voetbal de weg op en verstijft Sem van schrik.",
        "Zijn rechtervoet blijft stijf op het gaspedaal staan en zijn beide handen blijven geklemd aan het stuur.",
        "Niemand trekt aan de handrem en de oude auto heeft geen automatische remsensoren.",
        "Toch staat de auto keurig stil voor de witte strepen, waarna Karin even in het extra spiegeltje boven haar zonneklep kijkt."
      ],
      "question": "Hoe kon de auto toch op tijd stoppen voor het zebrapad?",
      "options": [
        "De weg liep daar steil omhoog",
        "Karin zette de versnelling in zijn achteruit",
        "Karin remde met dubbele lespedalen",
        "Sem liet het gas los en rolde zacht uit"
      ],
      "answer": 2,
      "explain": "De achttienjarige Sem had rijles en Karin was zijn instructeur. Haar extra spiegeltje verraadt de lesauto met dubbele pedalen aan haar kant."
    },
    "en": {
      "title": "Stopped without braking",
      "story": [
        "On Tuesday afternoon, eighteen-year-old Sem drives through the quiet village, with Karin sitting in the passenger seat beside him.",
        "Just before a zebra crossing, a stray football suddenly bounces into the road and Sem freezes in surprise.",
        "His right foot stays frozen on the accelerator, and both hands stay glued tightly to the steering wheel.",
        "Neither of them touches the handbrake, and the old hatchback has no automatic braking sensors.",
        "Yet the car halts smoothly before the white stripes, and Karin glances into the extra little mirror clipped above her visor."
      ],
      "question": "How did the car still stop in time before the crossing?",
      "options": [
        "The road climbed steeply uphill there",
        "Karin shifted the gear into reverse",
        "Karin braked with dual instructor pedals",
        "Sem let off the gas and coasted gently"
      ],
      "answer": 2,
      "explain": "Eighteen-year-old Sem was on a driving lesson with Karin. Her extra passenger-side mirror reveals the driving-school car with dual pedals."
    }
  },
  {
    "id": "r052",
    "kind": "word",
    "level": 3,
    "key": 2,
    "nl": {
      "title": "Vertraging",
      "story": [
        "Ruben wil naar oma met de trein van half elf.",
        "Er rijdt elk half uur een trein, en Ruben staat al om tien over tien op het perron.",
        "De trein waar hij instapt, heeft een kwartier vertraging.",
        "Toch stapt hij een kwartier eerder dan gepland uit op het station van oma.",
        "Hij stapte niet over en de trein reed niet harder dan normaal."
      ],
      "question": "Hoe komt Ruben door een vertraagde trein juist eerder aan?",
      "options": [
        "Hij stapte in de trein van tien uur",
        "De trein haalde de vertraging onderweg in",
        "De trein van half elf vertrok te vroeg",
        "Hij stapte een station eerder uit"
      ],
      "answer": 0,
      "explain": "Lees goed: de trein waar hij instapt, is niet die van half elf. Het is de trein van tien uur, die door een kwartier vertraging pas om kwart over tien vertrekt. Zo komt Ruben juist eerder aan."
    },
    "en": {
      "title": "Running late",
      "story": [
        "Ruben wants to visit Grandma on the half past ten train.",
        "A train runs every half hour, and Ruben is on the platform by ten past ten.",
        "The train he gets on is running a quarter of an hour late.",
        "Still, he steps off at Grandma's station a quarter of an hour earlier than planned.",
        "He didn't change trains, and the train went no faster than usual."
      ],
      "question": "How does a delayed train get Ruben there early?",
      "options": [
        "He boarded the ten o'clock train",
        "The train made up the delay on the way",
        "The half past ten train left too early",
        "He got off one station early"
      ],
      "answer": 0,
      "explain": "Read carefully: the train he gets on is not the half past ten. It is the ten o'clock train, a quarter of an hour late, so it leaves at quarter past ten. That delay gets Ruben there early."
    }
  },
  {
    "id": "r053",
    "kind": "who",
    "level": 3,
    "key": 5,
    "nl": {
      "title": "De chocoladekransjes",
      "story": [
        "In de kerstboom hangen chocoladekransjes, van de onderste takken tot vlak onder de piek.",
        "Op eerste kerstdag ontdekt mama dat er een heleboel weg zijn.",
        "De kleine Jasmijn heeft chocolade op haar wangen, van haar boterham met chocopasta.",
        "Ward en Lot zweren dat ze er niet aan hebben gezeten.",
        "Papa schudt zijn hoofd en zegt lachend: 'Die kinderen ook.'",
        "Alle kransjes onderaan hangen er nog, alleen de bovenste takken zijn leeg."
      ],
      "question": "Wie heeft de kransjes opgegeten?",
      "options": [
        "Jasmijn, met chocolade op haar wangen",
        "Ward, die zweert dat hij het niet was",
        "Lot, die zweert dat zij het niet was",
        "Papa, die de kinderen de schuld geeft"
      ],
      "answer": 3,
      "explain": "Kijk waar de kransjes weg zijn: alleen bovenin, terwijl de onderste takken nog vol hangen. Een kind pakt eerst wat laag hangt. Alleen een volwassene kan zo makkelijk bij de bovenste takken."
    },
    "en": {
      "title": "The chocolate rings",
      "story": [
        "Chocolate rings hang in the Christmas tree, from the lowest branches to just below the star.",
        "On Christmas Day, Mum discovers that lots of them are gone.",
        "Little Jasmijn has chocolate on her cheeks from her chocolate-spread sandwich.",
        "Ward and Lot swear they haven't touched them.",
        "Dad shakes his head and laughs: 'Those kids, honestly.'",
        "All the rings at the bottom are still there; only the top branches are empty."
      ],
      "question": "Who ate the chocolate rings?",
      "options": [
        "Jasmijn, with chocolate on her cheeks",
        "Ward, who swears it wasn't him",
        "Lot, who swears it wasn't her",
        "Dad, who blames the children"
      ],
      "answer": 3,
      "explain": "Look at where the rings are missing: only at the top, while the low branches are still full. A child grabs what hangs low first. Only a grown-up reaches the top branches that easily."
    }
  },
  {
    "id": "r054",
    "kind": "what",
    "level": 3,
    "key": 1,
    "nl": {
      "title": "Iedereen wil eruit",
      "story": [
        "Ik groei aan mijn achterkant en krimp aan mijn voorkant.",
        "Iedereen in mij wil zo snel mogelijk weg, en toch kwamen ze er zelf bij.",
        "Op een drukke dag word ik zo lang dat mijn staart om de hoek verdwijnt.",
        "Wie zich in mijn midden probeert te wurmen, krijgt boze blikken."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een file",
        "Een wachtrij",
        "Een polonaise",
        "Een optocht"
      ],
      "answer": 1,
      "explain": "Een file groeit ook achteraan en krimpt vooraan, en iedereen wil eruit. Maar in een file stapt niemand vrijwillig. In een wachtrij ga je zelf staan, en toch wil je er zo snel mogelijk weer uit."
    },
    "en": {
      "title": "Everyone wants out",
      "story": [
        "I grow at my back end and shrink at my front.",
        "Everyone in me wants to leave as fast as possible, and yet they joined me by choice.",
        "On a busy day I get so long that my tail disappears round the corner.",
        "Anyone who tries to squeeze into my middle gets angry looks."
      ],
      "question": "What am I?",
      "options": [
        "A traffic jam",
        "A queue",
        "A conga line",
        "A parade"
      ],
      "answer": 1,
      "explain": "A traffic jam also grows at the back and shrinks at the front, and everyone wants out. But nobody joins a jam by choice. You join a queue on purpose, and then want to leave it as fast as you can."
    }
  },
  {
    "id": "r055",
    "kind": "how",
    "level": 3,
    "key": 3,
    "nl": {
      "title": "Eerst aangetikt, toch zilver",
      "story": [
        "Bij het zwemtoernooi tikte Lotte als eerste aan, ruim voor de rest.",
        "Er was geen valse start, en de jury had alles goed gezien.",
        "Toch kreeg ze bij de prijsuitreiking zilver, en ze was er blij mee.",
        "Op de hoogste plek stond een meisje dat Lotte die dag nog niet in het water had gezien."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Ze kreeg strafpunten bij haar keerpunt",
        "Een meisje uit een andere serie was sneller",
        "De klok had haar aantikken bij de kant gemist",
        "De winnares had een mooiere zwemslag"
      ],
      "answer": 1,
      "explain": "Er werd in series gezwommen en de tijd telde. Lotte won haar eigen serie, maar een meisje uit een andere serie, dat zij dus niet had zien zwemmen, was sneller en kreeg goud."
    },
    "en": {
      "title": "First touch, still silver",
      "story": [
        "At the swimming gala, Lotte touched the wall first, well ahead of the rest.",
        "There was no false start, and the judges had seen everything properly.",
        "Yet at the prize-giving she got silver, and she was pleased with it.",
        "On the top step stood a girl Lotte had not seen in the water that day."
      ],
      "question": "How can that be?",
      "options": [
        "She got penalty points at her turn",
        "A girl in another heat was faster",
        "The clock had missed her touch",
        "The winner had a nicer swimming stroke"
      ],
      "answer": 1,
      "explain": "The races were swum in heats and the times counted. Lotte won her own heat, but a girl from another heat, one Lotte never saw swim, was faster and got gold."
    }
  },
  {
    "id": "r056",
    "kind": "word",
    "level": 3,
    "key": 2,
    "nl": {
      "title": "Alleen maar krullen",
      "story": [
        "Voor de grote geschiedenistoets legt juf Vera één vel papier op elke tafel en zegt: ‘Alle vragen samen leveren precies honderd punten op.’",
        "Luuk heeft de hele week hard geleerd, schrijft zijn antwoorden zonder aarzelen op en levert zijn blad al na een kwartier tevreden in.",
        "De volgende dag ziet hij op de voorkant van zijn blad een dikke groene krul achter werkelijk elk antwoord.",
        "Toch staat er bovenaan in rode pen maar vijftig van de honderd punten geschreven."
      ],
      "question": "Waarom kreeg Luuk maar vijftig van de honderd punten voor zijn toets?",
      "options": [
        "Juf Vera telde zijn punten per ongeluk verkeerd",
        "Hij miste alle vragen op de achterkant",
        "De andere helft was voor een mondeling deel",
        "Hij kreeg veel aftrek voor zijn spelfouten"
      ],
      "answer": 1,
      "explain": "Lees het woordje ‘voorkant’ goed: alle vragen stonden op één vel papier, en hij was al na een kwartier klaar. Luuk vergat het blad om te draaien en liet de achterkant leeg."
    },
    "en": {
      "title": "Nothing but ticks",
      "story": [
        "For the history test, Miss Vera sets one sheet on each desk and says: ‘All the questions together are worth a hundred points.’",
        "Luuk studied hard all week, writes down his answers without hesitation and happily hands his sheet in after just fifteen minutes.",
        "The next day, he sees a big green tick beside every single answer across the front of his sheet.",
        "Yet written at the top in red pen is only fifty out of a hundred points."
      ],
      "question": "Why did Luuk get only fifty out of a hundred points on his test?",
      "options": [
        "Miss Vera accidentally added his points wrong",
        "He missed the questions on the back",
        "The other half was for a spoken part",
        "He lost half the marks for spelling errors"
      ],
      "answer": 1,
      "explain": "Spot the small word ‘front’: all the questions were on one sheet, and he finished in just fifteen minutes. Luuk never turned the paper over and left the back blank."
    }
  },
  {
    "id": "r057",
    "kind": "who",
    "level": 3,
    "key": 2,
    "nl": {
      "title": "De droge plek",
      "story": [
        "Oma logeert bij de familie en gaat om twee uur slapen; de tuintafel is dan nog leeg.",
        "Om vijf uur staat er een cadeau zonder kaartje op die tafel, kletsnat, want het regent al sinds drie uur.",
        "Als oma het optilt, is de tafel eronder kurkdroog.",
        "Papa en mama werken de hele dag, en Isa komt om twee uur uit school.",
        "Bram is van één tot vier uur op voetbal, en Noah, die altijd cadeautjes voor oma inpakt, komt om half vier thuis."
      ],
      "question": "Wie heeft het cadeau neergezet?",
      "options": [
        "Noah, die altijd cadeautjes inpakt",
        "Bram, die op voetbal was",
        "Isa, die uit school kwam",
        "Noah en Bram samen"
      ],
      "explain": "Onder het cadeau is de tafel droog, dus het stond er al voordat het om drie uur ging regenen. Tussen twee en drie uur was alleen Isa thuis. Noah en Bram kwamen pas toen het al regende.",
      "answer": 2
    },
    "en": {
      "title": "The dry patch",
      "story": [
        "Grandma is staying with the family and goes for a nap at two; the garden table is still empty then.",
        "At five there is a present without a card on that table, soaking wet, because it has been raining since three.",
        "When Grandma lifts it up, the table underneath is bone dry.",
        "Dad and Mum are at work all day, and Isa gets home from school at two.",
        "Bram is at football from one until four, and Noah, who always wraps presents for Grandma, gets home at half past three."
      ],
      "question": "Who left the present?",
      "options": [
        "Noah, who always wraps presents",
        "Bram, who was at football",
        "Isa, who came home from school",
        "Noah and Bram together"
      ],
      "explain": "The table under the present is dry, so it was there before the rain started at three. Between two and three only Isa was at home. Noah and Bram arrived when it was already raining.",
      "answer": 2
    }
  },
  {
    "id": "r058",
    "kind": "what",
    "level": 3,
    "key": 2,
    "nl": {
      "title": "Een groene slaper",
      "story": [
        "Ik ben lang en groen, en ik slaap de hele winter opgerold in een donker hoekje.",
        "In de zomer lig ik in het gras, en kinderen gillen als ik naar ze spuug.",
        "Ik eet nooit iets, maar ik drink pas als iemand aan de kraan draait.",
        "Ga op mijn lijf staan, en ik word meteen stil."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een ringslang",
        "Een waterpistool",
        "Een sproeier",
        "Een tuinslang"
      ],
      "answer": 3,
      "explain": "Het verhaal laat je aan een dier denken: lang, opgerold in de winter, in het gras. Maar geen dier drinkt pas als iemand aan de kraan draait. Het is een tuinslang, en het spugen is de straal water."
    },
    "en": {
      "title": "A green sleeper",
      "story": [
        "I'm long and green, and I sleep all winter curled up in a dark corner.",
        "In summer I lie in the grass, and children shriek when I spit at them.",
        "I never eat, but I only drink when someone turns the tap.",
        "Stand on my body and I go quiet at once."
      ],
      "question": "What am I?",
      "options": [
        "A grass snake",
        "A water pistol",
        "A sprinkler",
        "A garden hose"
      ],
      "answer": 3,
      "explain": "The story makes you picture an animal: long, curled up in winter, lying in the grass. But no animal drinks only when someone turns a tap. It is a garden hose, and the spitting is the jet of water."
    }
  },
  {
    "id": "r059",
    "kind": "how",
    "level": 3,
    "key": 3,
    "nl": {
      "title": "Drie of negen uur",
      "story": [
        "Daan en zijn zus Roos kijken op hetzelfde moment naar dezelfde klok in de badkamer.",
        "De klok heeft geen cijfers, alleen streepjes en twee wijzers.",
        "Roos zegt dat het negen uur is, Daan zegt drie uur, en allebei lezen ze goed af.",
        "Daan staat met zijn rug naar de klok, met een tandenborstel in zijn mond."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Daan ziet de klok in de spiegel",
        "Een van hen staat op zijn hoofd",
        "De klok heeft aan twee kanten een wijzerplaat",
        "Daan kan nog geen klok kijken"
      ],
      "answer": 0,
      "explain": "Daan staat met zijn rug naar de klok en ziet hem al poetsend in de badkamerspiegel. In een spiegel staat negen uur precies waar drie uur hoort, dus lezen ze allebei goed af."
    },
    "en": {
      "title": "Three or nine",
      "story": [
        "Daan and his sister Roos look at the same bathroom clock at the same moment.",
        "The clock has no numbers, just marks and two hands.",
        "Roos says it is nine o'clock, Daan says three, and both read it correctly.",
        "Daan is standing with his back to the clock, a toothbrush in his mouth."
      ],
      "question": "How can that be?",
      "options": [
        "Daan sees the clock in the mirror",
        "One of them is standing on their head",
        "The clock has a face on both sides",
        "Daan cannot tell the time yet"
      ],
      "answer": 0,
      "explain": "Daan has his back to the clock and sees it in the bathroom mirror while brushing. In a mirror, nine o'clock sits exactly where three o'clock belongs, so they both read it correctly."
    }
  },
  {
    "id": "r060",
    "kind": "word",
    "level": 3,
    "key": 0,
    "nl": {
      "title": "Een dik boek",
      "story": [
        "Gisteravond las Iris een dik boek van driehonderd bladzijden uit.",
        "Ze begon om negen uur, en om kwart over negen lag het boek dicht op haar kastje.",
        "Iris leest niet snel en slaat nooit iets over.",
        "Er staan geen plaatjes in, alleen tekst."
      ],
      "question": "Hoe kreeg Iris dat in een kwartier voor elkaar?",
      "options": [
        "Ze sloeg stiekem grote stukken over",
        "De letters waren heel groot gedrukt",
        "Ze bladerde snel door naar het einde",
        "Ze had de rest al eerder gelezen"
      ],
      "answer": 3,
      "explain": "Lees goed: Iris las het boek uit, ze las het niet in één avond. Het grootste deel had ze al eerder gelezen; alleen de laatste bladzijden had ze nog. Dat lukt makkelijk in een kwartier."
    },
    "en": {
      "title": "A thick book",
      "story": [
        "Last night Iris finished a thick book of three hundred pages.",
        "She started at nine, and by quarter past nine the book lay closed on her bedside table.",
        "Iris is not a fast reader and never skips anything.",
        "There are no pictures in it, only text."
      ],
      "question": "How did Iris manage that in a quarter of an hour?",
      "options": [
        "She secretly skipped big chunks",
        "The letters were printed very large",
        "She flipped quickly to the ending",
        "She had read the rest before"
      ],
      "answer": 3,
      "explain": "Read carefully: Iris finished the book; she did not read it all in one evening. She had read most of it before and only had the last pages left. That is easy in a quarter of an hour."
    }
  },
  {
    "id": "r061",
    "kind": "who",
    "level": 3,
    "key": 4,
    "nl": {
      "title": "De deurbel",
      "story": [
        "Mevrouw Bakker stapt de straat op, waar drie buurkinderen op de stoep zitten.",
        "'Vanmiddag heeft iemand bij mij aangebeld en is weggerend,' zegt ze streng.",
        "Siem hijgt nog na en vertelt dat hij net een rondje om het blok heeft gefietst.",
        "Fien giechelt en zegt dat ze vandaag om alles moet lachen.",
        "Jelle zegt rustig: 'Ik was het niet, mevrouw, om drie uur zat ik allang thuis aan tafel.'"
      ],
      "question": "Wie belde aan en rende weg?",
      "options": [
        "Siem, die nog nahijgt",
        "Jelle, die allang thuis zat",
        "Fien, die zit te giechelen",
        "Een bezorger die niet wilde wachten"
      ],
      "answer": 1,
      "explain": "Mevrouw Bakker zei alleen ‘vanmiddag’, niet hoe laat. Toch geeft Jelle meteen een alibi voor precies drie uur. Dat tijdstip kent alleen wie zelf heeft aangebeld."
    },
    "en": {
      "title": "The doorbell",
      "story": [
        "Mrs Bakker steps out into the street, where three neighbourhood children are sitting on the pavement.",
        "'This afternoon someone rang my doorbell and ran off,' she says sternly.",
        "Siem is still out of breath and says he has just cycled around the block.",
        "Fien giggles and says everything makes her laugh today.",
        "Jelle says calmly: 'It wasn't me, Mrs Bakker, at three o'clock I was already home at the table.'"
      ],
      "question": "Who rang the bell and ran off?",
      "options": [
        "Siem, who is still out of breath",
        "Jelle, who was already home",
        "Fien, who keeps giggling",
        "A delivery driver who didn't wait"
      ],
      "answer": 1,
      "explain": "Mrs Bakker only said ‘this afternoon’, not what time. Yet Jelle offers an alibi for exactly three o'clock. Only the one who rang the bell could know the time."
    }
  },
  {
    "id": "r062",
    "kind": "what",
    "level": 3,
    "key": 0,
    "nl": {
      "title": "Even een vogel",
      "story": [
        "Ik maak van jou heel even een geplukte vogel.",
        "Een koude wind kan mij brengen, maar een spannend verhaal ook.",
        "Ik zet alle kleine haartjes op je arm overeind, zonder ze aan te raken.",
        "Na een paar tellen ben ik weer weg, en is je huid weer glad."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een rilling",
        "Een blos",
        "Kippenvel",
        "Statische elektriciteit"
      ],
      "answer": 2,
      "explain": "Een rilling komt ook van kou en van een eng verhaal. Maar de geplukte vogel is de sleutel: je huid lijkt even op die van een geplukte kip of gans, met alle haartjes overeind. Dat is kippenvel."
    },
    "en": {
      "title": "Briefly a bird",
      "story": [
        "For a moment I turn you into a plucked bird.",
        "A cold wind can bring me, but so can a spooky story.",
        "I make all the tiny hairs on your arm stand up without touching them.",
        "After a few seconds I'm gone again, and your skin is smooth once more."
      ],
      "question": "What am I?",
      "options": [
        "A shiver",
        "A blush",
        "Goosebumps",
        "Static electricity"
      ],
      "answer": 2,
      "explain": "A shiver also comes from cold and from a spooky story. But the plucked bird is the key: for a moment your skin looks like a plucked goose or chicken, every little hair standing up. Those are goosebumps."
    }
  },
  {
    "id": "r063",
    "kind": "how",
    "level": 3,
    "key": 3,
    "nl": {
      "title": "Eén schone auto",
      "story": [
        "Vannacht sneeuwde het in de straat van Fleur, van vijf tot zeven uur.",
        "Om acht uur waren alle auto's wit, behalve die van Fleurs ouders.",
        "Niemand had hem schoongeveegd, en hij stond gewoon buiten langs de stoep.",
        "Papa gaapte aan het ontbijt en zei dat opa's vliegtuig om zeven uur netjes was vertrokken."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "De auto stond onder een grote boom",
        "De wind had de sneeuw eraf geblazen",
        "De auto was weg toen het sneeuwde",
        "Het dak van die auto is verwarmd"
      ],
      "answer": 2,
      "explain": "Papa bracht opa die nacht naar het vliegveld en was weg zolang het sneeuwde. Toen hij na zevenen terugkwam, was het al gestopt, dus zijn auto bleef als enige schoon."
    },
    "en": {
      "title": "One clean car",
      "story": [
        "Last night it snowed in Fleur's street, from five until seven.",
        "At eight o'clock every car was white, except the one belonging to Fleur's parents.",
        "Nobody had brushed it off, and it was simply parked outside by the kerb.",
        "Dad yawned at breakfast and said Grandpa's plane had left right on time at seven."
      ],
      "question": "How can that be?",
      "options": [
        "The car was parked under a big tree",
        "The wind had blown the snow off",
        "The car was away while it snowed",
        "That car has a heated roof"
      ],
      "answer": 2,
      "explain": "Dad drove Grandpa to the airport that night and was gone the whole time it snowed. When he got back after seven, it had already stopped, so his car was the only clean one."
    }
  },
  {
    "id": "r064",
    "kind": "word",
    "level": 3,
    "key": 2,
    "nl": {
      "title": "Nooit in het buitenland",
      "story": [
        "Thijs is de enige in zijn gezin die niet in Nederland is geboren.",
        "Zijn vader, moeder en grote zus komen alle drie uit Utrecht.",
        "Toch is Thijs de enige van hen die nog nooit in het buitenland is geweest."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Hij is op vakantie in Spanje geboren",
        "Hij was te klein om het te onthouden",
        "Hij woont nog in zijn geboorteland",
        "Zijn ouders reizen altijd zonder hem"
      ],
      "answer": 2,
      "explain": "Lees goed: buitenland hangt af van waar je woont. Het gezin woont in het land waar Thijs geboren is, bijvoorbeeld België. Voor hen is Nederland het buitenland, en daar komen zijn ouders en zus vandaan."
    },
    "en": {
      "title": "Never been abroad",
      "story": [
        "Thijs is the only one in his family who was not born in the Netherlands.",
        "His father, mother and big sister all come from Utrecht.",
        "Yet Thijs is the only one of them who has never been abroad."
      ],
      "question": "How is that possible?",
      "options": [
        "He was born on holiday in Spain",
        "He was too small to remember it",
        "He still lives where he was born",
        "His parents always travel without him"
      ],
      "answer": 2,
      "explain": "Read carefully: abroad depends on where you live. The family lives in the country where Thijs was born, say Belgium. For them the Netherlands is abroad, and that is where his parents and sister come from."
    }
  },
  {
    "id": "r065",
    "kind": "who",
    "level": 3,
    "key": 5,
    "nl": {
      "title": "De grote laarzen",
      "story": [
        "Op een winterochtend staat er ineens een sneeuwpop in de voortuin, met papa's sjaal om.",
        "Er lopen voetstappen naartoe, precies zo groot als papa's laarzen, die nat bij de deur staan.",
        "Papa zegt dat hij heeft uitgeslapen, en dat hij die sjaal al dagen kwijt was.",
        "Sven, die net zulke grote voeten heeft als papa, haalt zijn schouders op.",
        "De kleine Pien, nog in haar pyjama, zegt dat haar eigen laarzen nog nat zijn van gisteren.",
        "De voetstappen zijn groot, maar de pasjes piepklein, vlak achter elkaar."
      ],
      "question": "Wie heeft de sneeuwpop gebouwd?",
      "options": [
        "Pien, nog in haar pyjama",
        "Papa, die zegt dat hij uitsliep",
        "Sven, met zijn grote voeten",
        "Papa en Sven samen"
      ],
      "explain": "Grote afdrukken, maar piepkleine stapjes: iemand met korte beentjes liep in papa's grote laarzen. Sven en papa maken grote passen. Pien had geen droge laarzen en leende die van papa.",
      "answer": 0
    },
    "en": {
      "title": "The big boots",
      "story": [
        "One winter morning a snowman suddenly stands in the front garden, wearing Dad's scarf.",
        "Footprints lead to it, exactly the size of Dad's boots, which are standing wet by the door.",
        "Dad says he slept in, and that he had lost that scarf days ago.",
        "Sven, whose feet are just as big as Dad's, shrugs.",
        "Little Pien, still in her pyjamas, says her own boots are still wet from yesterday.",
        "The footprints are big, but the steps are tiny, one right behind the other."
      ],
      "question": "Who built the snowman?",
      "options": [
        "Pien, still in her pyjamas",
        "Dad, who says he slept in",
        "Sven, with his big feet",
        "Dad and Sven together"
      ],
      "explain": "Big footprints but tiny steps: someone with short legs walked in Dad's big boots. Sven and Dad take long strides. Pien had no dry boots of her own and borrowed Dad's.",
      "answer": 0
    }
  },
  {
    "id": "r066",
    "kind": "what",
    "level": 3,
    "key": 0,
    "nl": {
      "title": "Veel handen, niets vast",
      "story": [
        "Ik word gemaakt door honderden handen, maar niemand kan mij vasthouden.",
        "Meestal word ik pas geboren als iets voorbij is.",
        "Hoe meer mensen er zijn, hoe harder ik klink.",
        "Je kunt mij niet kopen, maar artiesten buigen diep voor mij."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Applaus",
        "Gejuich",
        "Een bos bloemen",
        "Een wave in het stadion"
      ],
      "answer": 0,
      "explain": "Gejuich klinkt ook aan het eind, wordt harder met meer mensen, en artiesten buigen ervoor. Maar juichen doe je met je mond. Honderden handen die iets maken wat niemand vast kan houden: applaus."
    },
    "en": {
      "title": "Many hands, nothing held",
      "story": [
        "I'm made by hundreds of hands, but nobody can hold me.",
        "I'm usually only born when something is over.",
        "The more people there are, the louder I sound.",
        "You can't buy me, but performers bow deeply for me."
      ],
      "question": "What am I?",
      "options": [
        "Applause",
        "Cheering",
        "A bunch of flowers",
        "A stadium wave"
      ],
      "answer": 0,
      "explain": "Cheering also comes at the end, grows louder with more people, and performers bow for it. But you cheer with your mouth. Hundreds of hands making something nobody can hold: applause."
    }
  },
  {
    "id": "r067",
    "kind": "how",
    "level": 3,
    "key": 3,
    "nl": {
      "title": "Op de concertfoto",
      "story": [
        "Op de avond van het schoolconcert lag Iris verkouden thuis in bed.",
        "Toch stond ze de volgende ochtend in de krant, op de foto bij het stuk over het concert.",
        "Ze draagt op die foto haar nieuwe rode bril, die ze pas een week heeft.",
        "Alle kinderen op de foto dragen gewone kleren, terwijl ze op het concert in zwart en wit moesten komen."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "De krant gebruikte een foto van vorig jaar",
        "Een dubbelganger stond op haar plek",
        "Ze deed via een groot scherm mee",
        "De foto is bij een repetitie gemaakt"
      ],
      "answer": 3,
      "explain": "De foto is eerder die week bij een repetitie gemaakt. De nieuwe bril laat zien dat hij recent is, en de gewone kleren dat het niet het concert zelf was."
    },
    "en": {
      "title": "In the concert photo",
      "story": [
        "On the evening of the school concert, Iris was at home in bed with a cold.",
        "Yet the next morning she was in the newspaper, in the photo with the article about the concert.",
        "In that photo she wears her new red glasses, which she has only had for a week.",
        "All the children in the photo wear ordinary clothes, while at the concert they had to wear black and white."
      ],
      "question": "How can that be?",
      "options": [
        "The paper used a photo from last year",
        "A look-alike girl took her place",
        "She took part via a big screen",
        "The photo was taken at a rehearsal"
      ],
      "answer": 3,
      "explain": "The photo was taken at a rehearsal earlier that week. The new glasses show it is recent, and the ordinary clothes show it was not the concert itself."
    }
  },
  {
    "id": "r068",
    "kind": "word",
    "level": 3,
    "key": 1,
    "nl": {
      "title": "De verjaardagsfoto",
      "story": [
        "Op de verjaardagsfoto staat Jesse naast de enige zoon van opa Henk.",
        "De vader van Jesse heeft twee broers.",
        "Jesse zelf heeft geen broers of zussen.",
        "Opa Henk staat ook op de foto, aan de andere kant."
      ],
      "question": "Wie staat er naast Jesse?",
      "options": [
        "Zijn vader",
        "Zijn oom",
        "Opa Henk",
        "Zijn broer"
      ],
      "answer": 1,
      "explain": "Lees goed: opa Henk heeft maar één zoon, maar de vader van Jesse heeft twee broers. Henk is dus de vader van Jesses moeder. Zijn enige zoon is de broer van zijn moeder: Jesses oom."
    },
    "en": {
      "title": "The birthday photo",
      "story": [
        "In the birthday photo, Jesse stands next to Grandpa Henk's only son.",
        "Jesse's father has two brothers.",
        "Jesse himself has no brothers or sisters.",
        "Grandpa Henk is in the photo too, on the other side."
      ],
      "question": "Who is standing next to Jesse?",
      "options": [
        "His father",
        "His uncle",
        "Grandpa Henk",
        "His brother"
      ],
      "answer": 1,
      "explain": "Read carefully: Grandpa Henk has only one son, but Jesse's father has two brothers. So Henk is his mother's father, and Henk's only son is his mother's brother: Jesse's uncle."
    }
  },
  {
    "id": "r069",
    "kind": "who",
    "level": 3,
    "key": 4,
    "nl": {
      "title": "Het lege pak",
      "story": [
        "Mama pakt een pak melk uit de koelkast en merkt dat iemand het leeg heeft teruggezet.",
        "Ties drinkt bij elke maaltijd melk, maar zegt dat hij vanochtend thee had.",
        "Zijn mok staat inderdaad nog op het aanrecht, met het theezakje erin.",
        "Milan heeft een witte snor en zegt dat die van zijn yoghurt komt; het lege bakje staat naast hem.",
        "Rosa zegt: 'Ik niet, ik heb niks gedronken, ik heb alleen een kom cornflakes gegeten, net als altijd.'"
      ],
      "question": "Wie heeft het lege pak teruggezet?",
      "options": [
        "Ties, die altijd melk drinkt",
        "Milan, met zijn witte snor",
        "Ties en Milan samen",
        "Rosa, die niets dronk"
      ],
      "answer": 3,
      "explain": "Rosa denkt dat het om drinken gaat, maar ze at een kom cornflakes, en daar giet je melk over. Ze heeft de melk dus wel opgemaakt, alleen niet gedronken. Milans snor komt van zijn yoghurt."
    },
    "en": {
      "title": "The empty carton",
      "story": [
        "Mum takes a carton of milk out of the fridge and finds that someone has put it back empty.",
        "Ties drinks milk with every meal, but says he had tea this morning.",
        "Sure enough, his mug is still on the counter with the tea bag in it.",
        "Milan has a white moustache and says it is from his yoghurt; the empty pot is next to him.",
        "Rosa says: 'Not me, I didn't drink anything, I only had a bowl of cornflakes, same as always.'"
      ],
      "question": "Who put the empty carton back?",
      "options": [
        "Ties, who always drinks milk",
        "Milan, with his white moustache",
        "Ties and Milan together",
        "Rosa, who drank nothing"
      ],
      "answer": 3,
      "explain": "Rosa thinks the question is about drinking, but she had a bowl of cornflakes, and you pour milk on those. She did use up the milk, she just didn't drink it. Milan's moustache is from his yoghurt."
    }
  },
  {
    "id": "r070",
    "kind": "what",
    "level": 3,
    "key": 2,
    "nl": {
      "title": "Altijd weer terug",
      "story": [
        "Niemand maakt mij, en toch ben ik er elke week weer.",
        "Ik groei onder je bed zonder ooit iets te eten.",
        "Een zonnestraal laat mij in de lucht dansen, terwijl je me anders niet ziet.",
        "Ik hou van plekken waar niemand kijkt, zoals boven op de kast."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een spinnenweb",
        "Stof",
        "Schimmel",
        "Een mot"
      ],
      "answer": 1,
      "explain": "Een spinnenweb zit ook waar niemand kijkt, maar een spin maakt het. Een mot fladdert in de zon, maar eet wel. Wat in een zonnestraal danst en verder onzichtbaar is: stof."
    },
    "en": {
      "title": "Always coming back",
      "story": [
        "Nobody makes me, and yet I'm back every week.",
        "I grow under your bed without ever eating a thing.",
        "A sunbeam makes me dance in the air, though otherwise you can't see me.",
        "I love places nobody looks, like the top of the wardrobe."
      ],
      "question": "What am I?",
      "options": [
        "A cobweb",
        "Dust",
        "Mould",
        "A moth"
      ],
      "answer": 1,
      "explain": "A cobweb also hides where nobody looks, but a spider makes it. A moth flutters in the sun, but it does eat. What dances in a sunbeam and is otherwise invisible: dust."
    }
  }
];
