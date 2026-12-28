// Raadsel's riddles: our own, in Dutch, English, German, French and Spanish. Every riddle here was written
// for Cortibo; none is copied or retold from a published collection.
// Rewritten after Mark's mail of 28 Dec 2026 ("more the direction of a riddle than a standard comprehension
// test"): Makkelijk and Normaal are real riddles too, with a twist and an aha, never a reading test. Makkelijk
// (level 1) has five clue lines in plain words, Normaal (2) four or five, subtler; Moeilijk (3) is the set of
// 25 Dec 2026 that Mark liked, the yawn trimmed to four lines. No answer twice, no riddle reskinned at another level.
// Kinds: "what" (a thing that describes itself in disguise), "how" (a situation that seems impossible), "word"
// (one word or phrase that means more than it seems), "who" (a small slip gives someone away). "key" is the
// 0-based index of the line that gives it away. The answer and the number of lines are the same in every
// language, and the options are in the same order. German, French and Spanish: first drafts by agy, reviewed.
export const RAADSELS = [
  {
    "id": "r001",
    "kind": "what",
    "level": 1,
    "key": 4,
    "nl": {
      "title": "Niet bij jezelf",
      "story": [
        "Ik laat je lachen zonder één grap te vertellen.",
        "Ik hou van je voeten, je buik en je nek.",
        "Probeer je van me weg te kronkelen, dan giechel je alleen maar harder.",
        "Vingers brengen mij, en een veertje kan het ook.",
        "Iedereen kan mij aan een ander geven, maar niemand aan zichzelf."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Kietelen",
        "Een grap",
        "Een knuffel",
        "Een veertje"
      ],
      "answer": 0,
      "explain": "Je kunt een ander kietelen, maar jezelf nooit: je lijf weet al wat er komt. Een grap heeft woorden nodig, en een knuffel kun je jezelf ook geven."
    },
    "en": {
      "title": "Not on yourself",
      "story": [
        "I make you laugh without telling a single joke.",
        "I love feet, tummies and the back of your neck.",
        "If you try to wriggle away from me, you only giggle more.",
        "Fingers bring me, and so can a feather.",
        "Anyone can give me to someone else, but nobody can give me to themselves."
      ],
      "question": "What am I?",
      "options": [
        "A tickle",
        "A joke",
        "A hug",
        "A feather"
      ],
      "answer": 0,
      "explain": "You can tickle someone else, but never yourself: your body already knows what is coming. A joke needs words, and a hug you can give yourself."
    },
    "de": {
      "title": "Nicht bei dir selbst",
      "story": [
        "Ich bringe dich zum Lachen, ohne einen einzigen Witz zu erzählen.",
        "Ich mag deine Füße, deinen Bauch und deinen Nacken.",
        "Wenn du vor mir wegzappelst, kicherst du nur noch mehr.",
        "Finger bringen mich, und eine Feder kann das auch.",
        "Jeder kann mich einem anderen geben, aber niemand sich selbst."
      ],
      "question": "Was bin ich?",
      "options": [
        "Kitzeln",
        "Ein Witz",
        "Eine Umarmung",
        "Eine Feder"
      ],
      "answer": 0,
      "explain": "Du kannst andere kitzeln, aber niemals dich selbst: Dein Körper weiß schon, was kommt. Ein Witz braucht Worte, und eine Umarmung kannst du dir selbst geben."
    },
    "fr": {
      "title": "Pas à soi-même",
      "story": [
        "Je vous fais rire sans raconter une seule blague.",
        "J’adore vos pieds, votre ventre et votre nuque.",
        "Si vous essayez de m’échapper en vous tortillant, vous riez encore plus.",
        "Les doigts m’apportent, et une plume aussi.",
        "Tout le monde peut me donner à un autre, mais jamais à soi-même."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Une chatouille",
        "Une blague",
        "Un câlin",
        "Une plume"
      ],
      "answer": 0,
      "explain": "Vous pouvez chatouiller quelqu’un d’autre, mais jamais vous-même : votre corps sait déjà ce qui arrive. Une blague a besoin de mots, et vous pouvez vous faire un câlin."
    },
    "es": {
      "title": "Nunca a ti mismo",
      "story": [
        "Hago que te rías sin contar ni un solo chiste.",
        "Me encantan los pies, la tripa y la nuca.",
        "Si intentas escaparte de mí, solo te ríes más y más.",
        "Me traen unos dedos, y también una pluma.",
        "Cualquiera puede provocarme en otra persona, pero nadie en sí mismo."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Las cosquillas",
        "Un chiste",
        "Un abrazo",
        "Una pluma"
      ],
      "answer": 0,
      "explain": "Puedes hacer cosquillas a otra persona, pero nunca a ti mismo: tu cuerpo ya sabe lo que viene. Un chiste necesita palabras, y un abrazo sí puedes dártelo tú."
    }
  },
  {
    "id": "r002",
    "kind": "what",
    "level": 1,
    "key": 1,
    "nl": {
      "title": "Op en neer",
      "story": [
        "Ik heb één lange rug en aan elk eind een zitje.",
        "Ik kan alleen omhoog als iemand anders omlaag gaat.",
        "In mijn eentje lig ik stil, met één kant op de grond.",
        "Ik ben net een weegschaal: de lichtste vliegt omhoog, de zwaarste zakt.",
        "Je vindt me in de speeltuin."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een wip",
        "Een schommel",
        "Een glijbaan",
        "Een lift"
      ],
      "answer": 0,
      "explain": "Een wip gaat aan de ene kant pas omhoog als de andere kant omlaag gaat, dus je hebt een vriendje nodig. Schommelen en glijden kan ook alleen."
    },
    "en": {
      "title": "Up and down",
      "story": [
        "I have one long back and a seat at each end.",
        "I can only go up when somebody else goes down.",
        "On my own I just lie still, with one end on the ground.",
        "I am like a pair of scales: the lighter one flies up, the heavier one sinks.",
        "You find me in the playground."
      ],
      "question": "What am I?",
      "options": [
        "A seesaw",
        "A swing",
        "A slide",
        "A lift"
      ],
      "answer": 0,
      "explain": "A seesaw only goes up on one side when the other side goes down, so you need a friend. A swing and a slide work fine on your own."
    },
    "de": {
      "title": "Hoch und runter",
      "story": [
        "Ich habe einen langen Rücken und an jedem Ende einen Sitz.",
        "Ich kann nur hochgehen, wenn jemand anderes runtergeht.",
        "Allein liege ich einfach still, mit einem Ende auf dem Boden.",
        "Ich bin wie eine Waage: Wer leichter ist, fliegt hoch, wer schwerer ist, sinkt.",
        "Du findest mich auf dem Spielplatz."
      ],
      "question": "Was bin ich?",
      "options": [
        "Eine Wippe",
        "Eine Schaukel",
        "Eine Rutsche",
        "Ein Aufzug"
      ],
      "answer": 0,
      "explain": "Eine Wippe geht auf einer Seite nur hoch, wenn die andere runtergeht, also brauchst du jemanden zum Mitspielen. Schaukeln und Rutschen gehen auch allein."
    },
    "fr": {
      "title": "En haut, en bas",
      "story": [
        "J’ai un long dos et un siège à chaque bout.",
        "Je ne peux monter que si quelqu’un d’autre descend.",
        "Sans personne, je reste immobile, avec un bout posé par terre.",
        "Je suis comme une balance : le plus léger s’envole, le plus lourd descend.",
        "On me trouve dans une aire de jeux."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Une balançoire à bascule",
        "Une balançoire",
        "Un toboggan",
        "Un ascenseur"
      ],
      "answer": 0,
      "explain": "Une balançoire à bascule ne monte d’un côté que quand l’autre descend : il faut donc être deux. Une balançoire et un toboggan s’utilisent très bien seul."
    },
    "es": {
      "title": "Arriba y abajo",
      "story": [
        "Tengo una espalda larga y un asiento en cada extremo.",
        "Solo puedo subir cuando otra persona baja.",
        "Si estoy solo, me quedo quieto con un extremo en el suelo.",
        "Soy como una balanza: el que pesa menos sube volando y el que pesa más se hunde.",
        "Me encuentras en el parque infantil."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Un balancín",
        "Un columpio",
        "Un tobogán",
        "Un ascensor"
      ],
      "answer": 0,
      "explain": "Un balancín solo sube por un lado cuando el otro baja, así que necesitas a un amigo. Un columpio y un tobogán funcionan bien si estás solo."
    }
  },
  {
    "id": "r003",
    "kind": "what",
    "level": 1,
    "key": 1,
    "nl": {
      "title": "Altijd met z’n tweeën",
      "story": [
        "We worden in paren geboren en lijken precies op elkaar.",
        "Elke ochtend gaan wij er eerst in, en de schoen komt erna.",
        "We worden warm, we gaan stinken en dan gaan we een rondje in de wasmachine.",
        "Veel te vaak komt er maar één van ons weer uit.",
        "Dan wacht de ander in de la op een maatje dat nooit terugkomt."
      ],
      "question": "Wat zijn wij?",
      "options": [
        "Schoenen",
        "Handschoenen",
        "Oorbellen",
        "Sokken"
      ],
      "answer": 3,
      "explain": "Sokken horen bij elkaar, gaan aan vóór je schoenen en raken kwijt in de was. Handschoenen raken ook kwijt, maar die gaan nooit in een schoen."
    },
    "en": {
      "title": "Born in pairs",
      "story": [
        "We are born in pairs and look exactly alike.",
        "Every morning we go in first, and the shoe comes after.",
        "We get warm, we get smelly, and then we take a spin in the washing machine.",
        "Far too often only one of us comes back out.",
        "Then the other one waits in the drawer for a partner who never returns."
      ],
      "question": "What are we?",
      "options": [
        "Shoes",
        "Gloves",
        "Earrings",
        "Socks"
      ],
      "answer": 3,
      "explain": "Socks come in pairs, go on before your shoes and get lost in the wash. Gloves also come in pairs and get lost, but they never go into a shoe."
    },
    "de": {
      "title": "Immer zu zweit",
      "story": [
        "Wir kommen als Paar zur Welt und sehen genau gleich aus.",
        "Jeden Morgen kommen wir zuerst dran, und der Schuh kommt über uns.",
        "Wir werden warm, wir fangen an zu stinken und drehen dann eine Runde in der Waschmaschine.",
        "Viel zu oft kommt nur eins von uns beiden wieder heraus.",
        "Dann wartet das andere in der Schublade auf seinen Zwilling, der nie zurückkommt."
      ],
      "question": "Was sind wir?",
      "options": [
        "Schuhe",
        "Handschuhe",
        "Ohrringe",
        "Socken"
      ],
      "answer": 3,
      "explain": "Socken gibt es paarweise, du ziehst sie vor den Schuhen an, und sie verschwinden oft in der Wäsche. Handschuhe gehen auch verloren, aber über sie zieht man keinen Schuh."
    },
    "fr": {
      "title": "Toujours par deux",
      "story": [
        "Nous venons au monde par paires et nous sommes identiques.",
        "Chaque matin, nous entrons en premier, et la chaussure vient après.",
        "Nous avons chaud, nous sentons mauvais, puis nous faisons un tour dans la machine à laver.",
        "Bien trop souvent, la machine ne rend que la moitié de la paire.",
        "Alors l’autre attend dans le tiroir sa moitié qui ne revient jamais."
      ],
      "question": "Qui sommes-nous ?",
      "options": [
        "Des chaussures",
        "Des gants",
        "Des boucles d’oreilles",
        "Des chaussettes"
      ],
      "answer": 3,
      "explain": "Les chaussettes vont par paires, s’enfilent avant les chaussures et se perdent au lavage. Les gants vont aussi par paires et se perdent, mais ils n’entrent jamais dans une chaussure."
    },
    "es": {
      "title": "Nacemos por parejas",
      "story": [
        "Nacemos por parejas y somos exactamente iguales.",
        "Cada mañana nos pones primero a nosotros, y el zapato viene después.",
        "Nos calentamos, olemos mal y luego damos vueltas en la lavadora.",
        "Demasiadas veces sale solo uno de los dos.",
        "Entonces el otro espera en el cajón a una pareja que nunca vuelve."
      ],
      "question": "¿Qué somos?",
      "options": [
        "Zapatos",
        "Guantes",
        "Pendientes",
        "Calcetines"
      ],
      "answer": 3,
      "explain": "Los calcetines van en pareja, se ponen antes que los zapatos y se pierden en la lavadora. Los guantes también van en pareja y se pierden, pero nunca van dentro de un zapato."
    }
  },
  {
    "id": "r004",
    "kind": "what",
    "level": 1,
    "key": 0,
    "nl": {
      "title": "Rond en toch dun",
      "story": [
        "Ik ben altijd rond, en toch lijk ik sommige nachten zo krom en dun als een banaantje.",
        "Ik schijn ’s nachts, maar ik heb geen eigen licht.",
        "Soms zie je me zelfs overdag, bleek als een spook.",
        "Ik ben heel ver weg, en toch loop ik in het donker met je mee naar huis.",
        "In verhalen huilen de wolven naar mij."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een ster",
        "Een lantaarnpaal",
        "De maan",
        "De zon"
      ],
      "answer": 2,
      "explain": "De maan is altijd een bol, maar soms zien we maar een deel van haar verlichte kant, dus lijkt ze een dun banaantje. Een ster en een lantaarnpaal maken hun eigen licht."
    },
    "en": {
      "title": "Round, yet thin",
      "story": [
        "I am always round, yet some nights I look as thin and curved as a banana.",
        "I shine at night, but I have no light of my own.",
        "Sometimes you can even see me in the daytime, pale as a ghost.",
        "I am very far away, yet I follow you all the way home in the dark.",
        "In stories, wolves howl at me."
      ],
      "question": "What am I?",
      "options": [
        "A star",
        "A streetlamp",
        "The moon",
        "The sun"
      ],
      "answer": 2,
      "explain": "The moon is always a ball, but some nights we only see part of its lit side, so it looks like a thin banana. A star and a streetlamp make their own light."
    },
    "de": {
      "title": "Rund und doch dünn",
      "story": [
        "Ich bin immer rund, doch in manchen Nächten sehe ich so dünn und krumm aus wie eine Banane.",
        "Ich leuchte in der Nacht, aber ich habe kein eigenes Licht.",
        "Manchmal siehst du mich sogar am Tag, blass wie ein Gespenst.",
        "Ich bin sehr weit weg, und doch gehe ich im Dunkeln mit dir nach Hause.",
        "In Geschichten heulen die Wölfe mich an."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Stern",
        "Eine Straßenlaterne",
        "Der Mond",
        "Die Sonne"
      ],
      "answer": 2,
      "explain": "Der Mond ist immer eine Kugel, aber manchmal sehen wir nur einen Teil seiner hellen Seite, wie eine dünne Banane. Ein Stern und eine Straßenlaterne leuchten selbst."
    },
    "fr": {
      "title": "Une boule si mince",
      "story": [
        "J’ai toujours la forme d’une boule, mais certaines nuits je parais aussi mince qu’une banane.",
        "Je brille la nuit, mais je n’ai pas de lumière à moi.",
        "Parfois, on me voit même le jour, pâle comme un fantôme.",
        "Je suis très loin, et pourtant je vous suis jusque chez vous dans le noir.",
        "Dans les histoires, les loups hurlent vers moi."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Une étoile",
        "Un lampadaire",
        "La lune",
        "Le soleil"
      ],
      "answer": 2,
      "explain": "La lune est toujours une boule, mais certaines nuits on ne voit qu’une partie de sa face éclairée, comme une fine banane. Une étoile et un lampadaire produisent leur propre lumière."
    },
    "es": {
      "title": "Cambia de forma",
      "story": [
        "Siempre tengo forma redonda, pero algunas noches parezco un plátano fino y curvado.",
        "Brillo por la noche, pero no tengo luz propia.",
        "A veces hasta puedes verme de día, como un fantasma pálido.",
        "Estoy muy lejos, pero te sigo hasta casa en la oscuridad.",
        "En los cuentos, los lobos me aúllan."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Una estrella",
        "Una farola",
        "La luna",
        "El sol"
      ],
      "answer": 2,
      "explain": "La luna siempre es una bola, pero algunas noches solo vemos una parte iluminada y parece un plátano fino. Una estrella y una farola tienen luz propia."
    }
  },
  {
    "id": "r005",
    "kind": "what",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Tanden die vasthouden",
      "story": [
        "Ik heb heel veel tanden, maar ik heb nog nooit iemand gebeten.",
        "Mijn tanden houden elkaar heel stevig vast.",
        "Tussen mijn twee rijen gaat een schuifje op en neer.",
        "Gaat het omhoog, dan gaat je jas dicht; gaat het omlaag, dan gaat je jas open.",
        "Zit ik vast, dan zit jij vast in je jas."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een kam",
        "Een rits",
        "Een knoop",
        "Een zaag"
      ],
      "answer": 1,
      "explain": "Een kam heeft ook tanden, maar de tanden van een rits pakken elkaar vast, en het schuifje doet je jas dicht. Een knoop doet dat zonder tanden."
    },
    "en": {
      "title": "Teeth that hold",
      "story": [
        "I have lots of teeth, but I have never bitten anyone.",
        "My teeth hold on to each other very tightly.",
        "A little slider runs up and down between my two rows.",
        "When it goes up, your coat closes; when it goes down, your coat opens.",
        "If I get stuck, you are stuck inside your jacket."
      ],
      "question": "What am I?",
      "options": [
        "A comb",
        "A zip",
        "A button",
        "A saw"
      ],
      "answer": 1,
      "explain": "A comb has teeth too, but a zip's teeth grip each other, and the slider closes your coat. A button closes a coat without any teeth."
    },
    "de": {
      "title": "Zähne, die festhalten",
      "story": [
        "Ich habe viele Zähne, aber ich habe noch nie jemanden gebissen.",
        "Meine Zähne halten sich ganz fest aneinander.",
        "Ein kleiner Schieber fährt zwischen meinen beiden Reihen hoch und runter.",
        "Fährt er hoch, geht deine Jacke zu; fährt er runter, geht deine Jacke auf.",
        "Wenn ich klemme, steckst du in deiner Jacke fest."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Kamm",
        "Ein Reißverschluss",
        "Ein Knopf",
        "Eine Säge"
      ],
      "answer": 1,
      "explain": "Ein Kamm hat auch Zähne, aber beim Reißverschluss greifen sie ineinander, und der Schieber schließt deine Jacke. Ein Knopf macht die Jacke ohne Zähne zu."
    },
    "fr": {
      "title": "Des dents qui tiennent",
      "story": [
        "J’ai plein de dents, mais je n’ai jamais mordu personne.",
        "Mes dents s’accrochent très fort les unes aux autres.",
        "Un petit curseur monte et descend entre mes deux rangées.",
        "Quand il monte, votre manteau se ferme ; quand il descend, votre manteau s’ouvre.",
        "Si je coince, impossible de sortir de votre veste."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Un peigne",
        "Une fermeture éclair",
        "Un bouton",
        "Une scie"
      ],
      "answer": 1,
      "explain": "Un peigne a aussi des dents, mais celles d’une fermeture éclair s’accrochent entre elles et le curseur ferme votre manteau. Un bouton ferme un manteau sans aucune dent."
    },
    "es": {
      "title": "Dientes que sujetan",
      "story": [
        "Tengo muchos dientes, pero nunca he mordido a nadie.",
        "Mis dientes se agarran unos a otros con mucha fuerza.",
        "Un tirador pequeño sube y baja entre mis dos filas.",
        "Cuando sube, tu abrigo se cierra; cuando baja, tu abrigo se abre.",
        "Si me atasco, no puedes salir de tu chaqueta."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Un peine",
        "Una cremallera",
        "Un botón",
        "Una sierra"
      ],
      "answer": 1,
      "explain": "Un peine también tiene dientes, pero los de una cremallera se agarran entre sí y el tirador cierra el abrigo. Un botón cierra el abrigo sin dientes."
    }
  },
  {
    "id": "r006",
    "kind": "what",
    "level": 1,
    "key": 2,
    "nl": {
      "title": "Binnenstebuiten",
      "story": [
        "Ik begin klein, hard en geel.",
        "Doe me in een hete pan met de deksel erop, en ik begin te springen.",
        "Met een harde plop keer ik mezelf binnenstebuiten.",
        "Dan ben ik wit, luchtig en veel groter dan eerst.",
        "In de bioscoop eten ze me met handenvol."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een chipje",
        "Rijst",
        "Popcorn",
        "Een spekje"
      ],
      "answer": 2,
      "explain": "Een hard geel maïskorreltje knapt open in de hitte en keert zich binnenstebuiten tot wit, luchtig popcorn. Rijst en een spekje ploppen nooit zo."
    },
    "en": {
      "title": "Inside out",
      "story": [
        "I start out small, hard and yellow.",
        "Put me in a hot pan with the lid on, and I start to jump.",
        "With a loud pop I turn myself inside out.",
        "Then I am white, fluffy and much bigger than before.",
        "People eat me by the handful at the cinema."
      ],
      "question": "What am I?",
      "options": [
        "A crisp",
        "Rice",
        "Popcorn",
        "A marshmallow"
      ],
      "answer": 2,
      "explain": "A hard yellow corn kernel bursts open in the heat and turns inside out into fluffy white popcorn. Rice and a marshmallow never pop like that."
    },
    "de": {
      "title": "Von innen nach außen",
      "story": [
        "Am Anfang bin ich klein, hart und gelb.",
        "Gib mich in einen heißen Topf mit Deckel, und ich fange an zu hüpfen.",
        "Mit einem lauten Plopp drehe ich mich von innen nach außen.",
        "Dann bin ich weiß, luftig und viel größer als vorher.",
        "Im Kino essen die Menschen mich händeweise."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Chip",
        "Reis",
        "Popcorn",
        "Ein Marshmallow"
      ],
      "answer": 2,
      "explain": "Ein hartes gelbes Maiskorn platzt in der Hitze auf und dreht sich von innen nach außen zu weißem, luftigem Popcorn. Reis und Marshmallows ploppen nie so."
    },
    "fr": {
      "title": "À l’envers",
      "story": [
        "Au début, je suis un petit grain dur et jaune.",
        "Mettez-moi dans une casserole chaude avec un couvercle, et je commence à sauter.",
        "Avec un grand « pop », je me retourne à l’envers.",
        "Ensuite, me voici en flocon blanc et léger, avec bien plus de volume qu’avant.",
        "Au cinéma, on me mange par poignées."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Une chips",
        "Du riz",
        "Du pop-corn",
        "Une guimauve"
      ],
      "answer": 2,
      "explain": "Un grain de maïs dur et jaune éclate à la chaleur et se retourne en pop-corn blanc et léger. Le riz et la guimauve n’éclatent jamais ainsi."
    },
    "es": {
      "title": "Del revés",
      "story": [
        "Empiezo como una bolita pequeña, dura y amarilla.",
        "Si me metes en una olla caliente con tapa, empiezo a saltar.",
        "Con un ¡pop! muy fuerte, me doy la vuelta del revés.",
        "Entonces me vuelvo algo blanco, esponjoso y mucho más grande que antes.",
        "En el cine, la gente me come a puñados."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Una patata frita",
        "Arroz",
        "Palomitas",
        "Una nube de azúcar"
      ],
      "answer": 2,
      "explain": "Un grano duro y amarillo de maíz revienta con el calor y se da la vuelta para convertirse en palomitas blancas y esponjosas. El arroz y una nube de azúcar nunca explotan así."
    }
  },
  {
    "id": "r007",
    "kind": "what",
    "level": 1,
    "key": 1,
    "nl": {
      "title": "Twee raampjes",
      "story": [
        "Ik zit op je neus en ik hou me vast aan je oren.",
        "Ik heb twee raampjes, maar ik ben geen huis.",
        "Met mij op is het bord in de klas weer scherp.",
        "Drink je hete thee, dan besla ik.",
        "Zonder mij worden de letters in je boek wazig."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een hoed",
        "Een masker",
        "Een raam",
        "Een bril"
      ],
      "answer": 3,
      "explain": "Een bril rust op je neus en je oren, en de twee glazen zijn de raampjes. Een masker zit ook op je neus, maar daarmee worden letters niet scherper."
    },
    "en": {
      "title": "Two windows",
      "story": [
        "I sit on your nose and hold on to your ears.",
        "I have two windows, but I am not a house.",
        "With me on, the words on the board are sharp again.",
        "When you drink hot tea, I steam up.",
        "Without me, the letters in your book go all blurry."
      ],
      "question": "What am I?",
      "options": [
        "A hat",
        "A mask",
        "A window",
        "Glasses"
      ],
      "answer": 3,
      "explain": "Glasses rest on your nose and ears, and their two lenses are the windows. A mask also sits on your nose, but it does not make the letters sharp."
    },
    "de": {
      "title": "Zwei kleine Fenster",
      "story": [
        "Ich sitze auf deiner Nase und halte mich an deinen Ohren fest.",
        "Ich habe zwei Fenster, aber ich bin kein Haus.",
        "Wenn du mich trägst, sind die Wörter an der Tafel wieder scharf.",
        "Wenn du heißen Tee trinkst, beschlage ich.",
        "Ohne mich werden die Buchstaben in deinem Buch ganz verschwommen."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Hut",
        "Eine Maske",
        "Ein Fenster",
        "Eine Brille"
      ],
      "answer": 3,
      "explain": "Eine Brille ruht auf Nase und Ohren, und ihre beiden Gläser sind die Fenster. Eine Maske sitzt auch auf der Nase, aber damit werden Buchstaben nicht scharf."
    },
    "fr": {
      "title": "Deux fenêtres",
      "story": [
        "Je me pose sur votre nez et je m’accroche à vos oreilles.",
        "J’ai deux fenêtres, mais je ne suis pas une maison.",
        "Avec moi sur le nez, les mots au tableau redeviennent nets.",
        "Quand vous buvez du thé chaud, je me couvre de buée.",
        "Sans moi, les lettres de votre livre deviennent toutes floues."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Un chapeau",
        "Un masque",
        "Une fenêtre",
        "Une paire de lunettes"
      ],
      "answer": 3,
      "explain": "Une paire de lunettes repose sur votre nez et vos oreilles, et ses deux verres sont les fenêtres. Un masque se pose aussi sur le nez, mais il ne rend pas les lettres nettes."
    },
    "es": {
      "title": "Dos ventanas",
      "story": [
        "Me apoyo en tu nariz y me agarro a tus orejas.",
        "Tengo dos ventanas, pero no soy una casa.",
        "Conmigo, las palabras de la pizarra vuelven a verse claras.",
        "Cuando bebes té caliente, me empaño.",
        "Sin mí, las letras de tu libro se ven borrosas."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Un sombrero",
        "Una máscara",
        "Una ventana",
        "Unas gafas"
      ],
      "answer": 3,
      "explain": "Las gafas se apoyan en tu nariz y tus orejas, y sus dos cristales son las ventanas. Una máscara también va en la nariz, pero no hace que las letras se vean claras."
    }
  },
  {
    "id": "r008",
    "kind": "what",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Ongevraagd bezoek",
      "story": [
        "Ik kom zonder dat iemand me vraagt, vaak als je prik te snel opdrinkt.",
        "Ik laat je borst vanzelf opspringen.",
        "Om de paar tellen laat ik je een gek geluidje maken, of je wilt of niet.",
        "Mensen proberen me weg te jagen door ineens boe te roepen.",
        "Niemand weet hoe je me kwijtraakt; ik ga als ik daar zin in heb."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een nies",
        "Een hoest",
        "De hik",
        "Een boer"
      ],
      "answer": 2,
      "explain": "De hik laat je borst om de paar tellen opspringen met een gek geluidje, en mensen willen hem wegjagen met een schrik. Een nies of een boer is in één keer voorbij."
    },
    "en": {
      "title": "Uninvited guest",
      "story": [
        "I come without being asked, often after you gulp down fizzy lemonade.",
        "I make your chest jump all by itself.",
        "Every few seconds I make you let out a funny little sound, whether you like it or not.",
        "People try to chase me away by shouting boo at you.",
        "Nobody knows how to get rid of me; I leave when I feel like it."
      ],
      "question": "What am I?",
      "options": [
        "A sneeze",
        "A cough",
        "The hiccups",
        "A burp"
      ],
      "answer": 2,
      "explain": "The hiccups make your chest jump every few seconds with a funny little sound, and people try to scare them away. A sneeze or a burp comes once and is over."
    },
    "de": {
      "title": "Ungebetener Gast",
      "story": [
        "Ich komme ungefragt, oft wenn du zu schnell Sprudel oder Limo trinkst.",
        "Ich lasse deine Brust ganz von selbst hüpfen.",
        "Alle paar Sekunden machst du wegen mir ein komisches kleines Geräusch, ob du willst oder nicht.",
        "Manche wollen mich verjagen, indem sie plötzlich „Buh!“ rufen.",
        "Niemand weiß, wie man mich loswird; ich gehe erst, wenn ich Lust habe."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Nieser",
        "Ein Husten",
        "Der Schluckauf",
        "Ein Rülpser"
      ],
      "answer": 2,
      "explain": "Beim Schluckauf hüpft deine Brust alle paar Sekunden mit einem komischen Geräusch, und manche wollen ihn mit einem Schreck verjagen. Ein Nieser oder Rülpser ist sofort vorbei."
    },
    "fr": {
      "title": "Un invité surprise",
      "story": [
        "J’arrive sans qu’on m’invite, souvent quand vous buvez de la limonade trop vite.",
        "Je fais sursauter votre poitrine sans prévenir.",
        "Toutes les deux ou trois secondes, je vous fais faire un drôle de petit bruit, malgré vous.",
        "Les gens essaient de me faire fuir en vous criant « bouh ! ».",
        "Personne ne sait comment me chasser ; je pars quand j’en ai envie."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Un éternuement",
        "Une toux",
        "Le hoquet",
        "Un rot"
      ],
      "answer": 2,
      "explain": "Le hoquet fait sursauter votre poitrine toutes les deux ou trois secondes avec un petit bruit, et on essaie de le chasser en faisant peur. Un éternuement ou un rot arrive une seule fois."
    },
    "es": {
      "title": "Visita sin invitación",
      "story": [
        "Llego sin que nadie me llame, muchas veces después de beber refresco con gas muy rápido.",
        "Hago que tu pecho dé saltitos sin que puedas evitarlo.",
        "Cada pocos segundos hago que sueltes un ruidito gracioso, quieras o no.",
        "La gente intenta echarme gritándote «¡bu!» de golpe.",
        "Nadie sabe cómo librarse de mí; me marcho cuando me da la gana."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Un estornudo",
        "La tos",
        "El hipo",
        "Un eructo"
      ],
      "answer": 2,
      "explain": "El hipo hace que tu pecho dé saltitos cada pocos segundos con un ruidito gracioso, y la gente intenta quitarlo con un susto. Un estornudo o un eructo pasan de una vez."
    }
  },
  {
    "id": "r009",
    "kind": "what",
    "level": 1,
    "key": 1,
    "nl": {
      "title": "Nooit gezien",
      "story": [
        "Ik ben het luidste in de lucht, maar niemand heeft me ooit gezien.",
        "Mijn felle vriend komt altijd eerst, en ik kom rommelend achter hem aan.",
        "Hoe verder weg ik ben, hoe langer je op me wacht.",
        "Honden kruipen onder het bed als ze me horen.",
        "Ik kom alleen als het onweert."
      ],
      "question": "Wat ben ik?",
      "options": [
        "De bliksem",
        "De donder",
        "Vuurwerk",
        "Een vliegtuig"
      ],
      "answer": 1,
      "explain": "Eerst zie je de bliksem, dan hoor je de donder, en hoe verder het onweer, hoe langer je wacht. Bliksem en vuurwerk kun je wél zien."
    },
    "en": {
      "title": "Never seen",
      "story": [
        "I am the loudest thing in the sky, but nobody has ever seen me.",
        "My bright friend always arrives first, and I come rumbling after him.",
        "The farther away I am, the longer you wait for me.",
        "Dogs hide under the bed when they hear me.",
        "I only come out when there is a storm."
      ],
      "question": "What am I?",
      "options": [
        "Lightning",
        "Thunder",
        "Fireworks",
        "An aeroplane"
      ],
      "answer": 1,
      "explain": "First you see the lightning, then you hear the thunder, and the farther the storm, the longer the wait. Lightning and fireworks you can see."
    },
    "de": {
      "title": "Nie gesehen",
      "story": [
        "Ich bin das Lauteste am Himmel, aber noch niemand hat mich gesehen.",
        "Mein heller Freund kommt immer zuerst, und ich komme rumpelnd hinterher.",
        "Je weiter ich weg bin, desto länger wartest du auf mich.",
        "Hunde verstecken sich unter dem Bett, wenn sie mich hören.",
        "Ich komme nur, wenn es gewittert."
      ],
      "question": "Was bin ich?",
      "options": [
        "Der Blitz",
        "Der Donner",
        "Feuerwerk",
        "Ein Flugzeug"
      ],
      "answer": 1,
      "explain": "Erst siehst du den Blitz, dann hörst du den Donner, und je weiter das Gewitter weg ist, desto länger wartest du. Blitze und Feuerwerk kann man sehen."
    },
    "fr": {
      "title": "Jamais vu",
      "story": [
        "Je suis ce qu’il y a de plus bruyant dans le ciel, mais personne ne m’a jamais vu.",
        "Mon ami très brillant arrive toujours en premier, et je viens gronder derrière lui.",
        "Plus je suis loin, plus vous m’attendez longtemps.",
        "Les chiens se cachent sous le lit quand ils m’entendent.",
        "Je ne viens que quand il y a de l’orage."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "L’éclair",
        "Le tonnerre",
        "Un feu d’artifice",
        "Un avion"
      ],
      "answer": 1,
      "explain": "On voit d’abord l’éclair, puis on entend le tonnerre, et plus l’orage est loin, plus on attend longtemps. L’éclair et le feu d’artifice, eux, se voient."
    },
    "es": {
      "title": "Nadie me ha visto",
      "story": [
        "Soy lo que suena más fuerte en el cielo, pero nadie me ha visto nunca.",
        "Mi amigo brillante siempre llega primero, y yo vengo retumbando detrás de él.",
        "Cuanto más lejos estoy, más tiempo tienes que esperar para oírme.",
        "Los perros se esconden debajo de la cama cuando me oyen.",
        "Solo salgo cuando hay tormenta."
      ],
      "question": "¿Qué soy?",
      "options": [
        "El relámpago",
        "El trueno",
        "Los fuegos artificiales",
        "Un avión"
      ],
      "answer": 1,
      "explain": "Primero ves el relámpago, luego oyes el trueno, y cuanto más lejos está la tormenta, más tardas en oírlo. El relámpago y los fuegos artificiales sí se pueden ver."
    }
  },
  {
    "id": "r010",
    "kind": "what",
    "level": 1,
    "key": 4,
    "nl": {
      "title": "Zo licht als niets",
      "story": [
        "Ik kan een hele straat verstoppen, maar je kunt me niet vastpakken.",
        "Je loopt dwars door me heen, maar je laat geen voetstap in me achter.",
        "Ik maak de wereld grijs, zacht en heel stil.",
        "Auto’s doen hun lichten aan als ik er ben.",
        "Wordt de zon warm, dan verdwijn ik zonder gedag te zeggen."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Mist",
        "Sneeuw",
        "Rook",
        "Regen"
      ],
      "answer": 0,
      "explain": "Mist verstopt de straat, je loopt er spoorloos doorheen, en de warme zon laat hem verdwijnen. In sneeuw laat je voetstappen achter, en rook wacht niet op de zon."
    },
    "en": {
      "title": "Light as nothing",
      "story": [
        "I can hide a whole street, but you cannot hold me.",
        "You walk right through me, yet you leave no footprints in me.",
        "I make the world grey, soft and very quiet.",
        "Cars switch on their lights when I am around.",
        "When the sun grows warm, I vanish without saying goodbye."
      ],
      "question": "What am I?",
      "options": [
        "Fog",
        "Snow",
        "Smoke",
        "Rain"
      ],
      "answer": 0,
      "explain": "Fog hides the street, you walk right through it without a trace, and the warm sun makes it disappear. In snow you leave footprints, and smoke does not wait for the sun."
    },
    "de": {
      "title": "So leicht wie nichts",
      "story": [
        "Ich kann eine ganze Straße verstecken, aber du kannst mich nicht festhalten.",
        "Du gehst mitten durch mich hindurch, aber hinterlässt keine Fußspuren.",
        "Ich mache die Welt grau, weich und ganz still.",
        "Autos machen ihr Licht an, wenn ich da bin.",
        "Wenn die Sonne warm wird, verschwinde ich, ohne Tschüss zu sagen."
      ],
      "question": "Was bin ich?",
      "options": [
        "Nebel",
        "Schnee",
        "Rauch",
        "Regen"
      ],
      "answer": 0,
      "explain": "Nebel versteckt die Straße, du gehst spurlos durch ihn hindurch, und die warme Sonne lässt ihn verschwinden. Im Schnee bleiben Fußspuren, und Rauch wartet nicht auf die Sonne."
    },
    "fr": {
      "title": "Sans aucun poids",
      "story": [
        "Je peux cacher toute une rue, mais vous ne pouvez pas m’attraper.",
        "Vous me traversez en marchant, mais sans laisser la moindre trace de pas.",
        "Je rends le monde gris, doux et très silencieux.",
        "Les voitures allument leurs phares quand je suis là.",
        "Quand le soleil réchauffe l’air, je disparais sans dire au revoir."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Le brouillard",
        "La neige",
        "La fumée",
        "La pluie"
      ],
      "answer": 0,
      "explain": "Le brouillard cache la rue, on le traverse sans laisser de traces, et le soleil chaud le fait disparaître. Dans la neige on laisse des traces de pas, et la fumée n’attend pas le soleil."
    },
    "es": {
      "title": "No pesa nada",
      "story": [
        "Puedo esconder una calle entera, pero no puedes agarrarme.",
        "Caminas justo a través de mí, pero no dejas ni una huella.",
        "Hago que el mundo se vuelva gris, suave y muy silencioso.",
        "Los coches encienden las luces cuando aparezco.",
        "Cuando el sol calienta, desaparezco sin decir adiós."
      ],
      "question": "¿Qué soy?",
      "options": [
        "La niebla",
        "La nieve",
        "El humo",
        "La lluvia"
      ],
      "answer": 0,
      "explain": "La niebla esconde la calle, la atraviesas sin dejar rastro y el sol caliente la hace desaparecer. En la nieve dejas huellas, y el humo no espera al sol."
    }
  },
  {
    "id": "r011",
    "kind": "what",
    "level": 1,
    "key": 0,
    "nl": {
      "title": "Een brug van kleur",
      "story": [
        "Ik kom alleen als de zon en de regen er samen zijn.",
        "Ik ben een brug over de lucht, maar niemand kan over me lopen.",
        "Mijn kleuren draag ik altijd in dezelfde volgorde.",
        "Hoe dichter je bij me komt, hoe verder ik wegschuif.",
        "Oude verhalen zeggen dat er aan mijn eind een pot met goud staat."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een vlieger",
        "Het noorderlicht",
        "Een wolk",
        "Een regenboog"
      ],
      "answer": 3,
      "explain": "Een regenboog heeft zon en regendruppels tegelijk nodig, en zijn eind haal je nooit. Het noorderlicht heeft ook kleuren, maar daar is geen regen voor nodig."
    },
    "en": {
      "title": "A bridge of colour",
      "story": [
        "I only come when the sun and the rain are out together.",
        "I am a bridge across the sky, but nobody can walk over me.",
        "I always wear my colours in the same order.",
        "The closer you walk to me, the farther I move away.",
        "Old stories say there is a pot of gold at my end."
      ],
      "question": "What am I?",
      "options": [
        "A kite",
        "The northern lights",
        "A cloud",
        "A rainbow"
      ],
      "answer": 3,
      "explain": "A rainbow needs sunshine and raindrops at the same time, and you can never reach its end. The northern lights have colours too, but they do not need rain."
    },
    "de": {
      "title": "Eine Brücke aus Farben",
      "story": [
        "Ich komme nur, wenn Sonne und Regen gleichzeitig da sind.",
        "Ich bin eine Brücke am Himmel, aber niemand kann über mich gehen.",
        "Meine Farben trage ich immer in derselben Reihenfolge.",
        "Je näher du mir kommst, desto weiter rücke ich weg.",
        "Alte Geschichten erzählen, dass an meinem Ende ein Topf voller Gold steht."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Drachen",
        "Das Nordlicht",
        "Eine Wolke",
        "Ein Regenbogen"
      ],
      "answer": 3,
      "explain": "Ein Regenbogen braucht Sonne und Regentropfen zugleich, und sein Ende erreichst du nie. Das Nordlicht hat auch Farben, braucht aber keinen Regen."
    },
    "fr": {
      "title": "Un pont de couleurs",
      "story": [
        "Je n’apparais que quand le soleil et la pluie sont là ensemble.",
        "Je suis un pont dans le ciel, mais personne ne peut marcher dessus.",
        "Je porte toujours mes couleurs dans le même ordre.",
        "Plus vous marchez vers moi, plus je m’éloigne.",
        "De vieilles histoires disent qu’un pot d’or attend tout au bout de moi."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Un cerf-volant",
        "Une aurore boréale",
        "Un nuage",
        "Un arc-en-ciel"
      ],
      "answer": 3,
      "explain": "Un arc-en-ciel a besoin de soleil et de pluie en même temps, et on n’atteint jamais son bout. Une aurore boréale a aussi des couleurs, mais elle n’a pas besoin de pluie."
    },
    "es": {
      "title": "Un puente de colores",
      "story": [
        "Solo aparezco cuando el sol y la lluvia salen a la vez.",
        "Soy un puente en el cielo, pero nadie puede caminar sobre mí.",
        "Siempre llevo mis colores en el mismo orden.",
        "Cuanto más te acercas a mí, más lejos me marcho.",
        "Los cuentos antiguos dicen que donde termino hay una olla de oro."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Una cometa",
        "La aurora boreal",
        "Una nube",
        "Un arcoíris"
      ],
      "answer": 3,
      "explain": "Un arcoíris necesita sol y gotas de lluvia a la vez, y nunca puedes llegar a su final. La aurora boreal también tiene colores, pero no necesita lluvia."
    }
  },
  {
    "id": "r012",
    "kind": "what",
    "level": 1,
    "key": 2,
    "nl": {
      "title": "Zoute druppels",
      "story": [
        "Ik ben zout, maar niemand strooit mij op zijn patat.",
        "Ik kom als je verdrietig bent, maar ook als je heel hard lacht.",
        "Zelfs een ui haalt me tevoorschijn, al ben je nog zo vrolijk.",
        "Ik rol over je wangen en jij veegt me weg.",
        "Je ogen maken mij."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Zweet",
        "Regendruppels",
        "Tranen",
        "Een verkoudheid"
      ],
      "answer": 2,
      "explain": "Tranen zijn zout en komen van verdriet, van hard lachen en van uien snijden. Zweet is ook zout en loopt over je wangen, maar van een ui ga je niet zweten."
    },
    "en": {
      "title": "Salty drops",
      "story": [
        "I am salty, but nobody sprinkles me on their chips.",
        "I come when you are sad, but also when you laugh really hard.",
        "Even an onion can bring me when you are perfectly happy.",
        "I roll down your cheeks, and you wipe me away.",
        "Your eyes make me."
      ],
      "question": "What am I?",
      "options": [
        "Sweat",
        "Raindrops",
        "Tears",
        "A cold"
      ],
      "answer": 2,
      "explain": "Tears are salty and come from sadness, from laughing and from cutting an onion. Sweat is salty too and runs down your cheeks, but an onion never makes you sweat."
    },
    "de": {
      "title": "Salzige Tropfen",
      "story": [
        "Ich bin salzig, aber niemand streut mich auf seine Pommes.",
        "Ich komme, wenn du traurig bist, aber auch, wenn du richtig laut lachst.",
        "Sogar eine Zwiebel lockt mich hervor, auch wenn du total fröhlich bist.",
        "Ich rolle über deine Wangen, und du wischst mich weg.",
        "Deine Augen machen mich."
      ],
      "question": "Was bin ich?",
      "options": [
        "Schweiß",
        "Regentropfen",
        "Tränen",
        "Eine Erkältung"
      ],
      "answer": 2,
      "explain": "Tränen sind salzig und kommen bei Trauer, beim Lachen und beim Zwiebelschneiden. Schweiß ist auch salzig und läuft über die Wangen, aber von einer Zwiebel schwitzt du nicht."
    },
    "fr": {
      "title": "Une goutte salée",
      "story": [
        "J’ai un goût salé, mais personne ne me met sur ses frites.",
        "J’arrive quand vous êtes triste, mais aussi quand vous riez très fort.",
        "Même un oignon peut me faire venir quand vous êtes de très bonne humeur.",
        "Je coule sur votre joue, et vous m’essuyez.",
        "Vos yeux me fabriquent."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "La sueur",
        "Une goutte de pluie",
        "Une larme",
        "Un rhume"
      ],
      "answer": 2,
      "explain": "Les larmes sont salées et viennent de la tristesse, du rire ou d’un oignon qu’on coupe. La sueur est salée aussi et coule sur les joues, mais un oignon ne fait jamais transpirer."
    },
    "es": {
      "title": "Gotas saladas",
      "story": [
        "Tengo sabor salado, pero nadie me echa en las patatas fritas.",
        "Aparezco cuando estás triste, pero también cuando te ríes a carcajadas.",
        "Hasta una cebolla puede hacerme salir aunque estés muy feliz.",
        "Resbalo por tus mejillas y tú me secas.",
        "Tus ojos me fabrican."
      ],
      "question": "¿Qué soy?",
      "options": [
        "El sudor",
        "Gotas de lluvia",
        "Las lágrimas",
        "Un resfriado"
      ],
      "answer": 2,
      "explain": "Las lágrimas tienen sabor salado y salen por tristeza, por reír mucho o al cortar una cebolla. El sudor también es salado y resbala por tus mejillas, pero una cebolla nunca te hace sudar."
    }
  },
  {
    "id": "r013",
    "kind": "what",
    "level": 1,
    "key": 2,
    "nl": {
      "title": "Alleen als je slaapt",
      "story": [
        "Ik kom alleen als je diep in slaap bent.",
        "Iedereen in de kamer hoort mij, behalve jij.",
        "Soms klink ik als een biggetje, soms als een tractor.",
        "De volgende ochtend zweer je dat je dat nooit doet.",
        "Een zacht porretje in je zij laat me even stoppen."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Praten in je slaap",
        "Snurken",
        "Een droom",
        "Een wekker"
      ],
      "answer": 1,
      "explain": "Als je snurkt, hoort iedereen het behalve de slaper, en die ontkent het de volgende ochtend. Praten in je slaap hoor je ook niet, maar dat klinkt niet als een tractor."
    },
    "en": {
      "title": "Only when asleep",
      "story": [
        "I only come when you are fast asleep.",
        "Everyone in the room can hear me, except you.",
        "Sometimes I sound like a little pig, sometimes like a tractor.",
        "The next morning you swear you never made a sound.",
        "A gentle poke in the side makes me stop for a while."
      ],
      "question": "What am I?",
      "options": [
        "Talking in your sleep",
        "Snoring",
        "A dream",
        "An alarm clock"
      ],
      "answer": 1,
      "explain": "When you snore, everyone hears it except the sleeper, who denies it the next morning. Talking in your sleep you do not hear either, but it does not sound like a tractor."
    },
    "de": {
      "title": "Nur im Schlaf",
      "story": [
        "Ich komme nur, wenn du tief und fest schläfst.",
        "Alle im Zimmer hören mich, außer dir.",
        "Manchmal klinge ich wie ein Schweinchen, manchmal wie ein Traktor.",
        "Am nächsten Morgen schwörst du, dass du keinen Mucks gemacht hast.",
        "Ein sanfter Stupser in die Seite lässt mich kurz aufhören."
      ],
      "question": "Was bin ich?",
      "options": [
        "Im Schlaf reden",
        "Schnarchen",
        "Ein Traum",
        "Ein Wecker"
      ],
      "answer": 1,
      "explain": "Wenn du schnarchst, hören es alle außer dir, und am nächsten Morgen streitest du es ab. Im Schlaf reden hörst du auch nicht, aber das klingt nicht wie ein Traktor."
    },
    "fr": {
      "title": "Seulement en dormant",
      "story": [
        "Je ne viens que quand vous dormez profondément.",
        "Tout le monde dans la pièce m’entend, sauf vous.",
        "Parfois je fais le bruit d’un petit cochon, parfois celui d’un tracteur.",
        "Le lendemain matin, vous jurez que vous n’avez pas fait un seul bruit.",
        "Un petit coup de coude dans le côté m’arrête un moment."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Parler en dormant",
        "Un ronflement",
        "Un rêve",
        "Un réveil"
      ],
      "answer": 1,
      "explain": "Quand on ronfle, tout le monde l’entend sauf le dormeur, qui le nie le lendemain matin. On ne s’entend pas non plus parler en dormant, mais cela ne fait pas un bruit de tracteur."
    },
    "es": {
      "title": "Solo cuando duermes",
      "story": [
        "Solo aparezco cuando estás bien dormido.",
        "Todo el mundo en la habitación puede oírme, menos tú.",
        "A veces sueno como un cerdito y a veces como un tractor.",
        "A la mañana siguiente juras que no hiciste ni un ruido.",
        "Un toquecito suave en el costado me hace parar un rato."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Hablar dormido",
        "Roncar",
        "Un sueño",
        "Un despertador"
      ],
      "answer": 1,
      "explain": "Cuando roncas, todo el mundo te oye menos tú, y por la mañana dices que no es verdad. Hablar dormido tampoco lo oyes, pero no suena como un tractor."
    }
  },
  {
    "id": "r014",
    "kind": "what",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Zaag me door",
      "story": [
        "Elke stok heeft precies één van mij.",
        "Ik zit nooit aan het begin en nooit aan het eind.",
        "Zaag de stok dwars door mij heen, en ik ben niet weg.",
        "Er zijn er ineens twee van mij: in elke helft één.",
        "Zoek me halverwege, dan vind je me."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Het midden",
        "Een uiteinde",
        "Een knoop",
        "Een helft"
      ],
      "answer": 0,
      "explain": "Elke stok heeft één midden. Zaag je hem daar door, dan heeft elke helft weer een eigen midden: nu zijn het er twee. Een stok heeft twee uiteinden, niet één."
    },
    "en": {
      "title": "Cut me in two",
      "story": [
        "Every stick has exactly one of me.",
        "I am never at the start and never at the end.",
        "Cut the stick right through me, and I do not disappear.",
        "Instead there are suddenly two of me, one in each half.",
        "Look for me halfway, and you will find me."
      ],
      "question": "What am I?",
      "options": [
        "The middle",
        "An end",
        "A knot",
        "A half"
      ],
      "answer": 0,
      "explain": "Every stick has one middle. Cut it there, and each half has its own middle, so now there are two. A stick has two ends, not one."
    },
    "de": {
      "title": "Säg mich durch",
      "story": [
        "Jeder Stock hat genau eins von mir.",
        "Ich bin nie am Anfang und nie am Ende.",
        "Säg den Stock genau durch mich hindurch, und ich bin nicht weg.",
        "Stattdessen gibt es mich plötzlich zweimal, in jeder Hälfte einmal.",
        "Such mich auf halbem Weg, dann findest du mich."
      ],
      "question": "Was bin ich?",
      "options": [
        "Die Mitte",
        "Ein Ende",
        "Ein Knoten",
        "Eine Hälfte"
      ],
      "answer": 0,
      "explain": "Jeder Stock hat eine Mitte. Sägst du ihn dort durch, hat jede Hälfte eine eigene Mitte, also gibt es nun zwei. Ein Stock hat zwei Enden, nicht eins."
    },
    "fr": {
      "title": "Coupez-moi en deux",
      "story": [
        "Dans chaque bâton, je n’existe qu’une seule fois.",
        "Je ne suis jamais au début et jamais à la fin.",
        "Coupez le bâton en plein sur moi, et je ne disparais pas.",
        "Au contraire, me voilà soudain en double : on me trouve dans chaque moitié.",
        "Cherchez-moi à mi-chemin, et vous me trouverez."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Le milieu",
        "Un bout",
        "Un nœud",
        "Une moitié"
      ],
      "answer": 0,
      "explain": "Chaque bâton a un seul milieu, et si on le coupe à cet endroit, chaque moitié a le sien, ce qui en fait deux. Un bâton a deux bouts, pas un seul."
    },
    "es": {
      "title": "Córtame por la mitad",
      "story": [
        "En cada palo solo estoy una vez.",
        "Nunca estoy al principio ni al final.",
        "Si cortas el palo justo por donde estoy, no desaparezco.",
        "Al contrario: de pronto somos dos, uno en cada mitad.",
        "Búscame justo a mitad de camino y me encontrarás."
      ],
      "question": "¿Qué soy?",
      "options": [
        "El centro",
        "Un extremo",
        "Un nudo",
        "Una mitad"
      ],
      "answer": 0,
      "explain": "Cada palo tiene un solo centro y, si lo cortas por ahí, cada mitad tiene el suyo, así que ahora hay dos. Un palo tiene dos extremos, no uno."
    }
  },
  {
    "id": "r015",
    "kind": "how",
    "level": 1,
    "key": 4,
    "nl": {
      "title": "Midden in de vijver",
      "story": [
        "In de zomer roeit Sara met haar bootje naar het midden van de vijver.",
        "In de winter staat ze op precies dezelfde plek, zonder boot.",
        "Ze heeft geen brug en geen stelten, en haar voeten blijven droog.",
        "Ze draagt een warme sjaal en wanten.",
        "Om haar heen glijden andere kinderen voorbij op hun schaatsen."
      ],
      "question": "Hoe kan Sara midden in de vijver staan?",
      "options": [
        "De vijver is drooggevallen",
        "Ze staat op een grote steen",
        "Ze staat op een drijvende mat",
        "De vijver is bevroren"
      ],
      "answer": 3,
      "explain": "In de winter is de vijver bevroren, dus Sara staat midden op het ijs. De schaatsers om haar heen verraden het."
    },
    "en": {
      "title": "The middle of the pond",
      "story": [
        "In summer, Sara rows her little boat to the middle of the pond.",
        "In winter she stands in exactly the same spot, without a boat.",
        "She has no bridge and no stilts, and her feet stay dry.",
        "She is wearing a warm scarf and mittens.",
        "All around her, other children glide past on their skates."
      ],
      "question": "How can Sara stand in the middle of the pond?",
      "options": [
        "The pond has dried up",
        "She stands on a big rock",
        "She is on a floating mat",
        "The pond is frozen"
      ],
      "answer": 3,
      "explain": "In winter the pond is frozen, so Sara can stand on the ice in the middle. The skaters around her give it away."
    },
    "de": {
      "title": "Mitten im Teich",
      "story": [
        "Im Sommer rudert Sara mit ihrem kleinen Boot in die Mitte des Teichs.",
        "Im Winter steht sie an genau derselben Stelle, ohne Boot.",
        "Sie hat keine Brücke und keine Stelzen, und ihre Füße bleiben trocken.",
        "Sie trägt einen warmen Schal und Fäustlinge.",
        "Um sie herum gleiten andere Kinder auf Schlittschuhen vorbei."
      ],
      "question": "Wie kann Sara mitten im Teich stehen?",
      "options": [
        "Der Teich ist ausgetrocknet",
        "Sie steht auf einem großen Stein",
        "Sie steht auf einer Schwimmmatte",
        "Der Teich ist zugefroren"
      ],
      "answer": 3,
      "explain": "Im Winter ist der Teich zugefroren, sodass Sara mitten auf dem Eis stehen kann. Die Schlittschuhläufer um sie herum verraten es."
    },
    "fr": {
      "title": "Au milieu de l’étang",
      "story": [
        "En été, Sara rame dans sa petite barque jusqu’au milieu de l’étang.",
        "En hiver, elle se tient exactement au même endroit, sans barque.",
        "Elle n’a ni pont ni échasses, et ses pieds restent au sec.",
        "Elle porte une écharpe chaude et des moufles.",
        "Tout autour d’elle, d’autres enfants glissent en patins à glace."
      ],
      "question": "Comment Sara peut-elle se tenir au milieu de l’étang ?",
      "options": [
        "L’étang s’est asséché",
        "Elle est sur un gros rocher",
        "Elle est sur un tapis flottant",
        "L’étang est gelé"
      ],
      "answer": 3,
      "explain": "En hiver, l’étang est gelé, donc Sara peut se tenir debout sur la glace au milieu. Les patineurs autour d’elle donnent la réponse."
    },
    "es": {
      "title": "En medio del estanque",
      "story": [
        "En verano, Sara rema en su barquita hasta el centro del estanque.",
        "En invierno está de pie exactamente en el mismo sitio, sin barca.",
        "No tiene puente ni zancos, y sus pies siguen secos.",
        "Lleva una bufanda calentita y manoplas.",
        "A su alrededor, otros niños pasan deslizándose en patines."
      ],
      "question": "¿Cómo puede Sara estar de pie en medio del estanque?",
      "options": [
        "El estanque se ha secado",
        "Está subida en una piedra grande",
        "Está sobre una colchoneta flotante",
        "El estanque está helado"
      ],
      "answer": 3,
      "explain": "En invierno el estanque está helado, así que Sara puede estar de pie sobre el hielo en el centro. Los niños con patines a su alrededor dan la pista."
    }
  },
  {
    "id": "r016",
    "kind": "how",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Rennen op de plek",
      "story": [
        "Elke ochtend rent Omar vijf kilometer.",
        "Hij zweet, hij hijgt en hij rent de hele tijd rechtdoor.",
        "Hij slaat nooit een hoek om en rent nooit in een rondje.",
        "Toch staat hij na een half uur precies waar hij begon.",
        "Hij is zijn kamer niet eens uit geweest."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Hij rent rondjes om zijn bed",
        "Hij heeft het gedroomd",
        "Hij rent de trap op en af",
        "Hij rent op een loopband"
      ],
      "answer": 3,
      "explain": "Op een loopband draait de band onder je voeten, dus je rent rechtdoor en blijft op dezelfde plek. Om het bed is een rondje, en de trap is buiten zijn kamer."
    },
    "en": {
      "title": "Running nowhere",
      "story": [
        "Every morning, Omar runs five kilometres.",
        "He sweats, he puffs, and he runs straight ahead the whole time.",
        "He never turns a corner and never runs in a circle.",
        "Yet after half an hour he is exactly where he started.",
        "He never even left his own room."
      ],
      "question": "How can that be?",
      "options": [
        "He runs around his bed",
        "He only dreamt it",
        "He runs up and down the stairs",
        "He runs on a treadmill"
      ],
      "answer": 3,
      "explain": "On a treadmill the belt moves under your feet, so you run straight ahead and stay in the same place. Around the bed would be a circle, and the stairs are outside his room."
    },
    "de": {
      "title": "Laufen auf der Stelle",
      "story": [
        "Jeden Morgen läuft Omar fünf Kilometer.",
        "Er schwitzt, er keucht und er läuft die ganze Zeit geradeaus.",
        "Er biegt nie um eine Ecke ab und läuft nie im Kreis.",
        "Doch nach einer halben Stunde ist er genau dort, wo er gestartet ist.",
        "Er hat nicht einmal sein Zimmer verlassen."
      ],
      "question": "Wie kann das sein?",
      "options": [
        "Er läuft um sein Bett herum",
        "Er hat es nur geträumt",
        "Er läuft die Treppe hoch und runter",
        "Er läuft auf einem Laufband"
      ],
      "answer": 3,
      "explain": "Auf einem Laufband bewegt sich das Band unter den Füßen, also läufst du geradeaus und bleibst am selben Platz. Um das Bett wäre ein Kreis, und die Treppe liegt außerhalb seines Zimmers."
    },
    "fr": {
      "title": "Courir sur place",
      "story": [
        "Chaque matin, Omar court cinq kilomètres.",
        "Il transpire, il souffle fort et il court tout droit tout le temps.",
        "Il ne tourne jamais et ne court jamais en rond.",
        "Pourtant, au bout d’une demi-heure, il est exactement à son point de départ.",
        "Il n’est même pas sorti de sa chambre."
      ],
      "question": "Comment est-ce possible ?",
      "options": [
        "Il court autour de son lit",
        "Il l’a seulement rêvé",
        "Il monte et descend l’escalier",
        "Il court sur un tapis de course"
      ],
      "answer": 3,
      "explain": "Sur un tapis de course, la bande défile sous les pieds, donc on court tout droit sans bouger de place. Autour du lit, il tournerait en rond, et l’escalier est hors de sa chambre."
    },
    "es": {
      "title": "Correr sin avanzar",
      "story": [
        "Todas las mañanas, Omar corre cinco kilómetros.",
        "Suda, resopla y corre en línea recta todo el rato.",
        "Nunca dobla una esquina ni corre en círculos.",
        "Pero después de media hora está exactamente donde empezó.",
        "Ni siquiera ha salido de su habitación."
      ],
      "question": "¿Cómo es posible?",
      "options": [
        "Corre dando vueltas a su cama",
        "Solo lo ha soñado",
        "Sube y baja las escaleras corriendo",
        "Corre en una cinta de correr"
      ],
      "answer": 3,
      "explain": "En una cinta de correr la banda se mueve bajo tus pies, así que corres recto sin moverte del sitio. Dar vueltas a la cama sería un círculo, y las escaleras están fuera de su habitación."
    }
  },
  {
    "id": "r017",
    "kind": "how",
    "level": 1,
    "key": 2,
    "nl": {
      "title": "Een vreemde met een schaar",
      "story": [
        "Tom zit in een hoge stoel met een grote doek om zijn nek.",
        "Achter hem staat een vreemde met een scherpe schaar.",
        "Knip, knip: er vallen stukjes van Tom op de grond.",
        "Tom kijkt alles na in een grote spiegel en is helemaal niet bang.",
        "Na afloop zegt hij zelfs dank je wel en betaalt hij de vreemde."
      ],
      "question": "Wat gebeurt er met Tom?",
      "options": [
        "Hij doet mee aan een goochelshow",
        "Hij wordt geknipt",
        "Hij krijgt een nieuwe jas",
        "Hij gaat op de foto"
      ],
      "answer": 1,
      "explain": "De stukjes van Tom op de grond zijn zijn haren: hij zit bij de kapper. Daarom is hij niet bang en betaalt hij zelfs."
    },
    "en": {
      "title": "A stranger with scissors",
      "story": [
        "Tom sits in a tall chair with a big cloth around his neck.",
        "Behind him stands a stranger with a pair of sharp scissors.",
        "Snip, snip: bits of Tom fall to the floor.",
        "Tom watches it all in a big mirror and is not scared at all.",
        "Afterwards he even says thank you and pays the stranger."
      ],
      "question": "What is happening to Tom?",
      "options": [
        "He is in a magic show",
        "He is having his hair cut",
        "He is getting a new coat",
        "He is having his photo taken"
      ],
      "answer": 1,
      "explain": "The bits of Tom on the floor are his hair: he is at the hairdresser’s. That is why he is not scared and even pays."
    },
    "de": {
      "title": "Ein Fremder mit Schere",
      "story": [
        "Tom sitzt auf einem hohen Stuhl mit einem großen Tuch um den Hals.",
        "Hinter ihm steht ein Fremder mit einer scharfen Schere.",
        "Schnipp, schnapp: Kleine Stücke von Tom fallen auf den Boden.",
        "Tom schaut sich alles in einem großen Spiegel an und hat überhaupt keine Angst.",
        "Danach sagt er sogar Danke und bezahlt den Fremden."
      ],
      "question": "Was passiert mit Tom?",
      "options": [
        "Er ist bei einer Zaubershow",
        "Ihm werden die Haare geschnitten",
        "Er bekommt einen neuen Mantel",
        "Er lässt ein Foto machen"
      ],
      "answer": 1,
      "explain": "Die kleinen Stücke von Tom auf dem Boden sind seine Haare: Er sitzt beim Friseur. Deshalb hat er keine Angst und bezahlt sogar."
    },
    "fr": {
      "title": "Un inconnu aux ciseaux",
      "story": [
        "Tom est assis sur un siège haut avec un grand tissu autour du cou.",
        "Derrière lui se tient un inconnu avec des ciseaux bien coupants.",
        "Clic, clac : des morceaux de Tom tombent par terre.",
        "Tom regarde tout dans un grand miroir et n’a pas peur du tout.",
        "Après, il dit même merci et il paie l’inconnu."
      ],
      "question": "Qu’arrive-t-il à Tom ?",
      "options": [
        "Il participe à un spectacle de magie",
        "Il se fait couper les cheveux",
        "On lui fait un nouveau manteau",
        "Il se fait prendre en photo"
      ],
      "answer": 1,
      "explain": "Les morceaux de Tom par terre sont ses cheveux : il est chez le coiffeur. C’est pour cela qu’il n’a pas peur et qu’il paie même à la fin."
    },
    "es": {
      "title": "Un desconocido con tijeras",
      "story": [
        "Tom está sentado en una silla alta con una tela grande alrededor del cuello.",
        "Detrás de él hay un desconocido con unas tijeras afiladas.",
        "Chas, chas: trocitos de Tom caen al suelo.",
        "Tom lo mira todo en un espejo grande y no tiene nada de miedo.",
        "Al terminar, incluso le da las gracias y le paga al desconocido."
      ],
      "question": "¿Qué le está pasando a Tom?",
      "options": [
        "Está en un espectáculo de magia",
        "Le están cortando el pelo",
        "Le están haciendo un abrigo nuevo",
        "Le están haciendo una foto"
      ],
      "answer": 1,
      "explain": "Los trocitos de Tom que caen al suelo son su pelo: está en la peluquería. Por eso no tiene miedo e incluso paga."
    }
  },
  {
    "id": "r018",
    "kind": "how",
    "level": 1,
    "key": 4,
    "nl": {
      "title": "Dansen in de stilte",
      "story": [
        "Dertig mensen dansen er wild op los in een grote zaal.",
        "Sommigen springen snel, anderen wiegen langzaam, alsof ze andere liedjes horen.",
        "Als Nora binnenkomt, hoort ze alleen schuifelende schoenen en vals gezang.",
        "Er speelt geen enkele luidspreker muziek.",
        "Bij de deur kreeg Nora iets met twee zachte kussentjes en een knopje, maar ze heeft het nog niet opgezet."
      ],
      "question": "Hoe kunnen ze dansen zonder muziek?",
      "options": [
        "Ze horen muziek in hun koptelefoon",
        "De luidsprekers zijn net kapot",
        "Ze oefenen voor een voorstelling",
        "Nora heeft oordopjes in"
      ],
      "answer": 0,
      "explain": "Het is een stille disco: iedereen hoort muziek in zijn eigen koptelefoon, en sommigen hebben een ander liedje gekozen. Nora heeft er geen, dus zij hoort niets."
    },
    "en": {
      "title": "Dancing in silence",
      "story": [
        "Thirty people are dancing wildly in a big room.",
        "Some jump fast, others sway slowly, as if they hear different songs.",
        "When Nora walks in, she only hears shuffling shoes and people singing out of tune.",
        "Not one speaker in the room is playing music.",
        "At the door someone handed Nora something with two soft cushions and a little dial, but she has not put it on yet."
      ],
      "question": "How can they dance without music?",
      "options": [
        "They each hear music in headphones",
        "The speakers have just broken",
        "They are practising for a show",
        "Nora is wearing earplugs"
      ],
      "answer": 0,
      "explain": "It is a silent disco: everyone hears music through their own headphones, and some have picked a different song. Nora has no headphones, so she hears nothing."
    },
    "de": {
      "title": "Tanzen in der Stille",
      "story": [
        "Dreißig Menschen tanzen wild in einem großen Saal.",
        "Manche hüpfen schnell, andere wiegen sich langsam, als ob sie verschiedene Lieder hören.",
        "Als Nora hereinkommt, hört sie nur schlurfende Schuhe und schiefen Gesang.",
        "Aus keinem einzigen Lautsprecher im Raum kommt Musik.",
        "An der Tür bekam Nora etwas mit zwei weichen Polstern und einem kleinen Knopf, aber sie hat es noch nicht aufgesetzt."
      ],
      "question": "Wie können sie ohne Musik tanzen?",
      "options": [
        "Alle hören Musik über Kopfhörer",
        "Die Lautsprecher sind gerade kaputt",
        "Sie üben für eine Aufführung",
        "Nora trägt Ohrstöpsel"
      ],
      "answer": 0,
      "explain": "Es ist eine stille Disco: Alle hören Musik über ihre eigenen Kopfhörer, und manche haben ein anderes Lied gewählt. Nora trägt keinen Kopfhörer, also hört sie nichts."
    },
    "fr": {
      "title": "Danser en silence",
      "story": [
        "Trente personnes dansent à fond dans une grande salle.",
        "Certaines sautent vite, d’autres se balancent doucement, comme si elles entendaient des chansons différentes.",
        "Quand Nora entre, elle n’entend que des chaussures qui traînent et des gens qui chantent faux.",
        "Aucun haut-parleur dans la salle ne joue de musique.",
        "À l’entrée, Nora a reçu un objet à deux coussinets doux et un petit bouton, mais elle ne l’a pas mis."
      ],
      "question": "Comment peuvent-ils danser sans musique ?",
      "options": [
        "Chacun écoute la musique dans un casque",
        "Les haut-parleurs viennent de tomber en panne",
        "Ils répètent pour un spectacle",
        "Nora porte des bouchons d’oreilles"
      ],
      "answer": 0,
      "explain": "C’est une disco silencieuse : chacun écoute la musique dans son casque, et certains ont choisi une autre chanson. Nora n’a pas mis le sien, donc elle n’entend rien."
    },
    "es": {
      "title": "Bailar en silencio",
      "story": [
        "Treinta personas bailan como locas en una sala grande.",
        "Unos saltan rápido y otros se mecen despacio, como si oyeran canciones distintas.",
        "Cuando entra Nora, solo oye zapatos arrastrándose y gente cantando desafinado.",
        "Ningún altavoz de la sala está poniendo música.",
        "En la puerta le dieron a Nora algo con dos almohadillas suaves y una ruedecita, pero todavía no se lo ha puesto."
      ],
      "question": "¿Cómo pueden bailar sin música?",
      "options": [
        "Cada uno oye música con auriculares",
        "Los altavoces se acaban de romper",
        "Están ensayando para una función",
        "Nora lleva tapones en los oídos"
      ],
      "answer": 0,
      "explain": "Es una discoteca silenciosa: cada persona oye música por sus propios auriculares, y algunos han elegido otra canción. Nora no se los ha puesto, así que no oye nada."
    }
  },
  {
    "id": "r019",
    "kind": "how",
    "level": 1,
    "key": 1,
    "nl": {
      "title": "Regen binnen",
      "story": [
        "Fenna zit met haar vader in de auto, en de motor is uit.",
        "Ineens komen er van twee kanten enorme draaiende borstels op de ramen af.",
        "Wit schuim bedekt de ramen en het water roffelt op het dak.",
        "Niemand raakt het stuur aan, maar de auto rolt langzaam vooruit.",
        "Drie minuten later rollen ze de zon in, blinkend schoon."
      ],
      "question": "Wat gebeurt er?",
      "options": [
        "Ze rijden door een hagelbui",
        "De auto rolt een heuvel af",
        "Ze worden weggesleept",
        "Ze staan in de autowasstraat"
      ],
      "answer": 3,
      "explain": "In een wasstraat komen de borstels en het schuim op je af, en een band trekt de auto erdoorheen. Daarna is hij blinkend schoon."
    },
    "en": {
      "title": "Rain indoors",
      "story": [
        "Fenna sits in the car with her dad, and the engine is off.",
        "Suddenly huge spinning brushes come at the windows from both sides.",
        "White foam covers the windows, and water drums on the roof.",
        "Nobody touches the steering wheel, yet the car slowly rolls forward.",
        "Three minutes later they roll out into the sun, sparkling clean."
      ],
      "question": "What is happening?",
      "options": [
        "They are in a hailstorm",
        "The car is rolling down a hill",
        "They are being towed",
        "They are in a car wash"
      ],
      "answer": 3,
      "explain": "In a car wash the brushes and the foam come at you, and a belt pulls the car through. Afterwards the car is sparkling clean."
    },
    "de": {
      "title": "Regen drinnen",
      "story": [
        "Fenna sitzt mit ihrem Papa im Auto, und der Motor ist aus.",
        "Plötzlich kommen von beiden Seiten riesige Bürsten auf die Scheiben zu und drehen sich schnell.",
        "Weißer Schaum bedeckt die Fenster, und Wasser trommelt aufs Dach.",
        "Niemand fasst das Lenkrad an, doch das Auto rollt langsam vorwärts.",
        "Drei Minuten später rollen sie blitzblank wieder in die Sonne."
      ],
      "question": "Was passiert hier?",
      "options": [
        "Sie fahren durch einen Hagelschauer",
        "Das Auto rollt einen Hügel hinunter",
        "Sie werden abgeschleppt",
        "Sie sind in einer Waschstraße"
      ],
      "answer": 3,
      "explain": "In einer Waschstraße kommen Bürsten und Schaum auf das Auto zu, und ein Band zieht es hindurch. Danach ist das Auto blitzblank."
    },
    "fr": {
      "title": "Pluie à l’intérieur",
      "story": [
        "Fenna est assise dans la voiture avec son papa, moteur éteint.",
        "Soudain, d’énormes brosses qui tournent foncent sur les vitres des deux côtés.",
        "De la mousse blanche recouvre les vitres et l’eau tambourine sur le toit.",
        "Personne ne touche au volant, mais la voiture avance tout doucement.",
        "Trois minutes plus tard, la voiture ressort au soleil, toute propre et brillante."
      ],
      "question": "Que se passe-t-il ?",
      "options": [
        "Ils sont pris dans une tempête de grêle",
        "La voiture dévale une pente",
        "Ils se font remorquer",
        "Ils passent au lavage automatique"
      ],
      "answer": 3,
      "explain": "Dans un tunnel de lavage automatique, les brosses et la mousse arrivent sur la voiture, et un rail la fait avancer. À la sortie, elle est toute propre et brillante."
    },
    "es": {
      "title": "Lluvia bajo techo",
      "story": [
        "Fenna está en el coche con su padre, y el motor está apagado.",
        "De repente, unos cepillos enormes que giran se acercan a las ventanillas por los dos lados.",
        "La espuma blanca tapa los cristales y el agua tamborilea en el techo.",
        "Nadie toca el volante, pero el coche avanza despacito.",
        "Tres minutos después salen al sol, relucientes de limpios."
      ],
      "question": "¿Qué está pasando?",
      "options": [
        "Están en medio de una granizada",
        "El coche baja solo por una cuesta",
        "Se los está llevando la grúa",
        "Están en un túnel de lavado"
      ],
      "answer": 3,
      "explain": "En un túnel de lavado los cepillos y la espuma se acercan al coche, y una cinta lo hace avanzar. Después sale reluciente de limpio."
    }
  },
  {
    "id": "r020",
    "kind": "how",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Groter dan de toren",
      "story": [
        "Mila loopt van een vliegveld naar een haven.",
        "Onderweg komt ze langs een paleis, een kasteel en een voetbalstadion.",
        "Ze doet het allemaal te voet, in twintig minuten.",
        "Ze is groter dan elke kerktoren waar ze langs loopt.",
        "Ze kijkt zo over het dak van het vliegveld heen."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Ze vliegt in een helikopter",
        "Ze loopt op stelten",
        "Ze is in een miniatuurstad",
        "Ze kijkt op een kaart"
      ],
      "answer": 2,
      "explain": "In een miniatuurstad is alles piepklein, dus Mila is groter dan de torens en loopt in twintig minuten langs een hele stad."
    },
    "en": {
      "title": "Taller than the tower",
      "story": [
        "Mila walks from an airport to a harbour.",
        "On the way she passes a palace, a castle and a football stadium.",
        "She does it all on foot, in twenty minutes.",
        "She is taller than every church tower she walks past.",
        "She can look right over the roof of the airport."
      ],
      "question": "How can that be?",
      "options": [
        "She is flying in a helicopter",
        "She is walking on stilts",
        "She is in a miniature town",
        "She is looking at a map"
      ],
      "answer": 2,
      "explain": "In a miniature town everything is tiny, so Mila is taller than the towers and walks past a whole town in twenty minutes."
    },
    "de": {
      "title": "Größer als der Turm",
      "story": [
        "Mila geht von einem Flughafen zu einem Hafen.",
        "Unterwegs kommt sie an einem Palast, einer Burg und einem Fußballstadion vorbei.",
        "Das alles schafft sie zu Fuß, in zwanzig Minuten.",
        "Sie ist größer als jeder Kirchturm, an dem sie vorbeigeht.",
        "Sie kann einfach über das Dach des Flughafens hinwegschauen."
      ],
      "question": "Wie kann das sein?",
      "options": [
        "Sie fliegt in einem Hubschrauber",
        "Sie läuft auf Stelzen",
        "Sie ist in einer Miniaturstadt",
        "Sie schaut auf eine Karte"
      ],
      "answer": 2,
      "explain": "In einer Miniaturstadt ist alles winzig klein, also ist Mila größer als die Türme und spaziert in zwanzig Minuten an einer ganzen Stadt vorbei."
    },
    "fr": {
      "title": "Au-dessus des clochers",
      "story": [
        "Mila marche d’un aéroport jusqu’à un port.",
        "En chemin, elle passe devant un palais, un château et un stade de foot.",
        "Elle fait tout ça à pied, en vingt minutes.",
        "Elle est plus grande que chaque clocher devant lequel elle passe.",
        "Elle voit sans peine par-dessus le toit de l’aéroport."
      ],
      "question": "Comment est-ce possible ?",
      "options": [
        "Elle vole en hélicoptère",
        "Elle marche sur des échasses",
        "Elle visite une ville miniature",
        "Elle regarde une carte"
      ],
      "answer": 2,
      "explain": "Dans une ville miniature, tout est tout petit, donc Mila dépasse les clochers et traverse toute une ville en vingt minutes."
    },
    "es": {
      "title": "Más alta que todo",
      "story": [
        "Mila camina desde un aeropuerto hasta un puerto.",
        "Por el camino pasa junto a un palacio, un castillo y un estadio de fútbol.",
        "Lo hace todo a pie, en veinte minutos.",
        "Es más alta que todas las torres de iglesia por las que pasa.",
        "Puede mirar por encima del tejado del aeropuerto."
      ],
      "question": "¿Cómo es posible?",
      "options": [
        "Va volando en un helicóptero",
        "Camina sobre zancos",
        "Está en una ciudad en miniatura",
        "Está mirando un mapa"
      ],
      "answer": 2,
      "explain": "En una ciudad en miniatura todo es diminuto, así que Mila es más alta que las torres y recorre una ciudad entera en veinte minutos."
    }
  },
  {
    "id": "r021",
    "kind": "how",
    "level": 1,
    "key": 2,
    "nl": {
      "title": "Bergen bij het ontbijt",
      "story": [
        "Vlak voor middernacht kruipt Sem in Amsterdam in bed.",
        "Hij staat de hele nacht niet op en zet geen enkele stap.",
        "Hij slaapt heerlijk en wordt zachtjes heen en weer gewiegd.",
        "’s Ochtends doet hij het gordijn open: de grachten zijn weg.",
        "Voor zijn raam liggen bergen vol sneeuw."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Het heeft de hele nacht gesneeuwd",
        "Hij droomt nog",
        "Zijn familie is verhuisd",
        "Hij sliep in een nachttrein"
      ],
      "answer": 3,
      "explain": "Sem sliep in het bedje van een nachttrein, die hem zachtjes wiegde en hem tijdens zijn slaap naar de bergen reed."
    },
    "en": {
      "title": "Mountains at breakfast",
      "story": [
        "Just before midnight, Sem gets into bed in Amsterdam.",
        "He does not get up all night and takes not a single step.",
        "He sleeps well, gently rocked from side to side.",
        "In the morning he opens the curtain, and the canals are gone.",
        "Outside his window are mountains covered in snow."
      ],
      "question": "How can that be?",
      "options": [
        "It snowed all night",
        "He is still dreaming",
        "His family moved house",
        "He slept on a night train"
      ],
      "answer": 3,
      "explain": "Sem slept in the bed of a night train, which rocked him gently and drove him to the mountains while he slept."
    },
    "de": {
      "title": "Berge zum Frühstück",
      "story": [
        "Kurz vor Mitternacht schlüpft Sem in Amsterdam ins Bett.",
        "Er steht die ganze Nacht nicht auf und macht keinen einzigen Schritt.",
        "Er schläft gut und wird sanft hin und her geschaukelt.",
        "Am Morgen zieht er den Vorhang auf, und die Kanäle sind weg.",
        "Vor seinem Fenster liegen Berge voller Schnee."
      ],
      "question": "Wie kann das sein?",
      "options": [
        "Es hat die ganze Nacht geschneit",
        "Er träumt noch",
        "Seine Familie ist umgezogen",
        "Er hat im Nachtzug geschlafen"
      ],
      "answer": 3,
      "explain": "Sem schlief im Bett eines Nachtzugs, der ihn sanft schaukelte und im Schlaf bis in die Berge fuhr."
    },
    "fr": {
      "title": "Montagnes au petit déjeuner",
      "story": [
        "Juste avant minuit, Sem se glisse dans son lit, à Amsterdam.",
        "Il ne se lève pas de la nuit et ne fait pas un seul pas.",
        "Il dort très bien, bercé doucement d’un côté à l’autre.",
        "Le matin, il ouvre le rideau, et les canaux ont disparu.",
        "Derrière sa fenêtre se dressent des montagnes couvertes de neige."
      ],
      "question": "Comment est-ce possible ?",
      "options": [
        "Il a neigé toute la nuit",
        "Il est encore en train de rêver",
        "Sa famille a déménagé",
        "Il a dormi dans un train de nuit"
      ],
      "answer": 3,
      "explain": "Sem a dormi dans la couchette d’un train de nuit, qui l’a bercé doucement et l’a conduit jusqu’aux montagnes pendant son sommeil."
    },
    "es": {
      "title": "Montañas para desayunar",
      "story": [
        "Justo antes de medianoche, Sem se mete en la cama en Ámsterdam.",
        "No se levanta en toda la noche y no da ni un solo paso.",
        "Duerme muy bien, mecido suavemente de un lado a otro.",
        "Por la mañana abre la cortina, y los canales han desaparecido.",
        "Fuera de su ventana hay montañas cubiertas de nieve."
      ],
      "question": "¿Cómo es posible?",
      "options": [
        "Ha nevado toda la noche",
        "Todavía está soñando",
        "Su familia se ha mudado",
        "Durmió en un tren nocturno"
      ],
      "answer": 3,
      "explain": "Sem durmió en la cama de un tren nocturno, que lo meció suavemente y lo llevó hasta las montañas mientras dormía."
    }
  },
  {
    "id": "r022",
    "kind": "how",
    "level": 1,
    "key": 3,
    "nl": {
      "title": "Een naam in het zand",
      "story": [
        "Om twaalf uur schrijft Finn zijn naam in grote letters in het zand.",
        "Er loopt niemand, het waait niet en het regent niet.",
        "Om zes uur komt hij terug: alle letters zijn weg.",
        "Waar zijn naam stond, is het zand nat en glad.",
        "Er liggen een paar schelpjes en wat zeewier op."
      ],
      "question": "Wie heeft Finns naam uitgewist?",
      "options": [
        "De zee, bij hoog water",
        "Een man die het strand harkt",
        "De meeuwen",
        "De zon, die het zand droogde"
      ],
      "answer": 0,
      "explain": "’s Middags kwam het water op, en de zee spoelde het strand glad. Daarom is het zand nat en ligt er zeewier."
    },
    "en": {
      "title": "A name in the sand",
      "story": [
        "At twelve o’clock, Finn writes his name in big letters in the sand.",
        "Nobody walks there, there is no wind, and it does not rain.",
        "At six o’clock he comes back, and every letter is gone.",
        "Where his name was, the sand is wet and smooth.",
        "A few shells and a bit of seaweed lie on top."
      ],
      "question": "Who wiped out Finn’s name?",
      "options": [
        "The sea, at high tide",
        "A man raking the beach",
        "The seagulls",
        "The sun, drying the sand"
      ],
      "answer": 0,
      "explain": "In the afternoon the tide came in, and the sea washed the beach smooth. That is why the sand is wet and there is seaweed on it."
    },
    "de": {
      "title": "Ein Name im Sand",
      "story": [
        "Um zwölf Uhr schreibt Finn seinen Namen in großen Buchstaben in den Sand.",
        "Niemand läuft dort entlang, es weht kein Wind und es regnet nicht.",
        "Um sechs Uhr kommt er zurück, und jeder Buchstabe ist weg.",
        "Wo sein Name stand, ist der Sand nass und glatt.",
        "Ein paar Muscheln und etwas Seetang liegen darauf."
      ],
      "question": "Wer hat Finns Namen weggewischt?",
      "options": [
        "Das Meer, bei Flut",
        "Ein Mann, der den Strand harkt",
        "Die Möwen",
        "Die Sonne, die den Sand trocknet"
      ],
      "answer": 0,
      "explain": "Am Nachmittag kam die Flut, und das Meer spülte den Strand glatt. Deshalb ist der Sand nass und es liegt Seetang darauf."
    },
    "fr": {
      "title": "Écrit dans le sable",
      "story": [
        "À midi, Finn écrit son prénom en grandes lettres dans le sable.",
        "Personne ne passe par là, il n’y a pas de vent et il ne pleut pas.",
        "À six heures, il revient, et toutes les lettres ont disparu.",
        "Là où son prénom était écrit, le sable est mouillé et tout lisse.",
        "Quelques coquillages et un peu d’algues sont posés dessus."
      ],
      "question": "Qui a effacé le prénom de Finn ?",
      "options": [
        "La mer, à marée haute",
        "Un homme qui ratisse la plage",
        "Les mouettes",
        "Le soleil, en séchant le sable"
      ],
      "answer": 0,
      "explain": "L’après-midi, la marée est montée et la mer a lissé la plage. C’est pour cela que le sable est mouillé et qu’il y a des algues dessus."
    },
    "es": {
      "title": "Nombre en la arena",
      "story": [
        "A las doce, Finn escribe su nombre con letras grandes en la arena.",
        "Nadie pasa por allí, no hace viento y no llueve.",
        "A las seis vuelve, y todas las letras han desaparecido.",
        "Donde estaba su nombre, la arena está mojada y lisa.",
        "Encima hay unas cuantas conchas y algunas algas."
      ],
      "question": "¿Quién borró el nombre de Finn?",
      "options": [
        "El mar, al subir la marea",
        "Un hombre que rastrilla la playa",
        "Las gaviotas",
        "El sol, al secar la arena"
      ],
      "answer": 0,
      "explain": "Por la tarde subió la marea y el mar dejó la playa lisa. Por eso la arena está mojada y hay algas encima."
    }
  },
  {
    "id": "r023",
    "kind": "word",
    "level": 1,
    "key": 4,
    "nl": {
      "title": "Niet voor lang",
      "story": [
        "Iedereen die je kent, was dit ooit voor jou.",
        "In een drukke straat loop je er honderden voorbij.",
        "Ze kunnen jong of oud zijn, lang of klein, aardig of chagrijnig.",
        "Ze hoeven geen spat te veranderen om het niet meer te zijn.",
        "Zodra je ze leert kennen, zijn ze het niet meer."
      ],
      "question": "Wat zijn ze?",
      "options": [
        "Toeristen",
        "Buren",
        "Klasgenoten",
        "Vreemden"
      ],
      "answer": 3,
      "explain": "Iedereen is een vreemde tot je hem leert kennen. Ze blijven precies hetzelfde, maar zodra je ze kent, zijn het geen vreemden meer."
    },
    "en": {
      "title": "Not for long",
      "story": [
        "Everyone you know was one of these to you once.",
        "You pass hundreds of them in a busy street.",
        "They can be young or old, tall or short, kind or grumpy.",
        "They do not have to change one bit to stop being one.",
        "The moment you get to know them, they are not one any more."
      ],
      "question": "What are they?",
      "options": [
        "Tourists",
        "Neighbours",
        "Classmates",
        "Strangers"
      ],
      "answer": 3,
      "explain": "Everybody is a stranger until you meet them. They stay exactly the same, but once you know them, they are no longer strangers."
    },
    "de": {
      "title": "Nicht für lange",
      "story": [
        "Jeder Mensch, den du kennst, war das einmal für dich.",
        "In einer vollen Straße gehst du an Hunderten von ihnen vorbei.",
        "Sie können jung oder alt sein, groß oder klein, nett oder schlecht gelaunt.",
        "Sie müssen sich kein bisschen verändern, um es nicht mehr zu sein.",
        "Sobald du sie kennenlernst, sind sie es nicht mehr."
      ],
      "question": "Was sind sie?",
      "options": [
        "Touristen",
        "Nachbarn",
        "Mitschüler",
        "Fremde"
      ],
      "answer": 3,
      "explain": "Alle Menschen sind Fremde, bis du sie kennenlernst. Sie bleiben genau gleich, aber sobald du sie kennst, sind sie keine Fremden mehr."
    },
    "fr": {
      "title": "Pas pour longtemps",
      "story": [
        "Chaque personne que vous connaissez l’a été un jour pour vous.",
        "Vous en croisez des centaines dans une rue animée.",
        "Ils peuvent être jeunes ou vieux, grands ou petits, gentils ou grognons.",
        "Ils n’ont pas besoin de changer du tout pour cesser de l’être.",
        "Dès que vous faites leur connaissance, ils ne le sont plus."
      ],
      "question": "Qui sont-ils ?",
      "options": [
        "Des touristes",
        "Des voisins",
        "Des camarades de classe",
        "Des inconnus"
      ],
      "answer": 3,
      "explain": "Tout le monde est un inconnu tant qu’on ne s’est pas rencontré. Ces personnes ne changent pas, mais dès que vous les connaissez, ce ne sont plus des inconnus."
    },
    "es": {
      "title": "Por poco tiempo",
      "story": [
        "Todas las personas que conoces fueron esto para ti alguna vez.",
        "Te cruzas con cientos de ellos en una calle con mucha gente.",
        "Pueden ser jóvenes o mayores, altos o bajos, simpáticos o gruñones.",
        "No tienen que cambiar ni un poquito para dejar de serlo.",
        "En cuanto los conoces, ya no lo son."
      ],
      "question": "¿Qué son?",
      "options": [
        "Turistas",
        "Vecinos",
        "Compañeros de clase",
        "Desconocidos"
      ],
      "answer": 3,
      "explain": "Todo el mundo es un desconocido hasta que lo conoces. Siguen siendo exactamente iguales, pero en cuanto los conoces ya no son desconocidos."
    }
  },
  {
    "id": "r024",
    "kind": "what",
    "level": 1,
    "key": 4,
    "nl": {
      "title": "Een huid van regenboog",
      "story": [
        "Ik word geboren uit één pufje adem door een klein rondje.",
        "Ik zweef door de tuin, waar de wind me ook heen blaast.",
        "Je kijkt dwars door me heen, en toch kringelen er kleine regenboogjes over mijn huid.",
        "Ik ben perfect rond, als een bolletje van glas.",
        "Maar raak me aan met één vinger, en plop, ik ben weg."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een ballon",
        "Een knikker",
        "Een zeepbel",
        "Een regendruppel"
      ],
      "answer": 2,
      "explain": "Een zeepbel blaas je met één adem uit zeepsop, hij zweeft op de wind en knapt bij de kleinste aanraking. Een ballon kun je aanraken, en een knikker zweeft niet."
    },
    "en": {
      "title": "Rainbow skin",
      "story": [
        "I am born from one puff of breath through a little ring.",
        "I float through the garden wherever the wind takes me.",
        "I am see-through, yet tiny rainbows swirl over my skin.",
        "I am perfectly round, like a ball of glass.",
        "But touch me with one finger, and pop, I am gone."
      ],
      "question": "What am I?",
      "options": [
        "A balloon",
        "A marble",
        "A soap bubble",
        "A raindrop"
      ],
      "answer": 2,
      "explain": "A soap bubble is blown from soapy water with one breath, floats on the wind and bursts at the lightest touch. A balloon you can touch, and a marble does not float."
    },
    "de": {
      "title": "Haut voller Regenbögen",
      "story": [
        "Ich entstehe, wenn du einmal sanft durch einen kleinen Ring pustest.",
        "Ich schwebe durch den Garten, wohin auch immer der Wind mich trägt.",
        "Man kann durch mich hindurchsehen, doch auf meiner Haut wirbeln kleine Regenbögen.",
        "Ich bin perfekt rund, wie eine Kugel aus Glas.",
        "Doch berührst du mich mit einem Finger, macht es plopp und ich bin weg."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Luftballon",
        "Eine Murmel",
        "Eine Seifenblase",
        "Ein Regentropfen"
      ],
      "answer": 2,
      "explain": "Eine Seifenblase pustest du aus Seifenwasser, sie schwebt im Wind und platzt bei der kleinsten Berührung. Einen Luftballon kannst du anfassen, und eine Murmel schwebt nicht."
    },
    "fr": {
      "title": "Peau arc-en-ciel",
      "story": [
        "Je nais d’un petit souffle à travers un anneau.",
        "Je flotte dans le jardin, là où le vent m’emporte.",
        "On voit à travers moi, et pourtant de petits arcs-en-ciel dansent sur ma peau.",
        "J’ai une forme parfaitement ronde, comme une boule de verre.",
        "Mais touchez-moi d’un seul doigt, et « plop », je disparais."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Un ballon",
        "Une bille",
        "Une bulle de savon",
        "Une goutte de pluie"
      ],
      "answer": 2,
      "explain": "Une bulle de savon naît d’un souffle dans de l’eau savonneuse, flotte au vent et éclate au moindre toucher. On peut toucher un ballon, et une bille ne flotte pas."
    },
    "es": {
      "title": "Piel de arcoíris",
      "story": [
        "Nazco de un solo soplido a través de un arito.",
        "Floto por el jardín hacia donde me lleve el viento.",
        "Soy transparente, pero pequeños arcoíris bailan sobre mi piel.",
        "Tengo una forma redonda perfecta, como una bola de cristal.",
        "Pero si me tocas con un solo dedo, ¡pop!, desaparezco."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Un globo",
        "Una canica",
        "Una pompa de jabón",
        "Una gota de lluvia"
      ],
      "answer": 2,
      "explain": "Una pompa de jabón se hace de un soplido con agua jabonosa, flota con el viento y explota al menor roce. Un globo sí puedes tocarlo, y una canica no flota."
    }
  },
  {
    "id": "r025",
    "kind": "what",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "De stille tweeling",
      "story": [
        "Ik lijk precies op mijn drukke tweelingbroer, maar ik kom bijna nooit uit mijn schuilplaats.",
        "Ik kan jaren onaangeraakt in de la van de buren liggen.",
        "Op gewone dagen denkt niemand aan mij.",
        "Maar één klik van een deur die dichtvalt, en ik ben ineens de held van de dag."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een hangslot",
        "Een reservesleutel",
        "Een deurbel",
        "Een deurklink"
      ],
      "answer": 1,
      "explain": "Een reservesleutel is een kopie van je huissleutel die ergens veilig ligt. Valt de deur dicht met de sleutel nog binnen, dan redt hij de dag."
    },
    "en": {
      "title": "The quiet twin",
      "story": [
        "I look exactly like my busy twin, yet I hardly ever leave my hiding place.",
        "I can lie untouched in a neighbour’s drawer for years.",
        "On ordinary days nobody thinks of me.",
        "But one click of a door that slams shut, and I am suddenly the hero of the day."
      ],
      "question": "What am I?",
      "options": [
        "A padlock",
        "A spare key",
        "A doorbell",
        "A door handle"
      ],
      "answer": 1,
      "explain": "A spare key is a copy of your house key that waits somewhere safe. When the door slams shut with the key inside, it saves the day."
    },
    "de": {
      "title": "Der stille Zwilling",
      "story": [
        "Ich sehe genauso aus wie mein viel beschäftigter Zwilling, verlasse mein Versteck aber fast nie.",
        "Jahrelang kann ich unberührt in der Schublade der Nachbarn liegen.",
        "An gewöhnlichen Tagen denkt niemand an mich.",
        "Doch fällt eine Tür mit einem Klick ins Schloss, rette ich plötzlich den Tag."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Vorhängeschloss",
        "Ein Ersatzschlüssel",
        "Eine Türklingel",
        "Eine Türklinke"
      ],
      "answer": 1,
      "explain": "Ein Ersatzschlüssel ist eine Kopie deines Hausschlüssels, die sicher aufbewahrt wird. Fällt die Tür zu und der Schlüssel steckt innen, rettet er den Tag."
    },
    "fr": {
      "title": "Le sosie discret",
      "story": [
        "Je ressemble trait pour trait à mon jumeau très occupé, pourtant je quitte rarement ma cachette.",
        "Je peux dormir des années dans le tiroir d’un voisin sans que personne ne me touche.",
        "Les jours ordinaires, personne ne pense à moi.",
        "Mais au premier claquement d’une porte qui se referme, c’est moi qui sauve la journée."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Un cadenas",
        "Un double de clé",
        "Une sonnette",
        "Une poignée de porte"
      ],
      "answer": 1,
      "explain": "Un double de clé est une copie de votre clé qui attend en lieu sûr. Quand la porte claque avec la clé à l’intérieur, il sauve la situation."
    },
    "es": {
      "title": "Copia en la sombra",
      "story": [
        "Me parezco exactamente a mi doble, que no para quieto, pero yo casi nunca salgo de mi escondite.",
        "Puedo pasar años en el cajón de un vecino sin que nadie me toque.",
        "En los días normales nadie se acuerda de mí.",
        "Pero basta el golpe seco de una puerta al cerrarse para que me convierta en la salvación del día."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Un candado",
        "Una llave de repuesto",
        "Un timbre",
        "Un picaporte"
      ],
      "answer": 1,
      "explain": "Una llave de repuesto es una copia de la llave de casa que espera en un lugar seguro. Cuando la puerta se cierra de golpe con la llave dentro, te salva el día."
    }
  },
  {
    "id": "r026",
    "kind": "what",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Open en dicht",
      "story": [
        "Ik ben open en dicht op hetzelfde moment.",
        "Ik hou de koude wind buiten, en toch stromen er de hele dag mensen door me heen.",
        "Niemand zwaait me ooit wijd open aan mijn scharnieren.",
        "Je stapt in een van mijn taartpunten en loopt met me mee in de rondte."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een schuifdeur",
        "Een tourniquet",
        "Een tuinhek",
        "Een draaideur"
      ],
      "answer": 3,
      "explain": "Een draaideur heeft altijd een doorgang en staat nooit wijd open, dus de kou blijft buiten. Een schuifdeur is óf open óf dicht."
    },
    "en": {
      "title": "Open and shut",
      "story": [
        "I am open and closed at the same moment.",
        "I keep the cold wind out, yet people stream in and out of me all day.",
        "Nobody ever swings me wide on my hinges.",
        "You step into one of my slices and walk round with me."
      ],
      "question": "What am I?",
      "options": [
        "A sliding door",
        "A turnstile",
        "A garden gate",
        "A revolving door"
      ],
      "answer": 3,
      "explain": "A revolving door always has a way through and is never wide open, so the cold stays out. A sliding door is either open or closed."
    },
    "de": {
      "title": "Offen und zu",
      "story": [
        "Ich bin gleichzeitig offen und geschlossen.",
        "Ich halte den kalten Wind draußen, und doch strömen den ganzen Tag Menschen durch mich hindurch.",
        "Niemand schwingt mich je an meinen Angeln weit auf.",
        "Du trittst in eines meiner Tortenstücke und gehst mit mir im Kreis."
      ],
      "question": "Was bin ich?",
      "options": [
        "Eine Schiebetür",
        "Ein Drehkreuz",
        "Ein Gartentor",
        "Eine Drehtür"
      ],
      "answer": 3,
      "explain": "Eine Drehtür bietet immer einen Durchgang und steht nie weit offen, sodass die Kälte draußen bleibt. Eine Schiebetür ist entweder offen oder geschlossen."
    },
    "fr": {
      "title": "Ouvert et fermé",
      "story": [
        "Avec moi, c’est ouvert et fermé en même temps.",
        "Je garde le vent froid dehors, et pourtant des gens me traversent toute la journée.",
        "Personne ne m’ouvre jamais en grand sur mes gonds.",
        "Vous entrez dans l’un de mes quartiers et vous tournez en marchant avec moi."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Une porte coulissante",
        "Un tourniquet",
        "Un portillon de jardin",
        "Une porte tambour"
      ],
      "answer": 3,
      "explain": "Une porte tambour offre toujours un passage sans jamais s’ouvrir en grand, ce qui garde le froid dehors. Une porte coulissante est soit ouverte, soit fermée."
    },
    "es": {
      "title": "Abrir y cerrar",
      "story": [
        "Dejo pasar y cierro el paso al mismo tiempo.",
        "No dejo entrar el viento frío, pero la gente entra y sale a través de mí todo el día.",
        "Nadie me abre nunca de par en par sobre unas bisagras.",
        "Entras en uno de mis compartimentos y das la vuelta conmigo."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Una puerta corredera",
        "Un torno",
        "Una verja de jardín",
        "Una puerta giratoria"
      ],
      "answer": 3,
      "explain": "Una puerta giratoria siempre ofrece paso y nunca queda abierta de par en par, así que el frío se queda fuera. Una puerta corredera o está abierta o está cerrada."
    }
  },
  {
    "id": "r027",
    "kind": "what",
    "level": 2,
    "key": 2,
    "nl": {
      "title": "Waardeloos, dan een schat",
      "story": [
        "Ik word geboren op het moment dat je hebt betaald.",
        "De meeste mensen proppen me in hun zak en zijn me binnen een uur vergeten.",
        "Maar past de trui niet of gaat de lamp kapot, dan word ik een schat.",
        "Zelf ben ik niets waard, en toch kan ik je geld terugbrengen."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een boodschappenlijstje",
        "Een cadeaubon",
        "Een bankbiljet",
        "Een bonnetje"
      ],
      "answer": 3,
      "explain": "Een bonnetje lijkt niets waard, maar je hebt het nodig om iets terug te brengen en je geld terug te krijgen. Een cadeaubon is zelf geld waard."
    },
    "en": {
      "title": "Worthless, then treasure",
      "story": [
        "I am born the moment you have paid.",
        "Most people stuff me in a pocket and forget me within the hour.",
        "But if the jumper does not fit or the lamp breaks, I become a treasure.",
        "I am worth nothing myself, yet I can bring your money back."
      ],
      "question": "What am I?",
      "options": [
        "A shopping list",
        "A gift card",
        "A banknote",
        "A receipt"
      ],
      "answer": 3,
      "explain": "A receipt seems worthless, but you need it to return what you bought and get your money back. A gift card is worth money itself."
    },
    "de": {
      "title": "Wertlos, dann ein Schatz",
      "story": [
        "Ich komme genau in dem Moment zur Welt, in dem du bezahlt hast.",
        "Die meisten stopfen mich in die Tasche und vergessen mich innerhalb einer Stunde.",
        "Doch wenn der Pullover nicht passt oder die Lampe kaputtgeht, werde ich zum Schatz.",
        "Selbst bin ich nichts wert, und doch kann ich dir dein Geld zurückbringen."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Einkaufszettel",
        "Ein Geschenkgutschein",
        "Ein Geldschein",
        "Ein Kassenbon"
      ],
      "answer": 3,
      "explain": "Ein Kassenbon wirkt wertlos, aber du brauchst ihn, um etwas zurückzugeben und dein Geld wiederzubekommen. Ein Geschenkgutschein hat selbst einen Wert."
    },
    "fr": {
      "title": "Sans valeur, puis trésor",
      "story": [
        "Je nais à l’instant précis où vous venez de payer.",
        "La plupart des gens me fourrent dans leur poche et m’oublient dans l’heure.",
        "Mais si le pull ne va pas ou si la lampe casse, je deviens un trésor.",
        "Je ne vaux rien par moi-même, et pourtant je peux vous faire récupérer votre argent."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Une liste de courses",
        "Une carte cadeau",
        "Un billet de banque",
        "Un ticket de caisse"
      ],
      "answer": 3,
      "explain": "Un ticket de caisse semble sans valeur, mais il est indispensable pour rendre un achat et se faire rembourser. Une carte cadeau a de la valeur par elle-même."
    },
    "es": {
      "title": "Sin valor, luego tesoro",
      "story": [
        "Nazco en el instante en que terminas de pagar.",
        "La mayoría de la gente me mete en el bolsillo y me olvida antes de una hora.",
        "Pero si el jersey no te queda bien o la lámpara se estropea, me convierto en un tesoro.",
        "Yo no valgo nada, y sin embargo puedo devolverte tu dinero."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Una lista de la compra",
        "Una tarjeta regalo",
        "Un billete",
        "Un tique de compra"
      ],
      "answer": 3,
      "explain": "Un tique de compra parece no valer nada, pero lo necesitas para devolver lo que compraste y recuperar tu dinero. Una tarjeta regalo sí tiene valor por sí misma."
    }
  },
  {
    "id": "r028",
    "kind": "what",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Op de loer",
      "story": [
        "Ik lig de hele dag dwars over de weg en steek nooit een hand op.",
        "Ik ben hier met opzet neergelegd, om een rustige straat veilig te houden.",
        "Rustige chauffeurs rollen over mijn rug en merken me nauwelijks.",
        "Wie haast heeft, krijgt een schok die hem manieren leert."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een gat in de weg",
        "Een zebrapad",
        "Een verkeersdrempel",
        "Een verkeersbord"
      ],
      "answer": 2,
      "explain": "Een verkeersdrempel ligt er met opzet, en alleen wie hard rijdt voelt de schok. Een gat in de weg schudt je ook, maar dat maakt niemand expres."
    },
    "en": {
      "title": "Lying in wait",
      "story": [
        "I lie across the road all day and never raise a hand.",
        "I was put here on purpose, to keep a quiet street safe.",
        "Careful drivers roll over my back and hardly notice me.",
        "Anyone in a hurry gets a jolt that teaches them manners."
      ],
      "question": "What am I?",
      "options": [
        "A pothole",
        "A zebra crossing",
        "A speed bump",
        "A traffic sign"
      ],
      "answer": 2,
      "explain": "A speed bump is put in the road on purpose, and only fast drivers feel the jolt. A pothole jolts you too, but nobody makes one on purpose."
    },
    "de": {
      "title": "Auf der Lauer",
      "story": [
        "Ich liege den ganzen Tag quer auf der Straße und hebe nie eine Hand.",
        "Man hat mich absichtlich hier angelegt, um eine ruhige Straße sicher zu halten.",
        "Vorsichtige Fahrer rollen über meinen Rücken und bemerken mich kaum.",
        "Wer es eilig hat, bekommt einen Stoß, der ihm Manieren beibringt."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Schlagloch",
        "Ein Zebrastreifen",
        "Eine Bodenschwelle",
        "Ein Verkehrsschild"
      ],
      "answer": 2,
      "explain": "Eine Bodenschwelle wird absichtlich auf der Straße angebracht, und nur schnelle Fahrer spüren den Stoß. Ein Schlagloch rüttelt auch, entsteht aber nicht absichtlich."
    },
    "fr": {
      "title": "À l’affût",
      "story": [
        "Je reste étendu en travers de la route toute la journée sans jamais lever la main.",
        "On m’a installé ici exprès, pour garder une rue calme en sécurité.",
        "Les conducteurs prudents passent sur moi en me sentant à peine.",
        "Quiconque est pressé reçoit une secousse qui lui apprend les bonnes manières."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Un nid-de-poule",
        "Un passage piéton",
        "Un dos-d’âne",
        "Un panneau routier"
      ],
      "answer": 2,
      "explain": "Un dos-d’âne est placé sur la route exprès, et seuls ceux qui roulent trop vite sentent la secousse. Un nid-de-poule secoue aussi, mais personne ne le creuse exprès."
    },
    "es": {
      "title": "Al acecho",
      "story": [
        "Me extiendo a lo ancho de la calle todo el día y nunca levanto una mano.",
        "Me pusieron aquí a propósito para mantener segura una calle tranquila.",
        "Los conductores prudentes pasan sobre mi lomo y apenas me notan.",
        "Quien tiene prisa se lleva una sacudida que le enseña modales."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Un bache",
        "Un paso de cebra",
        "Un badén",
        "Una señal de tráfico"
      ],
      "answer": 2,
      "explain": "Un badén se coloca en la calzada a propósito, y solo quienes van deprisa notan la sacudida. Un bache también te sacude, pero nadie lo hace expresamente."
    }
  },
  {
    "id": "r029",
    "kind": "what",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Hoe vuiler, hoe beter",
      "story": [
        "Ik word om je middel geknoopt en hang voor je als een zacht schild.",
        "Ik heb geen mouwen, en ik hou je niet warm.",
        "Ik sta op wacht als de saus spat, de bloem vliegt en de verf druipt.",
        "Hoe vuiler ik er aan het eind van de dag uitzie, hoe beter ik mijn werk deed."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een tafelkleed",
        "Een schort",
        "Een badjas",
        "Een servet"
      ],
      "answer": 1,
      "explain": "Een schort vangt de spetters op zodat je kleren schoon blijven, dus een vieze schort heeft goed gewerkt. Een tafelkleed knoop je niet om."
    },
    "en": {
      "title": "Dirtier is better",
      "story": [
        "I tie round your waist and hang in front of you like a soft shield.",
        "I have no sleeves, and I do not keep you warm.",
        "I stand guard while the sauce spatters, the flour flies and the paint drips.",
        "The dirtier I look at the end of the day, the better I did my job."
      ],
      "question": "What am I?",
      "options": [
        "A tablecloth",
        "An apron",
        "A bathrobe",
        "A napkin"
      ],
      "answer": 1,
      "explain": "An apron catches the spatters so your clothes stay clean, so a dirty apron has done its job well. A tablecloth is not tied round you."
    },
    "de": {
      "title": "Je schmutziger, desto besser",
      "story": [
        "Du bindest mich um die Taille, und ich hänge wie ein weicher Schild vor dir.",
        "Ich habe keine Ärmel und halte dich nicht warm.",
        "Ich halte Wache, während die Soße spritzt, das Mehl fliegt und die Farbe tropft.",
        "Je schmutziger ich am Ende des Tages aussehe, desto besser habe ich meine Arbeit gemacht."
      ],
      "question": "Was bin ich?",
      "options": [
        "Eine Tischdecke",
        "Eine Schürze",
        "Ein Bademantel",
        "Eine Serviette"
      ],
      "answer": 1,
      "explain": "Eine Schürze fängt Spritzer auf, damit deine Kleidung sauber bleibt; ist sie schmutzig, hat sie ihren Zweck erfüllt. Eine Tischdecke bindet man sich nicht um."
    },
    "fr": {
      "title": "Plus sale, mieux c’est",
      "story": [
        "On me noue autour de votre taille et je pends devant vous comme un bouclier souple.",
        "Je n’ai pas de manches et je ne tiens pas chaud.",
        "Je monte la garde quand la sauce éclabousse, que la farine vole et que la peinture goutte.",
        "Plus j’ai l’air sale à la fin de la journée, mieux j’ai fait mon travail."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Une nappe",
        "Un tablier",
        "Un peignoir",
        "Une serviette de table"
      ],
      "answer": 1,
      "explain": "Un tablier reçoit les éclaboussures à la place de vos vêtements : plus il est sale, mieux il a fait son travail. Une nappe ne se noue pas autour de la taille."
    },
    "es": {
      "title": "Cuantas más manchas, mejor",
      "story": [
        "Me ato a tu cintura y cuelgo delante de ti como un escudo suave.",
        "No tengo mangas ni sirvo para abrigar.",
        "Hago guardia mientras la salsa salpica, la harina vuela y la pintura gotea.",
        "Cuantas más manchas tengo al final del día, mejor he hecho mi trabajo."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Un mantel",
        "Un delantal",
        "Un albornoz",
        "Una servilleta"
      ],
      "answer": 1,
      "explain": "Un delantal recibe las salpicaduras para que tu ropa siga limpia, así que si acaba lleno de manchas ha cumplido bien su función. Un mantel no se ata a la cintura."
    }
  },
  {
    "id": "r030",
    "kind": "what",
    "level": 2,
    "key": 1,
    "nl": {
      "title": "Vol gaten",
      "story": [
        "Ik lijk op een kom, maar voor soep heb je niets aan mij.",
        "Ik zit met opzet vol gaten: de helft laten vallen is mijn werk.",
        "Ik sta in de gootsteen in een wolk van stoom.",
        "Het hete water loopt weg, en de pasta blijft bij mij."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een vergiet",
        "Een soepkom",
        "Een trechter",
        "Een spons"
      ],
      "answer": 0,
      "explain": "Een vergiet laat het kookwater weglopen en houdt de pasta vast. Een trechter laat alles door, en een soepkom houdt alles vast."
    },
    "en": {
      "title": "Full of holes",
      "story": [
        "I look like a bowl, but I am useless for soup.",
        "I am full of holes on purpose: losing half of what you pour in is my job.",
        "I sit in the sink in a cloud of steam.",
        "The hot water runs away, and the pasta stays with me."
      ],
      "question": "What am I?",
      "options": [
        "A colander",
        "A soup bowl",
        "A funnel",
        "A sponge"
      ],
      "answer": 0,
      "explain": "A colander lets the cooking water run out and keeps the pasta. A funnel lets everything through, and a soup bowl keeps everything."
    },
    "de": {
      "title": "Voller Löcher",
      "story": [
        "Ich sehe aus wie eine Schüssel, aber für Suppe tauge ich nichts.",
        "Ich bin absichtlich voller Löcher: Die Hälfte von dem, was du hineinschüttest, lasse ich wieder raus.",
        "Ich stehe in einer Dampfwolke in der Spüle.",
        "Das heiße Wasser fließt ab, und die Nudeln bleiben bei mir."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Küchensieb",
        "Eine Suppenschüssel",
        "Ein Trichter",
        "Ein Schwamm"
      ],
      "answer": 0,
      "explain": "Ein Küchensieb lässt das Kochwasser ablaufen und behält die Nudeln zurück. Ein Trichter lässt alles durch, und eine Suppenschüssel hält alles fest."
    },
    "fr": {
      "title": "Des trous partout",
      "story": [
        "Je ressemble à un bol, mais je ne sers à rien pour la soupe.",
        "J’ai des trous partout exprès : laisser échapper la moitié de ce que vous versez, c’est mon métier.",
        "Je reste dans l’évier, au milieu d’un nuage de vapeur.",
        "L’eau brûlante s’en va, et les pâtes restent avec moi."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Une passoire",
        "Un bol à soupe",
        "Un entonnoir",
        "Une éponge"
      ],
      "answer": 0,
      "explain": "Une passoire laisse filer l’eau de cuisson et retient les pâtes. Un entonnoir laisse tout passer, et un bol à soupe retient tout."
    },
    "es": {
      "title": "Todo agujeros",
      "story": [
        "Parezco un cuenco, pero para la sopa no sirvo de nada.",
        "Tengo agujeros a propósito: dejar escapar la mitad de lo que echas es mi trabajo.",
        "Me quedo en el fregadero entre una nube de vapor.",
        "El agua caliente se va y la pasta se queda conmigo."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Un colador",
        "Un cuenco de sopa",
        "Un embudo",
        "Una esponja"
      ],
      "answer": 0,
      "explain": "Un colador deja escapar el agua de cocción y retiene la pasta. Un embudo lo deja pasar todo, y un cuenco de sopa lo retiene todo."
    }
  },
  {
    "id": "r031",
    "kind": "what",
    "level": 2,
    "key": 2,
    "nl": {
      "title": "Slapen terwijl jij wakker bent",
      "story": [
        "Ik val in slaap terwijl jij klaarwakker bent.",
        "Dat gebeurt als je te lang op me zit.",
        "Als ik wakker word, voelt het alsof er mieren onder mijn huid lopen.",
        "Tot ik helemaal wakker ben, kun je niet goed op me staan."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Kramp",
        "Een slapend been",
        "Een blauwe plek",
        "Een slaperige kat"
      ],
      "answer": 1,
      "explain": "Zit je te lang op je been, dan valt het in slaap; als het wakker wordt, kriebelt het als mieren. Kramp doet pijn maar kriebelt niet, en op een kat ga je niet staan."
    },
    "en": {
      "title": "Asleep while you are awake",
      "story": [
        "I fall asleep while you are wide awake.",
        "It happens when you sit on me for too long.",
        "When I wake up, it feels as if ants are running under my skin.",
        "Until I am fully awake, you cannot stand on me properly."
      ],
      "question": "What am I?",
      "options": [
        "A cramp",
        "A leg that has gone to sleep",
        "A bruise",
        "A sleepy cat"
      ],
      "answer": 1,
      "explain": "Sit on your leg too long and it goes to sleep; when it wakes up, it tingles like ants. A cramp hurts but does not tingle, and a cat you do not stand on."
    },
    "de": {
      "title": "Wach und doch eingeschlafen",
      "story": [
        "Ich schlafe ein, während du hellwach bist.",
        "Das passiert, wenn du zu lange auf mir sitzt.",
        "Wenn ich aufwache, fühlt es sich an, als würden Ameisen unter meiner Haut krabbeln.",
        "Bis ich wieder ganz wach bin, kannst du nicht richtig auf mir stehen."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Krampf",
        "Ein eingeschlafenes Bein",
        "Ein blauer Fleck",
        "Eine schläfrige Katze"
      ],
      "answer": 1,
      "explain": "Sitzt du zu lange auf deinem Bein, schläft es ein; beim Aufwachen kribbelt es wie Ameisen. Ein Krampf tut weh, kribbelt aber nicht, und auf einer Katze steht man nicht."
    },
    "fr": {
      "title": "Je dors, vous veillez",
      "story": [
        "Je m’endors alors que vous avez les yeux grands ouverts.",
        "Cela arrive quand vous vous asseyez trop longtemps sur moi.",
        "Quand je me réveille, on dirait que des fourmis courent sous ma peau.",
        "Tant que je dors encore un peu, vous ne pouvez pas vraiment vous appuyer sur moi."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Une crampe",
        "Une jambe endormie",
        "Un bleu",
        "Un chat somnolent"
      ],
      "answer": 1,
      "explain": "Si vous restez assis trop longtemps sur votre jambe, elle s’endort ; au réveil, on a des fourmis dedans. Une crampe fait mal sans picoter, et on ne se tient pas debout sur un chat."
    },
    "es": {
      "title": "Dormir mientras estás despierto",
      "story": [
        "Me duermo mientras tú estás completamente despierto.",
        "Ocurre cuando te sientas encima de mí durante demasiado rato.",
        "Cuando despierto, notas un hormigueo, como si te corrieran hormigas bajo la piel.",
        "Hasta que no me despierto del todo, no puedes mantenerte bien en pie sobre mí."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Un calambre",
        "Una pierna dormida",
        "Un moratón",
        "Un gato con sueño"
      ],
      "answer": 1,
      "explain": "Si te sientas demasiado rato sobre una pierna, se duerme; al despertar, notas un hormigueo. Un calambre duele pero no produce hormigueo, y sobre un gato no te pones de pie."
    }
  },
  {
    "id": "r032",
    "kind": "what",
    "level": 2,
    "key": 1,
    "nl": {
      "title": "Er de hele dag",
      "story": [
        "Ik sta de hele dag aan de hemel, maar dan ziet niemand me.",
        "Pas als het donker wordt, kom ik tevoorschijn om te twinkelen.",
        "In de stad zie je er maar een paar van ons, op het platteland duizenden.",
        "Ik lijk piepklein, maar ik ben veel groter dan de aarde."
      ],
      "question": "Wat ben ik?",
      "options": [
        "De maan",
        "Een vuurvliegje",
        "Een ster",
        "Een vliegtuig"
      ],
      "answer": 2,
      "explain": "De sterren staan er overdag ook, maar de zon is te fel om ze te zien. De maan zie je soms wel overdag, en die is kleiner dan de aarde."
    },
    "en": {
      "title": "There all day",
      "story": [
        "I am in the sky all day long, yet nobody sees me then.",
        "Only when it gets dark do I come out to twinkle.",
        "In the city you see only a few of us, in the countryside thousands.",
        "I look tiny, yet I am much bigger than the earth."
      ],
      "question": "What am I?",
      "options": [
        "The moon",
        "A firefly",
        "A star",
        "An aeroplane"
      ],
      "answer": 2,
      "explain": "The stars are there in the daytime too, but the sun is too bright to see them. The moon you can sometimes see by day, and it is smaller than the earth."
    },
    "de": {
      "title": "Den ganzen Tag da",
      "story": [
        "Ich stehe den ganzen Tag am Himmel, doch dann sieht mich niemand.",
        "Erst wenn es dunkel wird, komme ich zum Funkeln hervor.",
        "In der Stadt siehst du nur wenige von uns, auf dem Land Tausende.",
        "Ich wirke winzig klein, bin aber viel größer als die Erde."
      ],
      "question": "Was bin ich?",
      "options": [
        "Der Mond",
        "Ein Glühwürmchen",
        "Ein Stern",
        "Ein Flugzeug"
      ],
      "answer": 2,
      "explain": "Die Sterne sind auch tagsüber da, aber die Sonne ist zu hell, um sie zu sehen. Den Mond sieht man manchmal auch am Tag, und er ist kleiner als die Erde."
    },
    "fr": {
      "title": "Là toute la journée",
      "story": [
        "Je suis dans le ciel toute la journée, et pourtant personne ne m’y voit.",
        "C’est seulement à la nuit tombée que j’apparais pour scintiller.",
        "En ville, on ne voit qu’une poignée d’entre nous, et à la campagne des milliers.",
        "J’ai l’air minuscule, et pourtant je dépasse de loin la taille de la Terre."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "La lune",
        "Une luciole",
        "Une étoile",
        "Un avion"
      ],
      "answer": 2,
      "explain": "Les étoiles sont aussi là en plein jour, mais le soleil brille trop fort pour les voir. La lune se voit parfois le jour, et elle est plus petite que la Terre."
    },
    "es": {
      "title": "Ahí todo el día",
      "story": [
        "Paso todo el día en el cielo, aunque entonces nadie me ve.",
        "Solo cuando cae la noche salgo a titilar.",
        "Desde la ciudad solo puedes ver un puñado; desde el campo, miles.",
        "Parezco un punto minúsculo, pero tengo un tamaño mucho mayor que la Tierra."
      ],
      "question": "¿Qué soy?",
      "options": [
        "La luna",
        "Una luciérnaga",
        "Una estrella",
        "Un avión"
      ],
      "answer": 2,
      "explain": "Las estrellas también están ahí de día, pero el sol brilla demasiado para verlas. La luna a veces sí se ve de día, y es más pequeña que la Tierra."
    }
  },
  {
    "id": "r033",
    "kind": "what",
    "level": 2,
    "key": 2,
    "nl": {
      "title": "Een film voor één",
      "story": [
        "Elke nacht draai ik een film met maar één persoon in de zaal.",
        "Je kijkt naar me met je ogen dicht.",
        "In mij kun je vliegen en is je juf een pratend paard.",
        "Bij het ontbijt ben je me grotendeels vergeten."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een verhaaltje voor het slapengaan",
        "Een droom",
        "Een nachtlampje",
        "Een tekenfilm"
      ],
      "answer": 1,
      "explain": "Een droom speelt alleen voor jou, met je ogen dicht, en alles kan erin. Een verhaaltje hoor je met je ogen open, en dat onthoud je."
    },
    "en": {
      "title": "A film for one",
      "story": [
        "Every night I show a film with only one person in the cinema.",
        "You watch me with your eyes closed.",
        "In me you can fly, and your teacher can be a talking horse.",
        "By breakfast you have forgotten most of me."
      ],
      "question": "What am I?",
      "options": [
        "A bedtime story",
        "A dream",
        "A night light",
        "A cartoon"
      ],
      "answer": 1,
      "explain": "A dream plays only for you, with your eyes shut, and anything is possible in it. A bedtime story you hear with your eyes open, and you remember it."
    },
    "de": {
      "title": "Film für eine Person",
      "story": [
        "Jede Nacht zeige ich einen Film mit nur einer Person im Kinosaal.",
        "Du schaust mich mit geschlossenen Augen an.",
        "In mir kannst du fliegen, und deine Lehrerin ist vielleicht ein sprechendes Pferd.",
        "Beim Frühstück hast du mich größtenteils schon wieder vergessen."
      ],
      "question": "Was bin ich?",
      "options": [
        "Eine Gutenachtgeschichte",
        "Ein Traum",
        "Ein Nachtlicht",
        "Ein Zeichentrickfilm"
      ],
      "answer": 1,
      "explain": "Ein Traum läuft nur für dich, mit geschlossenen Augen, und alles ist darin möglich. Eine Gutenachtgeschichte hörst du mit offenen Augen und behältst sie im Kopf."
    },
    "fr": {
      "title": "Un film en solo",
      "story": [
        "Chaque nuit, je projette un film avec une seule personne dans la salle.",
        "Vous me regardez les yeux fermés.",
        "Avec moi, vous pouvez voler et votre professeur peut être un cheval qui parle.",
        "Au petit déjeuner, il ne reste déjà presque plus rien de moi."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Une histoire du soir",
        "Un rêve",
        "Une veilleuse",
        "Un dessin animé"
      ],
      "answer": 1,
      "explain": "Un rêve ne se joue que pour vous, les yeux fermés, et tout y est possible. Une histoire du soir s’écoute les yeux ouverts, et on s’en souvient."
    },
    "es": {
      "title": "Película para uno",
      "story": [
        "Cada noche proyecto una película con una sola persona en la sala.",
        "Me ves con los ojos cerrados.",
        "En mí puedes volar y tu profesor puede ser un caballo que habla.",
        "A la hora del desayuno ya me has olvidado casi por completo."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Un cuento para dormir",
        "Un sueño",
        "Una luz quitamiedos",
        "Unos dibujos animados"
      ],
      "answer": 1,
      "explain": "Un sueño se proyecta solo para ti, con los ojos cerrados, y en él todo es posible. Un cuento lo escuchas con los ojos abiertos y te acuerdas de él."
    }
  },
  {
    "id": "r034",
    "kind": "what",
    "level": 2,
    "key": 1,
    "nl": {
      "title": "Hoe meer je krabt",
      "story": [
        "Ik woon op je huid, en een mug is vaak mijn moeder.",
        "Hoe meer je aan me krabt, hoe meer ik wil.",
        "Iedereen zegt dat je van me af moet blijven, maar dat is moeilijk.",
        "Een koel zalfje maakt me weer rustig."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Jeuk",
        "Een pleister",
        "Een sproet",
        "Een blauwe plek"
      ],
      "answer": 0,
      "explain": "Jeuk van een muggenbult wordt alleen maar erger als je krabt. Een blauwe plek of een sproet vraagt nergens om."
    },
    "en": {
      "title": "The more you scratch",
      "story": [
        "I live on your skin, and a mosquito is often my mother.",
        "The more you scratch me, the more I ask for.",
        "Everyone tells you to leave me alone, but that is hard.",
        "A cool cream can make me quiet again."
      ],
      "question": "What am I?",
      "options": [
        "An itch",
        "A plaster",
        "A freckle",
        "A bruise"
      ],
      "answer": 0,
      "explain": "An itch after a mosquito bite only gets worse when you scratch it. A bruise or a freckle does not ask to be scratched."
    },
    "de": {
      "title": "Je mehr du kratzt",
      "story": [
        "Ich lebe auf deiner Haut, und oft ist eine Mücke meine Mutter.",
        "Je mehr du mich kratzt, desto mehr will ich.",
        "Alle sagen dir, du sollst mich in Ruhe lassen, aber das fällt schwer.",
        "Eine kühlende Salbe bringt mich wieder zur Ruhe."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Juckreiz",
        "Ein Pflaster",
        "Eine Sommersprosse",
        "Ein blauer Fleck"
      ],
      "answer": 0,
      "explain": "Der Juckreiz nach einem Mückenstich wird durch Kratzen nur noch schlimmer. Ein blauer Fleck oder eine Sommersprosse verlangt nicht danach, gekratzt zu werden."
    },
    "fr": {
      "title": "Plus vous me grattez",
      "story": [
        "Je vis sur votre peau, et un moustique est souvent ma mère.",
        "Plus vous me grattez, plus j’en redemande.",
        "Tout le monde vous dit de me laisser tranquille, mais c’est difficile.",
        "Une crème rafraîchissante peut me calmer."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Une démangeaison",
        "Un pansement",
        "Une tache de rousseur",
        "Un bleu"
      ],
      "answer": 0,
      "explain": "Une démangeaison due à une piqûre de moustique ne fait qu’empirer quand on se gratte. Un bleu ou une tache de rousseur ne demandent pas à être grattés."
    },
    "es": {
      "title": "Cuanto más te rascas",
      "story": [
        "Vivo en tu piel, y muchas veces un mosquito es mi madre.",
        "Cuanto más me rascas, más te pido.",
        "Todo el mundo te dice que me dejes en paz, pero cuesta mucho.",
        "Una crema fresquita puede volver a calmarme."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Un picor",
        "Una tirita",
        "Una peca",
        "Un moratón"
      ],
      "answer": 0,
      "explain": "Un picor tras una picadura de mosquito solo empeora cuando te rascas. Un moratón o una peca no te piden que los rasques."
    }
  },
  {
    "id": "r035",
    "kind": "what",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Overal achtergelaten",
      "story": [
        "Je laat mij achter op elk glas, en toch is er niets van je weg.",
        "Niemand op de hele wereld heeft er een die precies op de jouwe lijkt.",
        "Je bent met mij geboren, en ik verander nooit.",
        "Rechercheurs zoeken me met een fijn poeder."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een handtekening",
        "Een voetafdruk",
        "Een schaduw",
        "Een vingerafdruk"
      ],
      "answer": 3,
      "explain": "Iedereen heeft zijn eigen vingerafdrukken, die hij achterlaat op wat hij aanraakt, en de recherche maakt ze zichtbaar met poeder. Een handtekening leer je pas later."
    },
    "en": {
      "title": "Left everywhere",
      "story": [
        "You leave me on every glass, yet nothing of you is missing.",
        "Nobody in the whole world has one exactly like yours.",
        "You were born with me, and I never change.",
        "Detectives dust for me with a fine powder."
      ],
      "question": "What am I?",
      "options": [
        "A signature",
        "A footprint",
        "A shadow",
        "A fingerprint"
      ],
      "answer": 3,
      "explain": "Everyone has their own fingerprints, which they leave on whatever they touch, and detectives make them visible with powder. A signature you learn to write."
    },
    "de": {
      "title": "Überall hinterlassen",
      "story": [
        "Du hinterlässt mich auf jedem Glas, und doch fehlt dir nichts.",
        "Kein anderer Mensch auf der Welt besitzt mich in genau dieser Form.",
        "Du wurdest mit mir geboren, und ich verändere mich nie.",
        "Ermittler suchen mich mit einem feinen Pulver."
      ],
      "question": "Was bin ich?",
      "options": [
        "Eine Unterschrift",
        "Ein Fußabdruck",
        "Ein Schatten",
        "Ein Fingerabdruck"
      ],
      "answer": 3,
      "explain": "Jeder Mensch hat eigene Fingerabdrücke, hinterlässt sie auf allem, was er anfasst, und Ermittler machen sie mit Pulver sichtbar. Eine Unterschrift lernt man erst später."
    },
    "fr": {
      "title": "Laissée partout",
      "story": [
        "Vous me laissez sur chaque verre, et pourtant rien ne vous manque.",
        "Personne au monde n’a exactement la même que la vôtre.",
        "Je suis là depuis votre naissance, et je ne change jamais.",
        "Les enquêteurs me recherchent avec une poudre fine."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Une signature",
        "Une empreinte de pas",
        "Une ombre",
        "Une empreinte digitale"
      ],
      "answer": 3,
      "explain": "Chacun possède ses propres empreintes digitales, qu’il laisse sur tout ce qu’il touche, et la police les révèle avec de la poudre. Une signature, elle, s’apprend plus tard."
    },
    "es": {
      "title": "Por todas partes",
      "story": [
        "Me dejas en cada vaso, y sin embargo no te falta nada.",
        "Nadie en todo el mundo tiene una exactamente igual que la tuya.",
        "Naciste conmigo y nunca cambio.",
        "Los detectives me buscan con un polvo fino."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Una firma",
        "Una pisada",
        "Una sombra",
        "Una huella dactilar"
      ],
      "answer": 3,
      "explain": "Cada persona tiene sus propias huellas dactilares, que deja en todo lo que toca, y los detectives las hacen visibles con polvo. A firmar se aprende después."
    }
  },
  {
    "id": "r036",
    "kind": "what",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Na het eten",
      "story": [
        "De beste kok van de wereld kan ons niet vóór de maaltijd maken.",
        "We smaken net zo lekker als het eten, want we zijn precies hetzelfde eten.",
        "Eet iedereen zijn bord leeg, dan bestaan we niet eens.",
        "We krijgen pas onze naam als het eten voorbij is en er nog wat op tafel staat."
      ],
      "question": "Wat zijn wij?",
      "options": [
        "Ingrediënten",
        "Restjes",
        "Toetjes",
        "Voorgerechten"
      ],
      "answer": 1,
      "explain": "Restjes zijn gewoon het eten dat niemand opat, dus ze bestaan pas na het eten. Een toetje maak je met opzet en eet je na de maaltijd."
    },
    "en": {
      "title": "After dinner",
      "story": [
        "The best cook in the world cannot make us before the meal.",
        "We taste just as good as dinner, because we are the very same food.",
        "If everyone clears their plate, we never exist at all.",
        "We only get our name when dinner is over and food is left on the table."
      ],
      "question": "What are we?",
      "options": [
        "Ingredients",
        "Leftovers",
        "Desserts",
        "Starters"
      ],
      "answer": 1,
      "explain": "Leftovers are simply the food nobody ate, so they only exist after dinner. A dessert is made on purpose and served after the meal."
    },
    "de": {
      "title": "Nach dem Essen",
      "story": [
        "Der beste Koch der Welt kann uns nicht vor der Mahlzeit zubereiten.",
        "Wir schmecken genauso gut wie das Abendessen, denn wir sind genau dasselbe Essen.",
        "Wenn alle ihren Teller leer essen, gibt es uns überhaupt nicht.",
        "Unseren Namen bekommen wir erst, wenn das Essen vorbei ist und noch etwas auf dem Tisch steht."
      ],
      "question": "Was sind wir?",
      "options": [
        "Zutaten",
        "Essensreste",
        "Nachspeisen",
        "Vorspeisen"
      ],
      "answer": 1,
      "explain": "Essensreste sind einfach das Essen, das niemand aufgegessen hat, also gibt es sie erst nach der Mahlzeit. Eine Nachspeise wird absichtlich zubereitet und danach serviert."
    },
    "fr": {
      "title": "Après le dîner",
      "story": [
        "Le meilleur cuisinier du monde ne peut pas nous préparer avant le repas.",
        "Nous avons aussi bon goût que le dîner, car nous sommes exactement le même plat.",
        "Si tout le monde finit son assiette, nous n’existons même pas.",
        "Nous ne recevons notre nom qu’une fois le dîner fini, quand il y a encore à manger sur la table."
      ],
      "question": "Qui sommes-nous ?",
      "options": [
        "Des ingrédients",
        "Des restes",
        "Des desserts",
        "Des entrées"
      ],
      "answer": 1,
      "explain": "Les restes sont simplement la nourriture que personne n’a mangée : ils n’existent donc qu’après le repas. Un dessert se prépare exprès pour être servi à la fin."
    },
    "es": {
      "title": "Después de cenar",
      "story": [
        "Ni el mejor cocinero del mundo puede prepararnos antes de la cena.",
        "Sabemos igual de bien que la cena, porque somos exactamente la misma comida.",
        "Si todo el mundo deja el plato limpio, ni siquiera existimos.",
        "Solo recibimos nuestro nombre cuando termina la cena y queda comida en la mesa."
      ],
      "question": "¿Qué somos?",
      "options": [
        "Ingredientes",
        "Sobras",
        "Postres",
        "Entrantes"
      ],
      "answer": 1,
      "explain": "Las sobras son simplemente la comida que nadie se terminó, así que solo existen después de cenar. Un postre se prepara a propósito y se sirve al final."
    }
  },
  {
    "id": "r037",
    "kind": "how",
    "level": 2,
    "key": 2,
    "nl": {
      "title": "Rug naar de zaal",
      "story": [
        "Twee uur lang staat een man voor een volle zaal, met zijn rug naar het publiek.",
        "Hij zingt geen noot, bespeelt geen instrument en zegt geen woord.",
        "Tientallen mensen in het zwart kijken naar zijn handen en volgen elke beweging.",
        "Aan het eind draait hij zich om en krijgt hij het hardste applaus van allemaal."
      ],
      "question": "Wie is hij?",
      "options": [
        "Een goochelaar",
        "De dirigent van een orkest",
        "Een beveiliger",
        "De lichttechnicus"
      ],
      "answer": 1,
      "explain": "Een dirigent kijkt naar het orkest, dus hij staat met zijn rug naar de zaal, en de muzikanten in het zwart volgen zijn handen. Aan het eind draait hij zich om voor het applaus."
    },
    "en": {
      "title": "His back to the crowd",
      "story": [
        "For two hours a man stands in front of a full hall with his back to the audience.",
        "He does not sing a note, play an instrument or say a word.",
        "Dozens of people dressed in black watch his hands and follow every move.",
        "At the end he turns round and gets the loudest applause of all."
      ],
      "question": "Who is he?",
      "options": [
        "A magician",
        "The conductor of an orchestra",
        "A security guard",
        "The man who works the lights"
      ],
      "answer": 1,
      "explain": "A conductor faces the orchestra, so his back is to the audience, and the musicians in black follow his hands. At the end he turns round for the applause."
    },
    "de": {
      "title": "Rücken zum Publikum",
      "story": [
        "Zwei Stunden lang steht ein Mann vor einem vollen Saal, mit dem Rücken zum Publikum.",
        "Er singt keinen Ton, spielt kein Instrument und sagt kein einziges Wort.",
        "Dutzende Menschen in Schwarz schauen auf seine Hände und folgen jeder Bewegung.",
        "Am Ende dreht er sich um und bekommt den lautesten Applaus von allen."
      ],
      "question": "Wer ist er?",
      "options": [
        "Ein Zauberer",
        "Der Dirigent eines Orchesters",
        "Ein Sicherheitsmann",
        "Der Lichttechniker"
      ],
      "answer": 1,
      "explain": "Ein Dirigent blickt zum Orchester, steht also mit dem Rücken zum Publikum, und die Musiker in Schwarz folgen seinen Händen. Am Ende dreht er sich für den Applaus um."
    },
    "fr": {
      "title": "Dos au public",
      "story": [
        "Pendant deux heures, un homme reste debout devant une salle comble, dos au public.",
        "Il ne chante pas une note, ne joue d’aucun instrument et ne prononce pas un mot.",
        "Des dizaines de personnes vêtues de noir observent ses mains et suivent chacun de ses gestes.",
        "À la fin, il se retourne et reçoit les applaudissements les plus nourris."
      ],
      "question": "Qui est-il ?",
      "options": [
        "Un magicien",
        "Le chef d’orchestre",
        "Un agent de sécurité",
        "Le technicien lumière"
      ],
      "answer": 1,
      "explain": "Un chef d’orchestre fait face aux musiciens, donc il tourne le dos au public, et les musiciens en noir suivent ses mains. À la fin, il se retourne pour les applaudissements."
    },
    "es": {
      "title": "De espaldas al público",
      "story": [
        "Durante dos horas, un hombre permanece ante una sala llena, de espaldas al público.",
        "No canta ni una nota, no toca ningún instrumento ni dice una sola palabra.",
        "Decenas de personas vestidas de negro miran sus manos y siguen cada movimiento.",
        "Al final se da la vuelta y recibe el aplauso más fuerte de todos."
      ],
      "question": "¿Quién es?",
      "options": [
        "Un mago",
        "El director de una orquesta",
        "Un guardia de seguridad",
        "El técnico de luces"
      ],
      "answer": 1,
      "explain": "El director mira hacia la orquesta, así que está de espaldas al público, y los músicos vestidos de negro siguen sus manos. Al terminar se da la vuelta para recibir el aplauso."
    }
  },
  {
    "id": "r038",
    "kind": "how",
    "level": 2,
    "key": 1,
    "nl": {
      "title": "Een duur gebaar",
      "story": [
        "In een stille zaal zit Bram tussen vreemden op een rij stoelen.",
        "Hij steekt twee tellen lang een kaartje met een nummer in de lucht.",
        "Hij heeft nog niets in handen.",
        "Een man voorin slaat met een hamertje, en nu moet Bram vierhonderd euro betalen."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Hij bood het meest op een veiling",
        "Een rechter gaf hem een boete",
        "Hij bestelde een maaltijd",
        "Hij verloor een weddenschap"
      ],
      "answer": 0,
      "explain": "Op een veiling bied je door je nummer op te steken, en als de hamer valt, moet de hoogste bieder betalen. Bram heeft iets gekocht."
    },
    "en": {
      "title": "A costly wave",
      "story": [
        "In a quiet room, Bram sits on a row of chairs among strangers.",
        "He lifts a card with a number on it for two seconds.",
        "He is not holding anything yet.",
        "A man at the front bangs a little hammer, and now Bram owes four hundred euros."
      ],
      "question": "How can that be?",
      "options": [
        "He made the highest bid at an auction",
        "A judge gave him a fine",
        "He ordered a meal",
        "He lost a bet"
      ],
      "answer": 0,
      "explain": "At an auction you bid by lifting your number card, and when the hammer falls, the highest bidder must pay. Bram has bought something."
    },
    "de": {
      "title": "Eine teure Geste",
      "story": [
        "In einem stillen Saal sitzt Bram zwischen Fremden in einer Stuhlreihe.",
        "Zwei Sekunden lang hebt er ein Schildchen mit einer Nummer in die Luft.",
        "Noch hält er nichts in den Händen.",
        "Ein Mann vorne schlägt mit einem kleinen Hammer auf, und jetzt schuldet Bram vierhundert Euro."
      ],
      "question": "Wie kann das sein?",
      "options": [
        "Er hat bei einer Auktion am meisten geboten",
        "Ein Richter hat ihn zu einer Geldstrafe verurteilt",
        "Er hat ein Essen bestellt",
        "Er hat eine Wette verloren"
      ],
      "answer": 0,
      "explain": "Bei einer Auktion bietest du, indem du dein Schildchen mit der Nummer hochhältst, und wenn der Hammer fällt, muss der Höchstbietende zahlen. Bram hat etwas ersteigert."
    },
    "fr": {
      "title": "Un geste coûteux",
      "story": [
        "Dans une salle silencieuse, Bram est assis parmi des inconnus sur une rangée de chaises.",
        "Il lève pendant deux secondes un carton portant un numéro.",
        "Il n’a encore rien entre les mains.",
        "À l’avant, un homme donne un coup de petit marteau, et voilà que Bram doit quatre cents euros."
      ],
      "question": "Comment est-ce possible ?",
      "options": [
        "Il a fait la meilleure offre aux enchères",
        "Un juge lui a infligé une amende",
        "Il a commandé un repas",
        "Il a perdu un pari"
      ],
      "answer": 0,
      "explain": "Dans une vente aux enchères, on enchérit en levant son carton numéroté, et quand le marteau tombe, le plus offrant doit payer. Bram vient d’acheter un objet."
    },
    "es": {
      "title": "Un gesto muy caro",
      "story": [
        "En una sala silenciosa, Bram está sentado en una fila de sillas entre desconocidos.",
        "Levanta durante dos segundos una tarjeta con un número.",
        "Todavía no tiene nada en las manos.",
        "Un hombre al frente golpea con un martillito y ahora Bram debe cuatrocientos euros."
      ],
      "question": "¿Cómo es posible?",
      "options": [
        "Hizo la puja más alta en una subasta",
        "Un juez le puso una multa",
        "Pidió una comida",
        "Perdió una apuesta"
      ],
      "answer": 0,
      "explain": "En una subasta se puja levantando la tarjeta con el número y, cuando cae el martillo, el mejor postor debe pagar. Bram acaba de comprar algo."
    }
  },
  {
    "id": "r039",
    "kind": "how",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Een vriendelijke inbraak",
      "story": [
        "Laat op de avond peutert een vrouw met dunne metalen haakjes een slot open.",
        "De bewoner staat naast haar en houdt de zaklamp voor haar vast.",
        "Als de deur openklikt, belt niemand de politie.",
        "De bewoner geeft haar een hand, betaalt tachtig euro en gaat naar binnen."
      ],
      "question": "Wie is de vrouw?",
      "options": [
        "Een makelaar",
        "Een inbreker",
        "Een buurvrouw",
        "Een slotenmaker"
      ],
      "answer": 3,
      "explain": "De bewoner had zichzelf buitengesloten en belde een slotenmaker. Zij maakt de deur voor hem open, en hij betaalt haar daarvoor."
    },
    "en": {
      "title": "A friendly break-in",
      "story": [
        "Late in the evening, a woman picks the lock of a house with thin metal tools.",
        "The owner stands next to her and holds the torch for her.",
        "When the door clicks open, nobody calls the police.",
        "The owner shakes her hand, pays her eighty euros and walks inside."
      ],
      "question": "Who is the woman?",
      "options": [
        "An estate agent",
        "A burglar",
        "A neighbour",
        "A locksmith"
      ],
      "answer": 3,
      "explain": "The owner had locked himself out and called a locksmith. She opens the door for him, and he pays her for it."
    },
    "de": {
      "title": "Ein freundlicher Einbruch",
      "story": [
        "Spät am Abend macht sich eine Frau mit dünnen Metallhaken am Schloss eines Hauses zu schaffen.",
        "Der Bewohner steht neben ihr und hält ihr die Taschenlampe.",
        "Als die Tür aufklickt, ruft niemand die Polizei.",
        "Der Bewohner gibt ihr die Hand, bezahlt ihr achtzig Euro und geht hinein."
      ],
      "question": "Wer ist die Frau?",
      "options": [
        "Eine Maklerin",
        "Eine Einbrecherin",
        "Eine Nachbarin",
        "Eine Mitarbeiterin vom Schlüsseldienst"
      ],
      "answer": 3,
      "explain": "Der Bewohner hatte sich ausgesperrt und den Schlüsseldienst gerufen. Die Mitarbeiterin öffnet ihm die Tür, und er bezahlt sie dafür."
    },
    "fr": {
      "title": "Une effraction amicale",
      "story": [
        "Tard le soir, une femme crochète la serrure d’une maison avec de fins outils en métal.",
        "Le propriétaire se tient à côté d’elle et lui tient la lampe de poche.",
        "Quand la porte s’ouvre dans un déclic, personne n’appelle la police.",
        "Le propriétaire lui serre la main, lui paie quatre-vingts euros et entre chez lui."
      ],
      "question": "Qui est cette femme ?",
      "options": [
        "Une agente immobilière",
        "Une cambrioleuse",
        "Une voisine",
        "Une serrurière"
      ],
      "answer": 3,
      "explain": "Le propriétaire s’était enfermé dehors et a appelé une serrurière. Elle lui ouvre la porte, et il la paie pour son intervention."
    },
    "es": {
      "title": "Un allanamiento amistoso",
      "story": [
        "Ya entrada la noche, una mujer fuerza la cerradura de una casa con finas herramientas metálicas.",
        "El propietario está a su lado y le sujeta la linterna.",
        "Cuando la puerta se abre con un clic, nadie llama a la policía.",
        "El propietario le estrecha la mano, le paga ochenta euros y entra en casa."
      ],
      "question": "¿Quién es la mujer?",
      "options": [
        "Una agente inmobiliaria",
        "Una ladrona",
        "Una vecina",
        "Una cerrajera"
      ],
      "answer": 3,
      "explain": "El propietario se había quedado fuera sin llaves y llamó a una cerrajera. Ella le abre la puerta y él le paga por el servicio."
    }
  },
  {
    "id": "r040",
    "kind": "how",
    "level": 2,
    "key": 2,
    "nl": {
      "title": "Zichzelf bellen",
      "story": [
        "Lars is alleen thuis, pakt de vaste telefoon en belt zijn eigen mobiele nummer.",
        "Hij weet dat niemand opneemt, en daar wacht hij ook niet op.",
        "Hij loopt langzaam van kamer naar kamer, met zijn hoofd scheef, en luistert.",
        "Als hij onder de kussens van de bank gedempt gerinkel hoort, grijnst hij en hangt hij op."
      ],
      "question": "Waarom belt Lars zichzelf?",
      "options": [
        "Om de vaste telefoon te testen",
        "Om een grap uit te halen",
        "Om zijn kwijte telefoon te vinden",
        "Om zijn voicemail af te luisteren"
      ],
      "answer": 2,
      "explain": "Lars kon zijn mobiel niet vinden, dus hij belde hem en liep op het geluid af. Het gerinkel onder de kussens verraadde waar hij lag."
    },
    "en": {
      "title": "Calling himself",
      "story": [
        "Home alone, Lars picks up the house phone and dials his own mobile number.",
        "He knows nobody will answer, and he does not wait for anyone to.",
        "He walks slowly from room to room with his head tilted, listening.",
        "When he hears a muffled ringing under the sofa cushions, he grins and hangs up."
      ],
      "question": "Why does Lars call himself?",
      "options": [
        "To test the house phone",
        "To play a joke",
        "To find his lost phone",
        "To listen to his messages"
      ],
      "answer": 2,
      "explain": "Lars could not find his mobile, so he rang it and followed the sound. The ringing under the cushions told him where it was."
    },
    "de": {
      "title": "Sich selbst anrufen",
      "story": [
        "Lars ist allein zu Hause, nimmt das Festnetztelefon und wählt seine eigene Handynummer.",
        "Er weiß, dass niemand abnimmt, und wartet auch gar nicht darauf.",
        "Langsam geht er mit schiefgelegtem Kopf von Zimmer zu Zimmer und lauscht.",
        "Als er ein gedämpftes Klingeln unter den Sofakissen hört, grinst er und legt auf."
      ],
      "question": "Warum ruft Lars sich selbst an?",
      "options": [
        "Um das Festnetztelefon zu testen",
        "Um einen Scherz zu machen",
        "Um sein verlegtes Handy zu finden",
        "Um seine Mailbox abzuhören"
      ],
      "answer": 2,
      "explain": "Lars konnte sein Handy nicht finden, also rief er es an und folgte dem Geräusch. Das Klingeln unter den Kissen verriet ihm, wo es lag."
    },
    "fr": {
      "title": "S’appeler soi-même",
      "story": [
        "Seul chez lui, Lars prend le téléphone fixe et compose son propre numéro de portable.",
        "Il sait que personne ne répondra, et il ne s’y attend même pas.",
        "Il passe lentement d’une pièce à l’autre, la tête penchée, en tendant l’oreille.",
        "Lorsqu’il entend une sonnerie étouffée sous les coussins du canapé, il sourit et raccroche."
      ],
      "question": "Pourquoi Lars s’appelle-t-il lui-même ?",
      "options": [
        "Pour tester le téléphone fixe",
        "Pour faire une blague",
        "Pour retrouver son portable perdu",
        "Pour écouter sa messagerie"
      ],
      "answer": 2,
      "explain": "Lars ne retrouvait plus son portable, alors il l’a appelé pour suivre le son. La sonnerie sous les coussins lui a indiqué où il se trouvait."
    },
    "es": {
      "title": "Llamarse a sí mismo",
      "story": [
        "Solo en casa, Lars coge el teléfono fijo y marca el número de su propio móvil.",
        "Sabe que nadie va a contestar y tampoco espera que nadie lo haga.",
        "Camina despacio de habitación en habitación con la cabeza ladeada, escuchando.",
        "Al oír un timbre amortiguado bajo los cojines del sofá, sonríe y cuelga."
      ],
      "question": "¿Por qué Lars llama a su propio móvil?",
      "options": [
        "Para probar el teléfono fijo",
        "Para gastar una broma",
        "Para encontrar su móvil perdido",
        "Para escuchar sus mensajes"
      ],
      "answer": 2,
      "explain": "Lars no encontraba su móvil, así que se llamó y siguió el sonido. El timbre bajo los cojines le indicó dónde estaba."
    }
  },
  {
    "id": "r041",
    "kind": "how",
    "level": 2,
    "key": 2,
    "nl": {
      "title": "Lezen met natte handen",
      "story": [
        "Eva begint aan een nieuw boek dat ze nog nooit heeft gelezen.",
        "Terwijl ze afwast en de was opvouwt, komt ze drie hoofdstukken verder.",
        "Haar handen zijn de hele tijd nat of bezig, en ze slaat geen bladzijde om en kijkt niet op een scherm.",
        "Toch kan ze precies vertellen wat er in die hoofdstukken gebeurde."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Iemand vertelde haar het einde",
        "Ze zag de film",
        "Ze luisterde naar een luisterboek",
        "Ze kende het al jaren uit haar hoofd"
      ],
      "answer": 2,
      "explain": "Een luisterboek wordt voor je voorgelezen, dus je volgt het verhaal met natte handen en je ogen bij de was."
    },
    "en": {
      "title": "Reading with wet hands",
      "story": [
        "Eva starts a new book she has never read before.",
        "While she washes up and folds the laundry, she gets through three chapters.",
        "Her hands are wet or busy the whole time, and she never turns a page or looks at a screen.",
        "Yet she can tell you everything that happened in those chapters."
      ],
      "question": "How can that be?",
      "options": [
        "Someone told her the ending",
        "She saw the film",
        "She listened to an audiobook",
        "She learned it by heart years ago"
      ],
      "answer": 2,
      "explain": "An audiobook is read out loud to you, so you can follow the story with wet hands and your eyes on the laundry."
    },
    "de": {
      "title": "Lesen mit nassen Händen",
      "story": [
        "Eva fängt ein neues Buch an, das sie noch nie gelesen hat.",
        "Während sie abwäscht und die Wäsche faltet, kommt sie drei Kapitel weiter.",
        "Ihre Hände sind ständig nass oder beschäftigt, und sie blättert keine Seite um und schaut auf keinen Bildschirm.",
        "Trotzdem kann sie genau erzählen, was in diesen Kapiteln passiert ist."
      ],
      "question": "Wie kann das sein?",
      "options": [
        "Jemand hat ihr das Ende verraten",
        "Sie hat den Film gesehen",
        "Sie hat ein Hörbuch gehört",
        "Sie hat es vor Jahren auswendig gelernt"
      ],
      "answer": 2,
      "explain": "Ein Hörbuch wird dir vorgelesen, sodass du der Geschichte mit nassen Händen und dem Blick auf die Wäsche folgen kannst."
    },
    "fr": {
      "title": "Lire les mains mouillées",
      "story": [
        "Eva commence un nouveau livre qu’elle n’a jamais lu auparavant.",
        "Tout en faisant la vaisselle et en pliant le linge, elle avance de trois chapitres.",
        "Ses mains restent mouillées ou occupées tout du long, et elle ne tourne aucune page ni ne regarde d’écran.",
        "Pourtant, elle peut vous raconter tout ce qui s’est passé dans ces chapitres."
      ],
      "question": "Comment est-ce possible ?",
      "options": [
        "Quelqu’un lui a raconté la fin",
        "Elle a vu le film",
        "Elle écoutait un livre audio",
        "Elle le connaît par cœur depuis des années"
      ],
      "answer": 2,
      "explain": "Un livre audio vous est lu à voix haute, ce qui permet de suivre l’histoire les mains mouillées tout en gardant les yeux sur le linge."
    },
    "es": {
      "title": "Leer con manos mojadas",
      "story": [
        "Eva empieza un libro nuevo que nunca ha leído antes.",
        "Mientras friega los platos y dobla la colada, avanza tres capítulos.",
        "Tiene las manos mojadas u ocupadas todo el rato, y nunca pasa una página ni mira ninguna pantalla.",
        "Aun así, puede contarte todo lo que ha ocurrido en esos capítulos."
      ],
      "question": "¿Cómo es posible?",
      "options": [
        "Alguien le contó el final",
        "Vio la película",
        "Escuchó un audiolibro",
        "Se lo aprendió de memoria hace años"
      ],
      "answer": 2,
      "explain": "Un audiolibro te lee la historia en voz alta, así que puedes seguirla con las manos mojadas y la vista puesta en la colada."
    }
  },
  {
    "id": "r042",
    "kind": "how",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Een verdieping hoger zonder trap",
      "story": [
        "Anna stapt door de voordeur het huis van haar vriendin binnen, zo vanaf de stoep.",
        "Ze loopt door een vlakke gang, zonder één traptree of lift.",
        "Bij het achterraam kijkt ze neer op de tuin, een hele verdieping onder haar.",
        "Vanuit de tuin klimt een steil pad terug naar de straat."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Het huis staat op een helling",
        "De voordeur zit op het dak",
        "Er is een verborgen trap",
        "De kamers zijn heel hoog"
      ],
      "answer": 0,
      "explain": "Het huis staat tegen een heuvel: aan de voorkant ligt de straat hoog, en achter loopt de grond af, dus de tuin ligt een verdieping lager."
    },
    "en": {
      "title": "A floor up without stairs",
      "story": [
        "Anna walks in through the front door of her friend’s house, at street level.",
        "She walks down a flat hallway, without a single step or a lift.",
        "At the back window she looks down on the garden, a whole floor below her.",
        "From the garden, a steep path climbs back up to the street."
      ],
      "question": "How can that be?",
      "options": [
        "The house is built on a slope",
        "The front door is on the roof",
        "There is a hidden staircase",
        "The rooms have very high ceilings"
      ],
      "answer": 0,
      "explain": "The house stands on a hill: at the front the street is high, and at the back the ground slopes down, so the garden lies a floor lower."
    },
    "de": {
      "title": "Im Obergeschoss ohne Treppe",
      "story": [
        "Anna betritt das Haus ihrer Freundin durch die Haustür direkt von der Straße aus.",
        "Sie geht durch einen ebenen Flur, ohne eine einzige Stufe und ohne Aufzug.",
        "Am hinteren Fenster blickt sie auf den Garten hinunter, ein ganzes Stockwerk unter ihr.",
        "Vom Garten führt ein steiler Weg wieder hinauf zur Straße."
      ],
      "question": "Wie kann das sein?",
      "options": [
        "Das Haus steht an einem Hang",
        "Die Haustür ist auf dem Dach",
        "Es gibt eine versteckte Treppe",
        "Die Zimmer haben sehr hohe Decken"
      ],
      "answer": 0,
      "explain": "Das Haus steht an einem Hang: Vorne liegt die Straße hoch, und hinten fällt das Gelände ab, sodass der Garten ein Stockwerk tiefer liegt."
    },
    "fr": {
      "title": "Un étage sans escalier",
      "story": [
        "Anna entre par la porte principale chez son amie, de plain-pied avec la rue.",
        "Elle parcourt un couloir tout plat, sans la moindre marche ni ascenseur.",
        "Par la fenêtre à l’arrière, elle surplombe le jardin, un étage entier plus bas.",
        "Depuis le jardin, un sentier escarpé remonte jusqu’à la rue."
      ],
      "question": "Comment est-ce possible ?",
      "options": [
        "La maison est bâtie sur une pente",
        "La porte d’entrée est sur le toit",
        "Il y a un escalier caché",
        "Les pièces sont très hautes de plafond"
      ],
      "answer": 0,
      "explain": "La maison est bâtie à flanc de colline : la rue est en hauteur devant, tandis que le terrain descend derrière, plaçant le jardin un étage plus bas."
    },
    "es": {
      "title": "Subir sin escaleras",
      "story": [
        "Anna entra por la puerta principal de la casa de su amiga, a pie de calle.",
        "Recorre un pasillo llano, sin un solo escalón ni ascensor.",
        "Por la ventana trasera contempla el jardín, una planta entera por debajo de ella.",
        "Desde el jardín, un camino empinado vuelve a subir hasta la calle."
      ],
      "question": "¿Cómo es posible?",
      "options": [
        "La casa está construida en una pendiente",
        "La puerta principal está en el tejado",
        "Hay una escalera oculta",
        "Las habitaciones tienen techos muy altos"
      ],
      "answer": 0,
      "explain": "La casa está en una colina: delante la calle queda alta y detrás el terreno cae en pendiente, así que el jardín queda una planta más abajo."
    }
  },
  {
    "id": "r043",
    "kind": "how",
    "level": 2,
    "key": 2,
    "nl": {
      "title": "Een korte lange vlucht",
      "story": [
        "Nina’s vliegtuig vertrekt om tien uur ’s ochtends uit Amsterdam.",
        "De vlucht duurt acht hele uren en keert nergens om.",
        "Als ze in New York landt, wijzen de klokken op het vliegveld twaalf uur ’s middags aan.",
        "Haar telefoon is het ermee eens: het is twaalf uur op dezelfde dag."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "De klokken op het vliegveld zijn kapot",
        "De vlucht duurde maar twee uur",
        "Ze landde de volgende dag",
        "In New York is het zes uur vroeger"
      ],
      "answer": 3,
      "explain": "In New York is het zes uur vroeger dan in Amsterdam. Tien uur plus acht uur is in Amsterdam zes uur ’s avonds, en dan is het in New York twaalf uur."
    },
    "en": {
      "title": "A short long flight",
      "story": [
        "Nina’s plane leaves Amsterdam at ten in the morning.",
        "The flight lasts eight whole hours and never turns back.",
        "When she lands in New York, the clocks at the airport say twelve noon.",
        "Her phone agrees: it is noon on the very same day."
      ],
      "question": "How can that be?",
      "options": [
        "The airport clocks are broken",
        "The flight took only two hours",
        "She landed the next day",
        "In New York it is six hours earlier"
      ],
      "answer": 3,
      "explain": "New York is six hours behind Amsterdam. Ten o’clock plus eight hours is six in the evening in Amsterdam, and that is noon in New York."
    },
    "de": {
      "title": "Ein kurzer langer Flug",
      "story": [
        "Ninas Flugzeug startet um zehn Uhr morgens in Amsterdam.",
        "Der Flug dauert acht ganze Stunden und kehrt nie um.",
        "Als sie in New York landet, zeigen die Uhren am Flughafen zwölf Uhr mittags.",
        "Ihr Handy stimmt zu: Es ist zwölf Uhr am selben Tag."
      ],
      "question": "Wie kann das sein?",
      "options": [
        "Die Uhren am Flughafen sind kaputt",
        "Der Flug dauerte nur zwei Stunden",
        "Sie ist erst am nächsten Tag gelandet",
        "In New York ist es sechs Stunden früher"
      ],
      "answer": 3,
      "explain": "In New York ist es sechs Stunden früher als in Amsterdam. Zehn Uhr plus acht Stunden ergibt achtzehn Uhr in Amsterdam, und das ist zwölf Uhr mittags in New York."
    },
    "fr": {
      "title": "Un long vol court",
      "story": [
        "L’avion de Nina quitte Amsterdam à dix heures du matin.",
        "Le vol dure huit heures entières et ne fait jamais demi-tour.",
        "Quand elle atterrit à New York, les horloges de l’aéroport indiquent midi.",
        "Son téléphone le confirme : il est midi, le même jour."
      ],
      "question": "Comment est-ce possible ?",
      "options": [
        "Les horloges de l’aéroport sont déréglées",
        "Le vol n’a duré que deux heures",
        "Elle a atterri le lendemain",
        "À New York, il est six heures plus tôt"
      ],
      "answer": 3,
      "explain": "Il est six heures plus tôt à New York qu’à Amsterdam. Dix heures plus huit heures donnent dix-huit heures à Amsterdam, soit midi à New York."
    },
    "es": {
      "title": "Un corto vuelo largo",
      "story": [
        "El avión de Nina sale de Ámsterdam a las diez de la mañana.",
        "El vuelo dura ocho horas enteras y nunca da media vuelta.",
        "Cuando aterriza en Nueva York, los relojes del aeropuerto marcan las doce del mediodía.",
        "Su móvil dice lo mismo: son las doce del mediodía de ese mismo día."
      ],
      "question": "¿Cómo es posible?",
      "options": [
        "Los relojes del aeropuerto están estropeados",
        "El vuelo solo duró dos horas",
        "Aterrizó al día siguiente",
        "En Nueva York son seis horas menos"
      ],
      "answer": 3,
      "explain": "En Nueva York hay seis horas menos que en Ámsterdam. Las diez más ocho horas son las seis de la tarde en Ámsterdam, es decir, las doce del mediodía en Nueva York."
    }
  },
  {
    "id": "r044",
    "kind": "how",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "In twee landen tegelijk",
      "story": [
        "Om precies drie uur is Noor in Nederland.",
        "Op precies hetzelfde moment is ze ook in België.",
        "Ze zit niet in een videogesprek, en niemand maakt een grapje.",
        "Tussen haar twee schoenen loopt een witte streep over de stoep."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Ze heeft een tweelingzus",
        "Haar horloge loopt verkeerd",
        "Ze staat op de grens",
        "Ze wijst op een kaart"
      ],
      "answer": 2,
      "explain": "Noor staat met één voet aan elke kant van de grens, dus ze is in beide landen tegelijk. De witte streep op de stoep markeert die grens."
    },
    "en": {
      "title": "Two countries at once",
      "story": [
        "At exactly three o’clock, Noor is in the Netherlands.",
        "At that very same moment, she is also in Belgium.",
        "She is not on a video call, and nobody is joking.",
        "Between her two shoes runs a white line on the pavement."
      ],
      "question": "How can that be?",
      "options": [
        "She has a twin sister",
        "Her watch is wrong",
        "She is standing on the border",
        "She is pointing at a map"
      ],
      "answer": 2,
      "explain": "Noor is standing with one foot on each side of the border, so she is in both countries at once. The white line on the pavement marks it."
    },
    "de": {
      "title": "Zwei Länder gleichzeitig",
      "story": [
        "Um Punkt drei Uhr ist Noor in den Niederlanden.",
        "Genau im selben Moment ist sie auch in Belgien.",
        "Sie führt keinen Videoanruf, und niemand macht einen Scherz.",
        "Zwischen ihren beiden Schuhen verläuft eine weiße Linie über den Gehweg."
      ],
      "question": "Wie kann das sein?",
      "options": [
        "Sie hat eine Zwillingsschwester",
        "Ihre Uhr geht falsch",
        "Sie steht auf der Grenze",
        "Sie zeigt auf eine Landkarte"
      ],
      "answer": 2,
      "explain": "Noor steht mit je einem Fuß auf jeder Seite der Grenze und ist so in beiden Ländern gleichzeitig. Die weiße Linie auf dem Gehweg markiert die Grenze."
    },
    "fr": {
      "title": "Deux pays simultanément",
      "story": [
        "À trois heures précises, Noor se trouve aux Pays-Bas.",
        "Au même instant, elle se trouve aussi en Belgique.",
        "Elle n’est pas en appel vidéo, et personne ne plaisante.",
        "Entre ses deux chaussures passe une ligne blanche sur le trottoir."
      ],
      "question": "Comment est-ce possible ?",
      "options": [
        "Elle a une sœur jumelle",
        "Sa montre est déréglée",
        "Elle se tient sur la frontière",
        "Elle montre une carte du doigt"
      ],
      "answer": 2,
      "explain": "Noor a un pied de chaque côté de la frontière, donc elle est dans les deux pays en même temps. La ligne blanche sur le trottoir marque cette frontière."
    },
    "es": {
      "title": "En dos países",
      "story": [
        "A las tres en punto, Noor está en los Países Bajos.",
        "En ese mismo instante, también está en Bélgica.",
        "No está en una videollamada y nadie está bromeando.",
        "Entre sus dos zapatos pasa una línea blanca por la acera."
      ],
      "question": "¿Cómo es posible?",
      "options": [
        "Tiene una hermana gemela",
        "Su reloj marca mal la hora",
        "Está de pie en la frontera",
        "Está señalando un mapa"
      ],
      "answer": 2,
      "explain": "Noor tiene un pie a cada lado de la frontera, así que está en los dos países a la vez. La línea blanca de la acera marca esa frontera."
    }
  },
  {
    "id": "r045",
    "kind": "how",
    "level": 2,
    "key": 2,
    "nl": {
      "title": "Winter in augustus",
      "story": [
        "Midden in een hete augustus trekt Joris elke ochtend een dikke jas, een muts en handschoenen aan.",
        "Hij is niet ziek, en hij woont niet ergens waar het nu winter is.",
        "Hij loopt tussen dozen vis, erwtjes en ijs, en zijn adem maakt wolkjes.",
        "Om vijf uur stapt hij de zon in en trekt hij alles weer uit."
      ],
      "question": "Hoe kan dat?",
      "options": [
        "Hij werkt op een skipiste",
        "Hij werkt in een vrieshuis",
        "Hij heeft koorts",
        "Hij speelt in een winterfilm"
      ],
      "answer": 1,
      "explain": "Joris werkt in een vrieshuis vol diepvriesproducten, waar het het hele jaar ver onder nul is. Buiten is het gewoon zomer."
    },
    "en": {
      "title": "Winter in August",
      "story": [
        "In the middle of a hot August, Joris puts on a thick coat, a hat and gloves every morning.",
        "He is not ill, and he does not live where it is winter now.",
        "He walks among boxes of fish, peas and ice cream, and his breath makes little clouds.",
        "At five o’clock he steps out into the sunshine and takes it all off again."
      ],
      "question": "How can that be?",
      "options": [
        "He works at a ski slope",
        "He works in a cold store",
        "He has a fever",
        "He is acting in a winter film"
      ],
      "answer": 1,
      "explain": "Joris works in a cold store full of frozen food, where it is far below zero all year round. Outside it is simply summer."
    },
    "de": {
      "title": "Winter im August",
      "story": [
        "Mitten im heißen August zieht Joris jeden Morgen eine dicke Jacke, eine Mütze und Handschuhe an.",
        "Er ist nicht krank und lebt auch nicht dort, wo gerade Winter ist.",
        "Er geht zwischen Kisten voller Fisch, Erbsen und Eis umher, und sein Atem bildet kleine Wölkchen.",
        "Um fünf Uhr tritt er hinaus in die Sonne und zieht alles wieder aus."
      ],
      "question": "Wie kann das sein?",
      "options": [
        "Er arbeitet an einer Skipiste",
        "Er arbeitet in einem Tiefkühlhaus",
        "Er hat Fieber",
        "Er spielt in einem Winterfilm mit"
      ],
      "answer": 1,
      "explain": "Joris arbeitet in einem Tiefkühlhaus voller Tiefkühlware, wo es das ganze Jahr weit unter null Grad kalt ist. Draußen ist einfach Sommer."
    },
    "fr": {
      "title": "L’hiver en août",
      "story": [
        "En plein mois d’août caniculaire, Joris enfile chaque matin un gros manteau, un bonnet et des gants.",
        "Il n’est pas malade et ne vit pas dans un pays où c’est l’hiver en ce moment.",
        "Il circule entre des caisses de poisson, de petits pois et de glaces, et son souffle forme de petits nuages.",
        "À dix-sept heures, il ressort au soleil et retire tout."
      ],
      "question": "Comment est-ce possible ?",
      "options": [
        "Il travaille sur une piste de ski",
        "Il travaille dans un entrepôt frigorifique",
        "Il a de la fièvre",
        "Il tourne dans un film d’hiver"
      ],
      "answer": 1,
      "explain": "Joris travaille dans un entrepôt frigorifique rempli de surgelés, où il fait bien en dessous de zéro toute l’année. Dehors, c’est tout simplement l’été."
    },
    "es": {
      "title": "Invierno en agosto",
      "story": [
        "En pleno agosto caluroso, Joris se pone cada mañana un abrigo grueso, gorro y guantes.",
        "No está enfermo ni vive en un lugar donde ahora sea invierno.",
        "Camina entre cajas de pescado, guisantes y helado, y su aliento forma nubecillas.",
        "A las cinco sale al sol y se lo quita todo de nuevo."
      ],
      "question": "¿Cómo es posible?",
      "options": [
        "Trabaja en una pista de esquí",
        "Trabaja en un almacén frigorífico",
        "Tiene fiebre",
        "Actúa en una película de invierno"
      ],
      "answer": 1,
      "explain": "Joris trabaja en un almacén frigorífico lleno de congelados, donde la temperatura está muy por debajo de cero todo el año. Fuera es simplemente verano."
    }
  },
  {
    "id": "r046",
    "kind": "word",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Maar één kans",
      "story": [
        "Je geeft er een aan elk nieuw mens dat je ontmoet, zelfs zonder een woord.",
        "Je kunt hem niet inpakken en niet in je zak stoppen.",
        "Later kun je nog veranderen wat iemand van je vindt.",
        "Maar hoe je ook je best doet, dezelfde persoon krijgt er nooit een tweede van je."
      ],
      "question": "Wat is het?",
      "options": [
        "Een handdruk",
        "Een compliment",
        "Een cadeau",
        "Een eerste indruk"
      ],
      "answer": 3,
      "explain": "Een eerste indruk maak je maar één keer op iemand. Dezelfde hand kun je nog eens schudden, en een tweede cadeau kan ook."
    },
    "en": {
      "title": "Only one chance",
      "story": [
        "You give one to every new person you meet, even without a word.",
        "You cannot wrap it up or keep it in your pocket.",
        "Later you can still change what someone thinks of you.",
        "But however hard you try, you never get to give the same person a second one."
      ],
      "question": "What is it?",
      "options": [
        "A handshake",
        "A compliment",
        "A present",
        "A first impression"
      ],
      "answer": 3,
      "explain": "You only ever make a first impression once on each person. You can shake the same hand again and give a second present."
    },
    "de": {
      "title": "Nur eine Chance",
      "story": [
        "Jeder neue Mensch, den du triffst, bekommt das von dir – sogar ganz ohne ein Wort.",
        "Einpacken oder in die Tasche stecken kann man das nicht.",
        "Später kannst du noch ändern, was jemand über dich denkt.",
        "Doch so sehr du dich auch bemühst: Ein zweites Mal gibt es das bei derselben Person nie."
      ],
      "question": "Was ist das?",
      "options": [
        "Ein Händedruck",
        "Ein Kompliment",
        "Ein Geschenk",
        "Ein erster Eindruck"
      ],
      "answer": 3,
      "explain": "Einen ersten Eindruck hinterlässt du bei jedem Menschen nur ein einziges Mal. Dieselbe Hand kannst du erneut schütteln, und auch ein zweites Geschenk ist möglich."
    },
    "fr": {
      "title": "Une seule chance",
      "story": [
        "Vous donnez cela à chaque nouvelle personne que vous rencontrez, même sans un mot.",
        "Vous ne pouvez ni l’emballer ni le garder dans votre poche.",
        "Plus tard, vous pouvez encore changer ce que quelqu’un pense de vous.",
        "Mais quels que soient vos efforts, vous ne pourrez jamais le donner une deuxième fois à la même personne."
      ],
      "question": "Qu’est-ce que c’est ?",
      "options": [
        "Une poignée de main",
        "Un compliment",
        "Un cadeau",
        "Une première impression"
      ],
      "answer": 3,
      "explain": "On ne donne une première impression qu’une seule fois à quelqu’un. On peut serrer la même main de nouveau ou offrir un second cadeau."
    },
    "es": {
      "title": "Solo una oportunidad",
      "story": [
        "Das algo a cada persona nueva que conoces, incluso sin decir palabra.",
        "No puedes envolverlo ni guardarlo en el bolsillo.",
        "Más adelante aún puedes cambiar lo que alguien piensa de ti.",
        "Pero, por mucho que lo intentes, nunca podrás volver a dárselo a la misma persona."
      ],
      "question": "¿Qué es?",
      "options": [
        "Un apretón de manos",
        "Un cumplido",
        "Un regalo",
        "Una primera impresión"
      ],
      "answer": 3,
      "explain": "Solo se da una primera impresión una vez a cada persona. En cambio, puedes volver a estrechar la misma mano o hacer un segundo regalo."
    }
  },
  {
    "id": "r047",
    "kind": "word",
    "level": 2,
    "key": 3,
    "nl": {
      "title": "Voor je uitpakt",
      "story": [
        "Als je verhuist, kun je je oude niet in een doos meenemen.",
        "In de nieuwe straat krijg je meteen nieuwe, ook al ken je er niemand.",
        "Je hebt ze al voor je ook maar één keer hallo hebt gezegd.",
        "Je kiest ze niet uit vriendschap: de straat bepaalt wie het zijn."
      ],
      "question": "Wie zijn het?",
      "options": [
        "Klasgenoten",
        "Familieleden",
        "Penvrienden",
        "Buren"
      ],
      "answer": 3,
      "explain": "Wie naast je woont, is je buur, of je hem nu kent of niet. Vrienden kies je, buren krijg je bij het huis."
    },
    "en": {
      "title": "Before you unpack",
      "story": [
        "When you move house, you cannot pack your old ones into a box.",
        "In the new street you get new ones straight away, even if you know nobody.",
        "You already have them before you have said a single hello.",
        "You do not choose them by friendship: the street decides who they are."
      ],
      "question": "Who are they?",
      "options": [
        "Classmates",
        "Relatives",
        "Pen pals",
        "Neighbours"
      ],
      "answer": 3,
      "explain": "Whoever lives next door is your neighbour, whether you know them or not. Friends you choose, neighbours come with the house."
    },
    "de": {
      "title": "Bevor du auspackst",
      "story": [
        "Wenn du umziehst, kannst du deine alten nicht in einen Karton packen.",
        "In der neuen Straße bekommst du sofort neue, selbst wenn du dort niemanden kennst.",
        "Du hast sie schon, bevor du ein einziges Mal Hallo gesagt hast.",
        "Du suchst sie dir nicht nach Freundschaft aus: Die Straße entscheidet, wer sie sind."
      ],
      "question": "Wer sind sie?",
      "options": [
        "Klassenkameraden",
        "Verwandte",
        "Brieffreunde",
        "Nachbarn"
      ],
      "answer": 3,
      "explain": "Wer neben dir wohnt, ist dein Nachbar, ob du ihn kennst oder nicht. Freunde suchst du dir aus, Nachbarn bekommst du mit der Wohnung dazu."
    },
    "fr": {
      "title": "Avant de déballer",
      "story": [
        "Quand vous déménagez, impossible de mettre les anciens dans un carton.",
        "Dans votre nouvelle rue, vous en avez aussitôt de nouveaux, même sans connaître personne.",
        "Vous les avez déjà avant même d’avoir dit un seul bonjour.",
        "Vous ne les choisissez pas par amitié : c’est la rue qui décide qui ils sont."
      ],
      "question": "Qui sont-ils ?",
      "options": [
        "Des camarades de classe",
        "Des membres de la famille",
        "Des correspondants",
        "Des voisins"
      ],
      "answer": 3,
      "explain": "Quiconque habite à côté de chez vous est votre voisin, que vous le connaissiez ou non. On choisit ses amis, mais les voisins viennent avec le logement."
    },
    "es": {
      "title": "Antes de desempaquetar",
      "story": [
        "Cuando te mudas de casa, no puedes meter a los antiguos en una caja.",
        "En la calle nueva tienes otros nuevos enseguida, aunque no conozcas a nadie.",
        "Ya los tienes antes incluso de haber dicho un solo hola.",
        "No los eliges por amistad: la calle decide quiénes son."
      ],
      "question": "¿Quiénes son?",
      "options": [
        "Los compañeros de clase",
        "Los familiares",
        "Los amigos por correspondencia",
        "Los vecinos"
      ],
      "answer": 3,
      "explain": "Quien vive al lado es tu vecino, lo conozcas o no. A los amigos los eliges, pero los vecinos vienen con la casa."
    }
  },
  {
    "id": "r048",
    "kind": "what",
    "level": 2,
    "key": 0,
    "nl": {
      "title": "Alleen bij de deur",
      "story": [
        "Ik word gegeven op het moment dat iemand vertrekt.",
        "Ik kan een zwaai zijn, een knuffel of een kus op de wang.",
        "Op vliegvelden en stations word ik duizend keer per dag gegeven.",
        "Soms doe ik een beetje pijn, ook al is er niemand ziek."
      ],
      "question": "Wat ben ik?",
      "options": [
        "Een welkom",
        "Een cadeau",
        "Een afscheid",
        "Een handdruk"
      ],
      "answer": 2,
      "explain": "Een afscheid geef je alleen als iemand vertrekt, met een zwaai, een knuffel of een kus, en het kan een beetje pijn doen. Een welkom krijg je als iemand aankomt."
    },
    "en": {
      "title": "Only at the door",
      "story": [
        "I am given at the very moment someone leaves.",
        "I can be a wave, a hug or a kiss on the cheek.",
        "At airports and stations I am given a thousand times a day.",
        "Sometimes I hurt a little, even though nobody is ill."
      ],
      "question": "What am I?",
      "options": [
        "A welcome",
        "A present",
        "A goodbye",
        "A handshake"
      ],
      "answer": 2,
      "explain": "A goodbye is only given when someone leaves, with a wave, a hug or a kiss, and it can hurt a little. A welcome comes when someone arrives."
    },
    "de": {
      "title": "Nur an der Tür",
      "story": [
        "Mich gibt es genau in dem Moment, in dem jemand geht.",
        "Ich kann ein Winken sein, eine Umarmung oder ein Kuss auf die Wange.",
        "An Flughäfen und Bahnhöfen gibt es mich tausendmal am Tag.",
        "Manchmal tue ich ein bisschen weh, obwohl niemand krank ist."
      ],
      "question": "Was bin ich?",
      "options": [
        "Eine Begrüßung",
        "Ein Geschenk",
        "Ein Abschied",
        "Ein Händedruck"
      ],
      "answer": 2,
      "explain": "Einen Abschied gibt es nur, wenn jemand geht – als Winken, Umarmung oder Kuss –, und er kann ein bisschen wehtun. Eine Begrüßung kommt, wenn jemand ankommt."
    },
    "fr": {
      "title": "Seulement à la porte",
      "story": [
        "Je marque le moment précis où quelqu’un part.",
        "Je peux être un signe de la main, une étreinte ou une bise sur la joue.",
        "Dans les aéroports et les gares, on m’échange mille fois par jour.",
        "Parfois, je fais un peu mal, même si personne n’est malade."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Un accueil",
        "Un cadeau",
        "Un au revoir",
        "Une poignée de main"
      ],
      "answer": 2,
      "explain": "Un au revoir marque le départ de quelqu’un, par un signe de la main, une étreinte ou une bise, et peut faire un peu mal. Un accueil a lieu quand quelqu’un arrive."
    },
    "es": {
      "title": "Solo en la puerta",
      "story": [
        "Llego justo en el momento en que alguien se marcha.",
        "Puedo ser un gesto con la mano, un abrazo o un beso en la mejilla.",
        "En aeropuertos y estaciones aparezco mil veces al día.",
        "A veces duelo un poco, aunque no haya nadie enfermo."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Una bienvenida",
        "Un regalo",
        "Una despedida",
        "Un apretón de manos"
      ],
      "answer": 2,
      "explain": "Una despedida solo llega cuando alguien se marcha, con un gesto, un abrazo o un beso, y puede doler un poco. La bienvenida es para quien llega."
    }
  },
  {
    "id": "r049",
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
    },
    "de": {
      "title": "Die verschwundene Handtasche",
      "story": [
        "An Omas Geburtstag fährt die Familie mit dem Aufzug in ein rundes Restaurant oben in einem hohen Turm.",
        "Sie setzen sich an einen Fenstertisch mit Blick auf den Hafen, und Oma stellt ihre rote Handtasche auf die Holzfensterbank.",
        "Während des ganzen Essens steht niemand vom Tisch auf; alle plaudern fröhlich und essen ihre Suppe.",
        "Eine halbe Stunde später greift Oma seitlich nach ihrer Tasche, doch die Fensterbank neben ihrem Stuhl ist völlig leer.",
        "Überrascht schaut sie hinaus: Der Hafen ist verschwunden, und sie sieht den Bahnhof am anderen Ende der Stadt."
      ],
      "question": "Was ist mit Omas roter Handtasche passiert?",
      "options": [
        "Ein Kellner stellte ihre Tasche woanders hin",
        "Die Tasche rutschte hinter dem Stuhl zu Boden",
        "Ihr Enkel versteckte die Tasche unter seiner Jacke",
        "Der Restaurantboden drehte sich langsam von ihr weg"
      ],
      "answer": 3,
      "explain": "Das runde Turmrestaurant hat einen sich drehenden Boden, während Außenwand und Fensterbank stillstehen. So drehte sich ihr Tisch langsam vom Hafen und von Omas Tasche weg."
    },
    "fr": {
      "title": "Le sac disparu",
      "story": [
        "Pour l’anniversaire de mamie, la famille prend l’ascenseur jusqu’à un restaurant rond au sommet d’une haute tour.",
        "Ils s’installent à une table près de la vitre face au port, et mamie pose son sac rouge sur le rebord en bois.",
        "Pendant tout le repas, personne ne se lève de table tandis qu’ils bavardent gaiement devant leur soupe.",
        "Une demi-heure plus tard, mamie tend la main vers son sac, mais le rebord à côté de sa chaise est complètement vide.",
        "Surprise, elle regarde dehors : le port a disparu, et elle aperçoit la gare à l’autre bout de la ville."
      ],
      "question": "Qu’est-il arrivé au sac rouge de mamie ?",
      "options": [
        "Un serveur a déplacé son sac ailleurs",
        "Le sac a glissé par terre derrière sa chaise",
        "Son petit-fils a caché le sac sous son manteau",
        "Le sol du restaurant s’est éloigné en tournant"
      ],
      "answer": 3,
      "explain": "Ce restaurant rond au sommet d’une tour a un sol tournant, tandis que le mur extérieur et le rebord restent fixes. Leur table s’est lentement éloignée du port et du sac de mamie."
    },
    "es": {
      "title": "El bolso desaparecido",
      "story": [
        "En el cumpleaños de la abuela, la familia sube en ascensor a un restaurante redondo en lo alto de una torre.",
        "Se sientan junto a la ventana con vistas al puerto, y la abuela apoya su bolso rojo en el alféizar de madera.",
        "Durante toda la comida nadie se levanta de la mesa mientras charlan alegres tomando sopa.",
        "Media hora después, la abuela alarga la mano a un lado buscando su bolso, pero el alféizar junto a su silla está vacío.",
        "Sorprendida, mira hacia fuera: el puerto ha desaparecido y ve la estación de tren al otro lado de la ciudad."
      ],
      "question": "¿Qué le ha pasado al bolso rojo de la abuela?",
      "options": [
        "Un camarero lo cambió de sitio",
        "El bolso se deslizó al suelo tras su silla",
        "Su nieto lo escondió bajo el abrigo",
        "El suelo del restaurante giró lentamente lejos del bolso"
      ],
      "answer": 3,
      "explain": "El restaurante redondo de la torre tiene un suelo giratorio, mientras que la pared exterior y el alféizar permanecen quietos. Su mesa se fue alejando despacio del puerto y del bolso de la abuela."
    }
  },
  {
    "id": "r050",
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
    },
    "de": {
      "title": "Dreimal im Netz",
      "story": [
        "Im Finale schießt die Mannschaft von Mees den Ball dreimal ins Netz.",
        "Die andere Mannschaft schafft das nur einmal.",
        "Trotzdem verliert die Mannschaft von Mees mit 1:3.",
        "Es gab kein Elfmeterschießen, und der Schiedsrichter erkannte jedes Tor an.",
        "Ihr eigener Torwart hatte an diesem Nachmittag mehr zu tun als je zuvor."
      ],
      "question": "Wie kann die Mannschaft von Mees verlieren?",
      "options": [
        "Zwei Tore wurden später aberkannt",
        "Sie verloren im Elfmeterschießen",
        "Zweimal schossen sie ins eigene Tor",
        "Der Gegner traf noch in der Verlängerung"
      ],
      "answer": 2,
      "explain": "Lies genau: Es steht nicht da, in welches Netz der Ball ging. Die Mannschaft von Mees traf einmal ins gegnerische Tor und zweimal ins eigene – zusammen mit dem einen Gegentor ergibt das 1:3."
    },
    "fr": {
      "title": "Trois dans les filets",
      "story": [
        "En finale, l’équipe de Mees envoie le ballon trois fois au fond des filets.",
        "L’équipe adverse ne le fait qu’une seule fois.",
        "Pourtant, l’équipe de Mees perd 1 à 3.",
        "Il n’y a pas eu de tirs au but et l’arbitre a validé chaque but.",
        "Leur propre gardien a été plus occupé que jamais cet après-midi-là."
      ],
      "question": "Comment l’équipe de Mees peut-elle perdre ?",
      "options": [
        "Deux buts ont été annulés après coup",
        "Ils ont perdu aux tirs au but",
        "Ils ont marqué deux fois contre leur camp",
        "L’adversaire a encore marqué en prolongation"
      ],
      "answer": 2,
      "explain": "Lisez bien : il n’est jamais précisé dans quels filets. L’équipe de Mees a marqué une fois dans le but adverse et deux fois contre son camp, ce qui, avec le but de l’adversaire, fait 1 à 3."
    },
    "es": {
      "title": "Tres en la red",
      "story": [
        "En la final, el equipo de Mees mete el balón en la red tres veces.",
        "El otro equipo solo lo hace una vez.",
        "Aun así, el equipo de Mees pierde 1-3.",
        "No hubo penaltis y el árbitro dio por válido cada gol.",
        "Su propio portero tuvo más trabajo aquella tarde que nunca."
      ],
      "question": "¿Cómo puede perder el equipo de Mees?",
      "options": [
        "Dos goles fueron anulados después",
        "Perdieron en los penaltis",
        "Dos veces marcaron en su propia portería",
        "El otro equipo marcó otra vez en la prórroga"
      ],
      "answer": 2,
      "explain": "Lee bien: nunca dice en qué red. El equipo de Mees marcó una vez en la portería rival y dos en la suya, que sumadas al gol del rival dan el 1-3."
    }
  },
  {
    "id": "r051",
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
    },
    "de": {
      "title": "Die verschobene Maus",
      "story": [
        "Papa bemerkt, dass jemand heimlich an seinem Computer gespielt hat: Ein Spiel ist noch offen.",
        "Sven, der ständig wegen des Computers quengelt, schießt und schreibt mit rechts und sagt, er habe Fußball gespielt.",
        "Am Tisch sitzt Lot immer links von Ward, damit ihre Ellbogen nicht aneinanderstoßen.",
        "Ward sagt, er habe den ganzen Nachmittag in seinem Zimmer mit Lego gebaut.",
        "Die Maus liegt jetzt links neben der Tastatur, obwohl Papa sie immer rechts hinlegt."
      ],
      "question": "Wer hat an Papas Computer gespielt?",
      "options": [
        "Lot, die neben Ward sitzt",
        "Sven, der immer wegen des Computers quengelt",
        "Ward, der mit Lego gebaut hat",
        "Sven und Ward zusammen"
      ],
      "answer": 0,
      "explain": "Die Maus liegt links, also spielte ein Linkshänder, während Sven alles mit rechts macht. Lot sitzt links von Ward, damit die Ellbogen nicht aneinanderstoßen – das klappt nur, wenn sie Linkshänderin ist und Ward Rechtshänder."
    },
    "fr": {
      "title": "La souris déplacée",
      "story": [
        "Papa remarque que quelqu’un a joué en cachette sur son ordinateur : un jeu est encore ouvert.",
        "Sven, qui réclame toujours l’ordinateur, tire du pied droit, écrit de la main droite et dit qu’il jouait au foot.",
        "À table, Lot s’assoit toujours à gauche de Ward, pour que leurs coudes ne se cognent pas.",
        "Ward dit qu’il a passé tout l’après-midi à construire des Lego dans sa chambre.",
        "La souris se trouve maintenant à gauche du clavier, alors que papa la pose toujours à droite."
      ],
      "question": "Qui a joué sur l’ordinateur de papa ?",
      "options": [
        "Lot, qui s’assoit à côté de Ward",
        "Sven, qui réclame toujours l’ordinateur",
        "Ward, qui construisait des Lego",
        "Sven et Ward ensemble"
      ],
      "answer": 0,
      "explain": "La souris est à gauche, donc le joueur est gaucher, alors que Sven fait tout du côté droit. Lot s’assoit à gauche de Ward pour que leurs coudes ne se cognent pas, ce qui ne marche que si elle est gauchère et Ward droitier."
    },
    "es": {
      "title": "El ratón movido",
      "story": [
        "Papá nota que alguien ha estado jugando a escondidas en su ordenador: todavía hay un juego abierto.",
        "Sven, que siempre da la lata con el ordenador, chuta y escribe con la derecha, y dice que estaba jugando al fútbol.",
        "En la mesa, Lot se sienta siempre a la izquierda de Ward para no chocarse los codos.",
        "Ward dice que se pasó toda la tarde construyendo con Lego en su cuarto.",
        "Ahora el ratón está a la izquierda del teclado, cuando papá lo deja siempre a la derecha."
      ],
      "question": "¿Quién ha estado jugando en el ordenador de papá?",
      "options": [
        "Lot, que se sienta junto a Ward",
        "Sven, que siempre da la lata con el ordenador",
        "Ward, que estuvo jugando con Lego",
        "Sven y Ward juntos"
      ],
      "answer": 0,
      "explain": "El ratón está a la izquierda, así que quien jugó es zurdo, y Sven hace todo con la derecha. Que Lot se siente a la izquierda de Ward sin chocar codos solo funciona si ella es zurda y él diestro."
    }
  },
  {
    "id": "r052",
    "kind": "what",
    "level": 3,
    "key": 3,
    "nl": {
      "title": "Besmettelijk maar onschuldig",
      "story": [
        "Ik ben besmettelijk, maar geen dokter heeft ooit een medicijn tegen mij gezocht.",
        "Ik spring van het ene gezicht naar het andere, dwars door een stille kamer.",
        "Ik zet je mond wijd open, maar er komt geen woord uit.",
        "Ik kom het liefst op bezoek als je moe bent of je verveelt."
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
        "I like to visit most when you're tired or bored."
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
    },
    "de": {
      "title": "Ansteckend, aber harmlos",
      "story": [
        "Ich bin ansteckend, aber noch kein Arzt hat je ein Medikament gegen mich gesucht.",
        "Ich springe von einem Gesicht zum nächsten, quer durch einen stillen Raum.",
        "Ich reiße dir den Mund weit auf, aber kein einziges Wort kommt heraus.",
        "Am liebsten komme ich zu Besuch, wenn du müde bist oder dich langweilst."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Gähnen",
        "Ein Lachanfall",
        "Ein Lächeln",
        "Ein Niesen"
      ],
      "answer": 0,
      "explain": "Auch ein Lachanfall und ein Lächeln sind ansteckend und springen von Gesicht zu Gesicht, aber bei Müdigkeit oder Langeweile kommt vor allem das Gähnen. Gut möglich, dass du gerade selbst eins spürst."
    },
    "fr": {
      "title": "Contagieux mais inoffensif",
      "story": [
        "Je suis contagieux, mais aucun médecin n’a jamais cherché de remède contre moi.",
        "Je saute d’un visage à l’autre, d’un bout à l’autre d’une pièce silencieuse.",
        "Je vous fais ouvrir grand la bouche, sans qu’aucun mot n’en sorte.",
        "Je préfère vous rendre visite quand vous êtes fatigué ou que vous vous ennuyez."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Un bâillement",
        "Un fou rire",
        "Un sourire",
        "Un éternuement"
      ],
      "answer": 0,
      "explain": "Un fou rire et un sourire sont aussi contagieux et sautent d’un visage à l’autre, mais seul un bâillement survient surtout quand on est fatigué ou qu’on s’ennuie. Vous en sentez probablement déjà venir un."
    },
    "es": {
      "title": "Contagio inofensivo",
      "story": [
        "Me contagio con facilidad, pero ningún médico ha buscado nunca una medicina contra mí.",
        "Salto de una cara a otra, atravesando una habitación en silencio.",
        "Te abro la boca de par en par, pero no sale ni una palabra.",
        "Me gusta aparecer sobre todo cuando sientes cansancio o te aburres."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Un bostezo",
        "Un ataque de risa",
        "Una sonrisa",
        "Un estornudo"
      ],
      "answer": 0,
      "explain": "Un ataque de risa y una sonrisa también se contagian de cara en cara, pero lo que más aparece con el cansancio o el aburrimiento es un bostezo. Seguro que ya notas uno asomando."
    }
  },
  {
    "id": "r053",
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
    },
    "de": {
      "title": "Gestoppt ohne zu bremsen",
      "story": [
        "Am Dienstagnachmittag fährt der achtzehnjährige Sem durch das ruhige Dorf, mit Karin neben sich auf dem Beifahrersitz.",
        "Kurz vor einem Zebrastreifen hüpft plötzlich ein Fußball auf die Straße, und Sem erstarrt vor Schreck.",
        "Sein rechter Fuß bleibt starr auf dem Gaspedal, und beide Hände krallen sich fest ans Lenkrad.",
        "Niemand fasst die Handbremse an, und der alte Kleinwagen hat keine automatischen Bremssensoren.",
        "Trotzdem hält das Auto sanft vor den weißen Streifen, und Karin blickt in den kleinen Zusatzspiegel über ihrer Sonnenblende."
      ],
      "question": "Wie konnte das Auto trotzdem rechtzeitig vor dem Zebrastreifen anhalten?",
      "options": [
        "Die Straße ging dort steil bergauf",
        "Karin legte den Rückwärtsgang ein",
        "Karin bremste mit den Fahrlehrerpedalen",
        "Sem ging vom Gas und ließ den Wagen ausrollen"
      ],
      "answer": 2,
      "explain": "Der achtzehnjährige Sem hatte Fahrstunde bei Karin. Ihr kleiner Zusatzspiegel auf der Beifahrerseite verrät das Fahrschulauto mit doppelten Pedalen."
    },
    "fr": {
      "title": "Arrêté sans freiner",
      "story": [
        "Mardi après-midi, Sem, dix-huit ans, traverse le village tranquille au volant, Karin assise sur le siège passager à côté de lui.",
        "Juste avant un passage piéton, un ballon de foot rebondit soudain sur la chaussée et Sem se fige de stupeur.",
        "Son pied droit reste crispé sur l’accélérateur et ses deux mains restent cramponnées au volant.",
        "Aucun des deux ne touche au frein à main, et la vieille voiture n’a pas de freinage automatique.",
        "Pourtant, la voiture s’arrête en douceur avant les bandes blanches, et Karin jette un œil au petit rétroviseur supplémentaire au-dessus de son pare-soleil."
      ],
      "question": "Comment la voiture a-t-elle pu s’arrêter avant le passage piéton ?",
      "options": [
        "La route montait très raide à cet endroit",
        "Karin a enclenché la marche arrière",
        "Karin a freiné grâce aux doubles commandes",
        "Sem a lâché l’accélérateur et ralenti en douceur"
      ],
      "answer": 2,
      "explain": "Sem, âgé de dix-huit ans, prenait une leçon de conduite avec Karin. Le rétroviseur supplémentaire côté passager révèle la voiture d’auto-école équipée de doubles commandes."
    },
    "es": {
      "title": "Detenido sin frenar",
      "story": [
        "El martes por la tarde, Sem, de dieciocho años, conduce por el tranquilo pueblo con Karin en el asiento del copiloto.",
        "Justo antes de un paso de cebra, un balón suelto rebota de repente en la calzada y Sem se queda helado del susto.",
        "Su pie derecho sigue inmóvil sobre el acelerador y sus dos manos permanecen aferradas con fuerza al volante.",
        "Ninguno toca el freno de mano y el viejo coche no tiene sensores de frenado automático.",
        "Aun así, el coche se detiene con suavidad ante las rayas blancas, y Karin mira el espejito extra sobre su parasol."
      ],
      "question": "¿Cómo logró el coche detenerse a tiempo ante el paso de cebra?",
      "options": [
        "La carretera subía muy empinada ahí",
        "Karin metió la marcha atrás",
        "Karin frenó con los pedales de autoescuela",
        "Sem soltó el acelerador y dejó rodar el coche"
      ],
      "answer": 2,
      "explain": "Sem, de dieciocho años, estaba dando una clase práctica de conducir con Karin. El espejito extra en el lado del copiloto delata el coche de autoescuela con doble juego de pedales."
    }
  },
  {
    "id": "r054",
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
    },
    "de": {
      "title": "Verspätung",
      "story": [
        "Ruben will mit dem Zug um halb elf zu Oma fahren.",
        "Alle halbe Stunde fährt ein Zug, und Ruben steht schon um zehn nach zehn am Bahnsteig.",
        "Der Zug, in den er einsteigt, hat eine Viertelstunde Verspätung.",
        "Trotzdem steigt er an Omas Bahnhof eine Viertelstunde früher aus als geplant.",
        "Er ist nicht umgestiegen, und der Zug fuhr nicht schneller als sonst."
      ],
      "question": "Wie kommt Ruben durch einen verspäteten Zug sogar früher an?",
      "options": [
        "Er stieg in den Zehn-Uhr-Zug ein",
        "Der Zug holte die Verspätung unterwegs auf",
        "Der Zug um halb elf startete zu früh",
        "Er stieg eine Station zu früh aus"
      ],
      "answer": 0,
      "explain": "Lies genau: Der Zug, in den er einsteigt, ist nicht der um halb elf, sondern der Zehn-Uhr-Zug mit einer Viertelstunde Verspätung. Weil er um Viertel nach zehn abfährt, kommt Ruben früher an."
    },
    "fr": {
      "title": "En retard",
      "story": [
        "Ruben veut rendre visite à mamie en prenant le train de dix heures trente.",
        "Il y a un train toutes les demi-heures, et Ruben est déjà sur le quai à dix heures dix.",
        "Le train dans lequel il monte a un quart d’heure de retard.",
        "Pourtant, il descend à la gare de mamie un quart d’heure plus tôt que prévu.",
        "Il n’a pas changé de train, et celui-ci n’a pas roulé plus vite que d’habitude."
      ],
      "question": "Comment un train en retard fait-il arriver Ruben en avance ?",
      "options": [
        "Il est monté dans le train de dix heures",
        "Le train a rattrapé son retard en route",
        "Celui de dix heures trente est parti trop tôt",
        "Il est descendu une gare trop tôt"
      ],
      "answer": 0,
      "explain": "Lisez bien : il ne monte pas dans le train de dix heures trente, mais dans celui de dix heures, qui part à dix heures quinze à cause de son retard. Ce retard fait donc arriver Ruben en avance."
    },
    "es": {
      "title": "Con retraso",
      "story": [
        "Ruben quiere ir a visitar a su abuela en el tren de las diez y media.",
        "Pasa un tren cada media hora, y Ruben ya está en el andén a las diez y diez.",
        "El tren al que se sube lleva un cuarto de hora de retraso.",
        "Aun así, se baja en la estación de la abuela un cuarto de hora antes de lo previsto.",
        "No hizo transbordo y el tren no fue más rápido de lo habitual."
      ],
      "question": "¿Cómo hace un tren retrasado que Ruben llegue antes?",
      "options": [
        "Se subió al tren de las diez",
        "El tren recuperó el retraso por el camino",
        "El tren de las diez y media se adelantó",
        "Se bajó una estación antes"
      ],
      "answer": 0,
      "explain": "Lee bien: el tren al que se sube no es el de las diez y media, sino el de las diez, que al llevar un cuarto de hora de retraso sale a las diez y cuarto. Así llega antes de lo previsto."
    }
  },
  {
    "id": "r055",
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
    },
    "de": {
      "title": "Die Schokokringel",
      "story": [
        "Im Weihnachtsbaum hängen Schokokringel, von den untersten Zweigen bis knapp unter die Spitze.",
        "Am ersten Weihnachtstag entdeckt Mama, dass eine ganze Menge davon weg sind.",
        "Die kleine Jasmijn hat Schokolade auf den Wangen, von ihrem Brot mit Schokocreme.",
        "Ward und Lot schwören, dass sie sie nicht angerührt haben.",
        "Papa schüttelt den Kopf und sagt lachend: „Diese Kinder wieder.“",
        "Alle Kringel ganz unten hängen noch da; nur die obersten Zweige sind leer."
      ],
      "question": "Wer hat die Schokokringel gegessen?",
      "options": [
        "Jasmijn, mit Schokolade auf den Wangen",
        "Ward, der schwört, dass er es nicht war",
        "Lot, die schwört, dass sie es nicht war",
        "Papa, der den Kindern die Schuld gibt"
      ],
      "answer": 3,
      "explain": "Schau, wo die Kringel fehlen: nur ganz oben, während die unteren Zweige noch voll hängen. Ein Kind greift zuerst nach dem, was niedrig hängt – nur ein Erwachsener erreicht die obersten Zweige so leicht."
    },
    "fr": {
      "title": "Les chocolats du sapin",
      "story": [
        "Des chocolats sont suspendus dans le sapin de Noël, des branches les plus basses jusqu’au pied de l’étoile.",
        "Le jour de Noël, maman découvre qu’il en manque un grand nombre.",
        "La petite Jasmijn a du chocolat sur les joues, à cause de sa tartine à la pâte à tartiner.",
        "Ward et Lot jurent qu’ils n’y ont pas touché.",
        "Papa secoue la tête en riant : « Ah, ces enfants, vraiment. »",
        "Tous les chocolats du bas sont encore là ; seules les branches les plus hautes sont vides."
      ],
      "question": "Qui a mangé les chocolats ?",
      "options": [
        "Jasmijn, qui a du chocolat sur les joues",
        "Ward, qui jure que ce n’était pas lui",
        "Lot, qui jure que ce n’était pas elle",
        "Papa, qui accuse les enfants"
      ],
      "answer": 3,
      "explain": "Regardez où les chocolats manquent : uniquement en haut, alors que les branches basses sont encore pleines. Un enfant attrape d’abord ce qui est à sa portée, tandis que seul un adulte atteint si facilement le sommet."
    },
    "es": {
      "title": "Los aros de chocolate",
      "story": [
        "En el árbol de Navidad cuelgan aros de chocolate, desde las ramas más bajas hasta justo debajo de la estrella.",
        "El día de Navidad, mamá descubre que faltan un montón.",
        "La pequeña Jasmijn tiene chocolate en las mejillas por su bocadillo de crema de cacao.",
        "Ward y Lot juran que no los han tocado.",
        "Papá niega con la cabeza y dice riendo: «Estos niños, de verdad».",
        "Todos los aros de abajo siguen ahí; solo están vacías las ramas de arriba."
      ],
      "question": "¿Quién se ha comido los aros de chocolate?",
      "options": [
        "Jasmijn, con chocolate en las mejillas",
        "Ward, que jura que no fue él",
        "Lot, que jura que no fue ella",
        "Papá, que culpa a los niños"
      ],
      "answer": 3,
      "explain": "Fíjate dónde faltan los aros: solo arriba, mientras las ramas bajas siguen llenas. Un niño coge primero lo que cuelga bajo; solo un adulto llega tan fácil a lo alto."
    }
  },
  {
    "id": "r056",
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
    },
    "de": {
      "title": "Alle wollen raus",
      "story": [
        "Hinten wachse ich, und vorne schrumpfe ich.",
        "Alle in mir wollen so schnell wie möglich wieder raus, und doch haben sie sich mir freiwillig angeschlossen.",
        "An einem vollen Tag werde ich so lang, dass mein Ende um die Ecke verschwindet.",
        "Wer versucht, sich in meine Mitte zu drängeln, erntet böse Blicke."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Stau",
        "Eine Warteschlange",
        "Eine Polonaise",
        "Ein Umzug"
      ],
      "answer": 1,
      "explain": "Auch ein Stau wächst hinten, schrumpft vorne, und alle wollen raus, aber niemand fährt freiwillig hinein. In eine Warteschlange stellst du dich selbst – und willst doch so schnell wie möglich wieder heraus."
    },
    "fr": {
      "title": "Chacun veut en sortir",
      "story": [
        "Je m’allonge par l’arrière et je raccourcis par l’avant.",
        "Chacun dans mes rangs veut partir au plus vite, et pourtant tous y entrent de leur plein gré.",
        "Les jours d’affluence, je m’étire tellement que mon extrémité disparaît au coin de la rue.",
        "Quiconque tente de se faufiler en mon milieu s’attire des regards furieux."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Un embouteillage",
        "Une file d’attente",
        "Une chenille",
        "Un défilé"
      ],
      "answer": 1,
      "explain": "Un embouteillage s’allonge aussi par l’arrière et chacun veut en sortir, mais personne n’y entre volontairement. On rejoint une file d’attente par choix, pour ensuite vouloir la quitter au plus vite."
    },
    "es": {
      "title": "Todos quieren salir",
      "story": [
        "Crezco por detrás y me encojo por delante.",
        "Todos los que están en mí quieren salir cuanto antes y, sin embargo, se unieron por voluntad propia.",
        "En un día concurrido me alargo tanto que mi final desaparece al doblar la esquina.",
        "Quien intenta meterse en medio se lleva malas miradas."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Un atasco",
        "Una cola",
        "Una conga",
        "Un desfile"
      ],
      "answer": 1,
      "explain": "Un atasco también crece por detrás y mengua por delante, y todos quieren salir, pero nadie entra en uno por gusto. A una cola te sumas voluntariamente y luego quieres salir cuanto antes."
    }
  },
  {
    "id": "r057",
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
    },
    "de": {
      "title": "Zuerst angeschlagen, trotzdem Silber",
      "story": [
        "Beim Schwimmwettkampf schlug Lotte als Erste an, weit vor den anderen.",
        "Es gab keinen Fehlstart, und die Kampfrichter hatten alles genau gesehen.",
        "Trotzdem bekam sie bei der Siegerehrung Silber und freute sich darüber.",
        "Ganz oben auf dem Treppchen stand ein Mädchen, das Lotte an dem Tag gar nicht im Wasser gesehen hatte."
      ],
      "question": "Wie kann das sein?",
      "options": [
        "Sie bekam Strafpunkte bei ihrer Wende",
        "Ein Mädchen in einem anderen Lauf war schneller",
        "Die Zeitmessung hat ihr Anschlagen verpasst",
        "Die Siegerin hatte einen schöneren Schwimmstil"
      ],
      "answer": 1,
      "explain": "Geschwommen wurde in mehreren Läufen, und am Ende zählte die Zeit. Lotte gewann ihren eigenen Lauf, doch ein Mädchen aus einem anderen Lauf, das sie gar nicht schwimmen sah, war schneller und holte Gold."
    },
    "fr": {
      "title": "Première, mais en argent",
      "story": [
        "Lors de la compétition de natation, Lotte a touché le mur la première, loin devant les autres.",
        "Il n’y a eu aucun faux départ, et les juges avaient tout bien observé.",
        "Pourtant, à la remise des prix, elle a reçu la médaille d’argent, et elle en était ravie.",
        "Sur la plus haute marche se tenait une fille que Lotte n’avait pas vue dans l’eau ce jour-là."
      ],
      "question": "Comment est-ce possible ?",
      "options": [
        "Elle a eu des points de pénalité au virage",
        "Une fille d’une autre série était plus rapide",
        "Le chronomètre a manqué sa touche au mur",
        "La gagnante avait une plus belle nage"
      ],
      "answer": 1,
      "explain": "Les courses se déroulaient par séries et c’était le chronomètre qui décidait du classement. Lotte a remporté sa série, mais une fille d’une autre série, qu’elle n’avait pas vue nager, a été plus rapide et a remporté l’or."
    },
    "es": {
      "title": "Primera, pero de plata",
      "story": [
        "En el campeonato de natación, Lotte fue la primera en tocar la pared, muy por delante del resto.",
        "No hubo salida nula y los jueces lo habían visto todo correctamente.",
        "Aun así, en la entrega de premios recibió la plata, y estaba contenta con ella.",
        "En el escalón más alto había una chica a la que Lotte no había visto en el agua ese día."
      ],
      "question": "¿Cómo es posible?",
      "options": [
        "La penalizaron en el viraje",
        "Una chica de otra serie fue más rápida",
        "El cronómetro no registró su toque",
        "La ganadora nadó con mejor estilo"
      ],
      "answer": 1,
      "explain": "Las pruebas se nadaron por series y contaba el tiempo. Lotte ganó su serie, pero una chica de otra serie, a la que nunca vio nadar, fue más rápida y se llevó el oro."
    }
  },
  {
    "id": "r058",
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
    },
    "de": {
      "title": "Nichts als Häkchen",
      "story": [
        "Für den Geschichtstest legt Frau Vera ein Blatt auf jeden Tisch und sagt: „Alle Fragen zusammen ergeben genau hundert Punkte.“",
        "Luuk hat die ganze Woche fleißig gelernt, schreibt seine Antworten ohne Zögern auf und gibt sein Blatt schon nach einer Viertelstunde zufrieden ab.",
        "Am nächsten Tag sieht er auf der Vorderseite seines Blattes neben wirklich jeder Antwort ein großes grünes Häkchen.",
        "Doch oben steht mit rotem Stift geschrieben: nur fünfzig von hundert Punkten."
      ],
      "question": "Warum bekam Luuk nur fünfzig von hundert Punkten im Test?",
      "options": [
        "Frau Vera hat sich beim Zusammenzählen verrechnet",
        "Er hat die Fragen auf der Rückseite übersehen",
        "Die andere Hälfte war ein mündlicher Teil",
        "Er bekam die Hälfte Abzug für Rechtschreibfehler"
      ],
      "answer": 1,
      "explain": "Achte auf das kleine Wort „Vorderseite“: Alle Fragen standen auf einem Blatt, und er war schon nach einer Viertelstunde fertig. Luuk hat das Blatt nie umgedreht und die Rückseite leer gelassen."
    },
    "fr": {
      "title": "Que des coches vertes",
      "story": [
        "Pour le contrôle d’histoire, madame Vera pose une feuille sur chaque bureau et dit : « L’ensemble des questions vaut cent points. »",
        "Luuk a bien révisé toute la semaine, note ses réponses sans hésiter et rend sa feuille satisfait au bout d’un quart d’heure.",
        "Le lendemain, il voit une grande coche verte à côté de chaque réponse sur le recto de sa feuille.",
        "Pourtant, tout en haut, le stylo rouge n’indique que cinquante points sur cent."
      ],
      "question": "Pourquoi Luuk n’a-t-il obtenu que cinquante points sur cent ?",
      "options": [
        "Madame Vera s’est trompée dans son calcul",
        "Il a manqué les questions au verso",
        "L’autre moitié comptait pour une partie orale",
        "Des fautes d’orthographe lui ont coûté la moitié"
      ],
      "answer": 1,
      "explain": "Remarquez le petit mot « recto » : toutes les questions tenaient sur une seule feuille, et il avait fini en un quart d’heure. Luuk n’a pas retourné la copie et a laissé le verso vide."
    },
    "es": {
      "title": "Todo bien, menos la nota",
      "story": [
        "Para el examen de historia, la profesora Vera deja una hoja en cada pupitre y dice: «Todas las preguntas juntas valen cien puntos».",
        "Luuk estudió mucho toda la semana, escribe sus respuestas sin dudar y entrega feliz su hoja tras solo quince minutos.",
        "Al día siguiente, ve un gran visto verde junto a cada respuesta en la cara delantera de su hoja.",
        "Sin embargo, arriba, en bolígrafo rojo, solo pone cincuenta de cien puntos."
      ],
      "question": "¿Por qué sacó Luuk solo cincuenta de cien puntos en su examen?",
      "options": [
        "La profesora Vera sumó mal sus puntos",
        "No vio las preguntas de la parte trasera",
        "La otra mitad era de una parte oral",
        "Perdió la mitad por faltas de ortografía"
      ],
      "answer": 1,
      "explain": "Fíjate en «cara delantera»: todas las preguntas estaban en una sola hoja y acabó en solo quince minutos. Luuk no le dio la vuelta al papel y dejó la parte trasera en blanco."
    }
  },
  {
    "id": "r059",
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
    },
    "de": {
      "title": "Die trockene Stelle",
      "story": [
        "Oma ist zu Besuch und macht um zwei Uhr ein Nickerchen; der Gartentisch ist da noch leer.",
        "Um fünf steht ein klatschnasses Geschenk ohne Karte auf dem Tisch, denn seit drei Uhr regnet es.",
        "Als Oma es hochhebt, ist der Tisch darunter knochentrocken.",
        "Papa und Mama arbeiten den ganzen Tag, und Isa kommt um zwei Uhr aus der Schule.",
        "Bram ist von eins bis vier beim Fußball, und Noah, der immer Geschenke für Oma einpackt, kommt um halb vier nach Hause."
      ],
      "question": "Wer hat das Geschenk hingestellt?",
      "options": [
        "Noah, der immer Geschenke einpackt",
        "Bram, der beim Fußball war",
        "Isa, die aus der Schule kam",
        "Noah und Bram zusammen"
      ],
      "answer": 2,
      "explain": "Unter dem Geschenk ist der Tisch trocken, also stand es schon dort, bevor um drei der Regen begann. Zwischen zwei und drei war nur Isa zu Hause, während Noah und Bram erst im Regen kamen."
    },
    "fr": {
      "title": "La zone sèche",
      "story": [
        "Mamie séjourne dans la famille et va faire la sieste à quatorze heures ; la table de jardin est encore vide.",
        "À dix-sept heures, un cadeau sans carte trône sur cette table, trempé, car il pleut depuis quinze heures.",
        "Quand mamie le soulève, la table en dessous est complètement sèche.",
        "Papa et maman travaillent toute la journée, et Isa rentre de l’école à quatorze heures.",
        "Bram est au foot de treize à seize heures, et Noah, qui emballe toujours les cadeaux pour mamie, rentre à quinze heures trente."
      ],
      "question": "Qui a déposé le cadeau ?",
      "options": [
        "Noah, qui emballe toujours les cadeaux",
        "Bram, qui était au foot",
        "Isa, qui est rentrée de l’école",
        "Noah et Bram ensemble"
      ],
      "answer": 2,
      "explain": "La table sous le cadeau est sèche, donc il a été posé avant le début de la pluie à quinze heures. Entre quatorze et quinze heures, seule Isa était à la maison, tandis que Noah et Bram sont arrivés sous la pluie."
    },
    "es": {
      "title": "La zona seca",
      "story": [
        "La abuela está pasando unos días con la familia y se echa la siesta a las dos; la mesa del jardín aún está vacía.",
        "A las cinco hay en esa mesa un regalo sin tarjeta, empapado, porque llueve desde las tres.",
        "Cuando la abuela lo levanta, la mesa debajo está completamente seca.",
        "Papá y mamá trabajan todo el día, e Isa llega del colegio a las dos.",
        "Bram tiene fútbol de una a cuatro, y Noah, que siempre envuelve los regalos de la abuela, llega a las tres y media."
      ],
      "question": "¿Quién dejó el regalo?",
      "options": [
        "Noah, que siempre envuelve regalos",
        "Bram, que estaba en fútbol",
        "Isa, que volvió del colegio",
        "Noah y Bram juntos"
      ],
      "answer": 2,
      "explain": "La mesa bajo el regalo está seca, así que estaba allí antes de que empezara a llover a las tres. Entre las dos y las tres solo estaba Isa en casa, pues Noah y Bram llegaron cuando ya llovía."
    }
  },
  {
    "id": "r060",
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
    },
    "de": {
      "title": "Ein grüner Schläfer",
      "story": [
        "Ich bin lang und grün und schlafe den ganzen Winter zusammengerollt in einer dunklen Ecke.",
        "Im Sommer liege ich im Gras, und Kinder kreischen, wenn ich sie anspucke.",
        "Ich fresse nie etwas, aber ich trinke erst, wenn jemand den Hahn aufdreht.",
        "Stellst du dich auf meinen Körper, werde ich sofort still."
      ],
      "question": "Was bin ich?",
      "options": [
        "Eine Ringelnatter",
        "Eine Wasserpistole",
        "Ein Rasensprenger",
        "Ein Gartenschlauch"
      ],
      "answer": 3,
      "explain": "Die Geschichte lässt dich an ein Tier denken: lang, im Winter zusammengerollt, im Gras – doch kein Tier trinkt erst, wenn jemand den Hahn aufdreht. Gemeint ist ein Gartenschlauch, und das Spucken ist der Wasserstrahl."
    },
    "fr": {
      "title": "Un dormeur vert",
      "story": [
        "Je suis long et vert, et je dors tout l’hiver enroulé dans un coin sombre.",
        "L’été, je m’allonge dans l’herbe, et les enfants crient quand je leur crache dessus.",
        "Je ne mange jamais, mais je ne bois que lorsqu’on ouvre le robinet.",
        "Marchez sur mon corps et je me tais aussitôt."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Un serpent",
        "Un pistolet à eau",
        "Un arroseur",
        "Un tuyau d’arrosage"
      ],
      "answer": 3,
      "explain": "Le récit fait penser à un animal : long, enroulé l’hiver, étendu dans l’herbe. Mais aucun animal ne boit seulement quand on ouvre un robinet : c’est un tuyau d’arrosage, et le crachat est le jet d’eau."
    },
    "es": {
      "title": "Largo sueño verde",
      "story": [
        "Tengo el cuerpo largo y verde, y duermo todo el invierno en espiral en un rincón oscuro.",
        "En verano me tumbo en la hierba y los niños gritan cuando les escupo.",
        "Nunca como nada y solo bebo cuando alguien abre el grifo.",
        "Si pisas mi cuerpo, guardo silencio al instante."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Una culebra",
        "Una pistola de agua",
        "Un aspersor",
        "Una manguera de jardín"
      ],
      "answer": 3,
      "explain": "La historia te hace imaginar un animal largo que hiberna en espiral y descansa en la hierba, pero ningún animal bebe solo al abrir el grifo. Es una manguera de jardín, y el escupitajo es el chorro de agua."
    }
  },
  {
    "id": "r061",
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
    },
    "de": {
      "title": "Drei oder neun Uhr",
      "story": [
        "Daan und seine Schwester Roos schauen im selben Moment auf dieselbe Uhr im Badezimmer.",
        "Die Uhr hat keine Zahlen, nur Striche und zwei Zeiger.",
        "Roos sagt, es ist neun Uhr, Daan sagt drei Uhr, und beide lesen richtig ab.",
        "Daan steht mit dem Rücken zur Uhr, eine Zahnbürste im Mund."
      ],
      "question": "Wie kann das sein?",
      "options": [
        "Daan sieht die Uhr im Spiegel",
        "Einer von beiden steht auf dem Kopf",
        "Die Uhr hat auf beiden Seiten ein Zifferblatt",
        "Daan kann die Uhr noch nicht lesen"
      ],
      "answer": 0,
      "explain": "Daan steht mit dem Rücken zur Uhr und sieht sie beim Zähneputzen im Badezimmerspiegel. Im Spiegel zeigt der Zeiger bei neun Uhr genau dorthin, wo eigentlich drei Uhr ist – also lesen beide richtig ab."
    },
    "fr": {
      "title": "Trois ou neuf heures",
      "story": [
        "Daan et sa sœur Roos regardent la même horloge dans la salle de bain au même instant.",
        "L’horloge n’a pas de chiffres, seulement des traits et deux aiguilles.",
        "Roos dit qu’il est neuf heures, Daan dit trois heures, et tous deux lisent juste.",
        "Daan tourne le dos à l’horloge, une brosse à dents dans la bouche."
      ],
      "question": "Comment est-ce possible ?",
      "options": [
        "Daan voit l’horloge dans le miroir",
        "L’un des deux a la tête en bas",
        "L’horloge a un cadran de chaque côté",
        "Daan ne sait pas encore lire l’heure"
      ],
      "answer": 0,
      "explain": "Daan tourne le dos à l’horloge et l’observe dans le miroir en se brossant les dents. Dans un miroir, neuf heures se retrouve exactement à la place de trois heures, donc tous deux lisent juste."
    },
    "es": {
      "title": "Tres o nueve",
      "story": [
        "Daan y su hermana Roos miran el mismo reloj del baño en el mismo instante.",
        "El reloj no tiene números, solo rayitas y dos manecillas.",
        "Roos dice que son las nueve, Daan dice que son las tres, y ambos leen bien la hora.",
        "Daan está de espaldas al reloj, con un cepillo de dientes en la boca."
      ],
      "question": "¿Cómo es posible?",
      "options": [
        "Daan ve el reloj en el espejo",
        "Uno de los dos está boca abajo",
        "El reloj tiene esfera por ambos lados",
        "Daan todavía no sabe leer la hora"
      ],
      "answer": 0,
      "explain": "Daan está de espaldas al reloj y lo ve en el espejo del baño mientras se cepilla los dientes. En un espejo, las nueve aparecen justo donde van las tres, así que ambos leen bien la hora."
    }
  },
  {
    "id": "r062",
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
    },
    "de": {
      "title": "Ein dickes Buch",
      "story": [
        "Gestern Abend hat Iris ein dickes Buch mit dreihundert Seiten zu Ende gelesen.",
        "Sie fing um neun Uhr an, und um Viertel nach neun lag das Buch zugeklappt auf ihrem Nachttisch.",
        "Iris liest nicht schnell und überspringt niemals etwas.",
        "Es sind keine Bilder darin, nur Text."
      ],
      "question": "Wie hat Iris das in einer Viertelstunde geschafft?",
      "options": [
        "Sie hat heimlich große Teile übersprungen",
        "Die Buchstaben waren sehr groß gedruckt",
        "Sie hat schnell bis zum Ende vorgeblättert",
        "Sie hatte den Rest schon vorher gelesen"
      ],
      "answer": 3,
      "explain": "Lies genau: Iris hat das Buch zu Ende gelesen, nicht an einem einzigen Abend komplett durchgelesen. Den größten Teil kannte sie schon und hatte nur noch die letzten Seiten übrig – das klappt in einer Viertelstunde."
    },
    "fr": {
      "title": "Un gros livre",
      "story": [
        "Hier soir, Iris a fini un gros livre de trois cents pages.",
        "Elle a commencé à neuf heures, et à neuf heures et quart, le livre reposait fermé sur sa table de chevet.",
        "Iris ne lit pas vite et ne saute jamais une ligne.",
        "Il n’y a aucune image dedans, uniquement du texte."
      ],
      "question": "Comment Iris a-t-elle pu le finir en un quart d’heure ?",
      "options": [
        "Elle a sauté de gros passages en cachette",
        "Les lettres étaient imprimées très grand",
        "Elle a vite feuilleté jusqu’à la fin",
        "Elle avait déjà lu le reste avant"
      ],
      "answer": 3,
      "explain": "Lisez bien : Iris a fini le livre, elle ne l’a pas lu en entier ce soir-là. Elle en avait déjà lu l’essentiel avant et n’avait plus que les dernières pages, ce qui se fait aisément en un quart d’heure."
    },
    "es": {
      "title": "Un libro grueso",
      "story": [
        "Anoche Iris terminó un libro grueso de trescientas páginas.",
        "Empezó a las nueve y a las nueve y cuarto el libro ya estaba cerrado en su mesilla.",
        "Iris no lee deprisa y nunca se salta nada.",
        "No tiene dibujos, solo texto."
      ],
      "question": "¿Cómo lo consiguió Iris en un cuarto de hora?",
      "options": [
        "Se saltó trozos grandes a escondidas",
        "Las letras estaban impresas muy grandes",
        "Pasó rápido las páginas hasta el final",
        "Ya había leído el resto antes"
      ],
      "answer": 3,
      "explain": "Lee bien: Iris terminó el libro, no lo leyó entero en una sola noche. Ya había leído la mayor parte antes y solo le quedaban las últimas páginas, algo fácil en un cuarto de hora."
    }
  },
  {
    "id": "r063",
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
    },
    "de": {
      "title": "Die Türklingel",
      "story": [
        "Frau Bakker tritt auf die Straße, wo drei Nachbarskinder auf dem Gehweg sitzen.",
        "„Heute Nachmittag hat jemand bei mir geklingelt und ist weggerannt“, sagt sie streng.",
        "Siem ist noch außer Atem und erzählt, er sei gerade mit dem Fahrrad um den Block gefahren.",
        "Fien kichert und sagt, heute bringe sie einfach alles zum Lachen.",
        "Jelle sagt ruhig: „Ich war es nicht, Frau Bakker, um drei Uhr saß ich längst zu Hause am Tisch.“"
      ],
      "question": "Wer hat geklingelt und ist weggerannt?",
      "options": [
        "Siem, der noch außer Atem ist",
        "Jelle, der längst zu Hause war",
        "Fien, die ständig kichert",
        "Ein Paketbote, der nicht warten wollte"
      ],
      "answer": 1,
      "explain": "Frau Bakker sagte nur „heute Nachmittag“, ohne eine Uhrzeit zu nennen, doch Jelle liefert sofort ein Alibi für genau drei Uhr. Diesen Zeitpunkt kann nur kennen, wer selbst geklingelt hat."
    },
    "fr": {
      "title": "La sonnette",
      "story": [
        "Madame Bakker sort dans la rue, où trois enfants du quartier sont assis sur le trottoir.",
        "« Cet après-midi, quelqu’un a sonné chez moi avant de s’enfuir », dit-elle d’un ton sévère.",
        "Siem est encore essoufflé et explique qu’il vient de faire un tour du pâté de maisons à vélo.",
        "Fien glousse et dit que tout la fait rire aujourd’hui.",
        "Jelle répond calmement : « Ce n’est pas moi, madame Bakker, à trois heures j’étais déjà à table chez moi. »"
      ],
      "question": "Qui a sonné avant de s’enfuir ?",
      "options": [
        "Siem, qui est encore essoufflé",
        "Jelle, qui était déjà chez lui",
        "Fien, qui n’arrête pas de glousser",
        "Un livreur qui n’a pas attendu"
      ],
      "answer": 1,
      "explain": "Madame Bakker a seulement parlé de « cet après-midi », sans donner d’heure. Pourtant, Jelle fournit aussitôt un alibi pour trois heures précises, un horaire que seul le coupable pouvait connaître."
    },
    "es": {
      "title": "El timbre",
      "story": [
        "La señora Bakker sale a la calle, donde tres niños del vecindario están sentados en la acera.",
        "«Esta tarde alguien llamó a mi timbre y salió corriendo», dice con gesto severo.",
        "Siem todavía resopla sin aliento y dice que acaba de dar una vuelta en bici a la manzana.",
        "Fien se ríe por lo bajo y dice que hoy todo le da risa.",
        "Jelle dice con calma: «Yo no fui, señora Bakker, a las tres ya estaba en casa sentado a la mesa»."
      ],
      "question": "¿Quién llamó al timbre y salió corriendo?",
      "options": [
        "Siem, que todavía está sin aliento",
        "Jelle, que ya estaba en casa",
        "Fien, que no deja de reírse",
        "Un repartidor que no quiso esperar"
      ],
      "answer": 1,
      "explain": "La señora Bakker solo dijo «esta tarde», sin mencionar la hora, pero Jelle da enseguida una coartada para las tres en punto. Solo quien llamó al timbre podía saber la hora."
    }
  },
  {
    "id": "r064",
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
    },
    "de": {
      "title": "Kurz ein Vogel",
      "story": [
        "Für einen kurzen Moment mache ich dich zu einem gerupften Vogel.",
        "Ein kalter Wind kann mich bringen, aber eine Gruselgeschichte genauso.",
        "Ich stelle alle feinen Härchen auf deinem Arm auf, ohne sie zu berühren.",
        "Nach ein paar Sekunden bin ich wieder weg, und deine Haut ist wieder glatt."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Schauder",
        "Ein Erröten",
        "Gänsehaut",
        "Statische Elektrizität"
      ],
      "answer": 2,
      "explain": "Auch ein Schauder kommt von Kälte oder einer Gruselgeschichte, doch der gerupfte Vogel ist der Schlüssel: Für einen Moment ähnelt deine Haut einer gerupften Gans, mit lauter aufgestellten Härchen – eben Gänsehaut."
    },
    "fr": {
      "title": "Oiseau pour un instant",
      "story": [
        "L’espace d’un instant, je vous transforme en oiseau plumé.",
        "Un vent glacial peut me déclencher, tout comme une histoire effrayante.",
        "Je dresse tous les petits poils sur vos bras sans même les toucher.",
        "Au bout de quelques secondes, je disparais et votre peau redevient toute lisse."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Un frisson",
        "Une rougeur",
        "La chair de poule",
        "L’électricité statique"
      ],
      "answer": 2,
      "explain": "Un frisson vient aussi du froid ou d’une histoire effrayante, mais l’oiseau plumé est la clé. Votre peau ressemble soudain à celle d’une poule plumée, tous poils dressés : c’est la chair de poule."
    },
    "es": {
      "title": "Ave por un instante",
      "story": [
        "Por un instante te convierto en un ave desplumada.",
        "Me puede traer un viento frío, pero también una historia de miedo.",
        "Pongo de punta todos los pelitos de tu brazo sin tocarlos.",
        "Al cabo de unos segundos desaparezco y tu piel vuelve a quedar lisa."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Un escalofrío",
        "Un sonrojo",
        "La piel de gallina",
        "La electricidad estática"
      ],
      "answer": 2,
      "explain": "Un escalofrío también llega con el frío o una historia de miedo, pero el ave desplumada es la clave: por un momento tu piel parece la de una gallina desplumada, con el vello erizado. Es la piel de gallina."
    }
  },
  {
    "id": "r065",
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
    },
    "de": {
      "title": "Ein sauberes Auto",
      "story": [
        "Letzte Nacht hat es in Fleurs Straße geschneit, von fünf bis sieben Uhr.",
        "Um acht Uhr waren alle Autos weiß, außer dem von Fleurs Eltern.",
        "Niemand hatte es abgefegt, und es parkte einfach draußen am Straßenrand.",
        "Papa gähnte beim Frühstück und sagte, Opas Flugzeug sei um sieben Uhr pünktlich gestartet."
      ],
      "question": "Wie kann das sein?",
      "options": [
        "Das Auto stand unter einem großen Baum",
        "Der Wind hatte den Schnee weggeweht",
        "Das Auto war weg, als es schneite",
        "Das Auto hat ein beheiztes Dach"
      ],
      "answer": 2,
      "explain": "Papa brachte Opa frühmorgens zum Flughafen und war unterwegs, solange es schneite. Als er nach sieben Uhr zurückkam, hatte es schon aufgehört, sodass sein Auto als einziges sauber blieb."
    },
    "fr": {
      "title": "Une seule voiture propre",
      "story": [
        "Cette nuit, il a neigé dans la rue de Fleur, de cinq à sept heures.",
        "À huit heures, toutes les voitures étaient blanches, sauf celle des parents de Fleur.",
        "Personne ne l’avait déneigée, et elle était simplement garée dehors le long du trottoir.",
        "Papa a bâillé au petit déjeuner et a dit que l’avion de papi avait décollé pile à l’heure, à sept heures."
      ],
      "question": "Comment est-ce possible ?",
      "options": [
        "La voiture était garée sous un grand arbre",
        "Le vent avait balayé toute la neige",
        "La voiture était partie pendant qu’il neigeait",
        "Cette voiture a un toit chauffant"
      ],
      "answer": 2,
      "explain": "Papa a conduit papi à l’aéroport cette nuit-là et s’est absenté pendant toute la chute de neige. À son retour après sept heures, il avait cessé de neiger, donc sa voiture est la seule restée propre."
    },
    "es": {
      "title": "Un solo coche limpio",
      "story": [
        "De madrugada nevó en la calle de Fleur, desde las cinco hasta las siete.",
        "A las ocho todos los coches estaban blancos, menos el de los padres de Fleur.",
        "Nadie lo había limpiado y estaba aparcado sin más en la calle, junto al bordillo.",
        "Papá bostezó en el desayuno y dijo que el avión del abuelo había salido puntual a las siete."
      ],
      "question": "¿Cómo es posible?",
      "options": [
        "El coche estaba aparcado bajo un gran árbol",
        "El viento se había llevado la nieve",
        "El coche no estaba allí mientras nevaba",
        "Ese coche tiene techo calefactado"
      ],
      "answer": 2,
      "explain": "Papá llevó al abuelo al aeropuerto de madrugada y estuvo fuera todo el tiempo que nevó. Cuando volvió pasadas las siete ya había parado, así que su coche fue el único limpio."
    }
  },
  {
    "id": "r066",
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
    },
    "de": {
      "title": "Nie im Ausland",
      "story": [
        "Thijs ist der Einzige in seiner Familie, der nicht in den Niederlanden geboren wurde.",
        "Sein Vater, seine Mutter und seine große Schwester stammen alle aus Utrecht.",
        "Trotzdem ist Thijs der Einzige von ihnen, der noch nie im Ausland war."
      ],
      "question": "Wie ist das möglich?",
      "options": [
        "Er wurde im Urlaub in Spanien geboren",
        "Er war zu klein, um sich zu erinnern",
        "Er lebt noch in seinem Geburtsland",
        "Seine Eltern verreisen immer ohne ihn"
      ],
      "answer": 2,
      "explain": "Lies genau: Was Ausland ist, hängt davon ab, wo man wohnt. Die Familie lebt in Thijs’ Geburtsland, zum Beispiel in Belgien – für sie sind die Niederlande das Ausland, aus dem Eltern und Schwester stammen."
    },
    "fr": {
      "title": "Jamais à l’étranger",
      "story": [
        "Thijs est le seul de sa famille à ne pas être né aux Pays-Bas.",
        "Son père, sa mère et sa grande sœur viennent tous les trois d’Utrecht.",
        "Pourtant, Thijs est le seul d’entre eux à n’être jamais allé à l’étranger."
      ],
      "question": "Comment est-ce possible ?",
      "options": [
        "Il est né en vacances en Espagne",
        "Il était trop petit pour s’en souvenir",
        "Il vit toujours dans son pays natal",
        "Ses parents voyagent toujours sans lui"
      ],
      "answer": 2,
      "explain": "Lisez bien : l’étranger dépend de l’endroit où l’on vit. La famille habite dans le pays où Thijs est né, par exemple la Belgique, si bien que les Pays-Bas d’où viennent ses parents et sa sœur sont l’étranger pour eux."
    },
    "es": {
      "title": "Nunca en el extranjero",
      "story": [
        "Thijs es el único de su familia que no nació en los Países Bajos.",
        "Su padre, su madre y su hermana mayor son todos de Utrecht.",
        "Sin embargo, Thijs es el único de ellos que nunca ha estado en el extranjero."
      ],
      "question": "¿Cómo es posible?",
      "options": [
        "Nació de vacaciones en España",
        "Era demasiado pequeño para recordarlo",
        "Sigue viviendo donde nació",
        "Sus padres viajan siempre sin él"
      ],
      "answer": 2,
      "explain": "Lee bien: qué es el extranjero depende de dónde vivas. La familia vive en el país donde nació Thijs, por ejemplo Bélgica, así que para ellos el extranjero son los Países Bajos, de donde vienen sus padres y su hermana."
    }
  },
  {
    "id": "r067",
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
    },
    "de": {
      "title": "Die großen Stiefel",
      "story": [
        "Eines Wintermorgens steht plötzlich ein Schneemann im Vorgarten, mit Papas Schal um den Hals.",
        "Fußabdrücke führen zu ihm, genau so groß wie Papas Stiefel, die nass an der Tür stehen.",
        "Papa sagt, er habe ausgeschlafen und den Schal schon seit Tagen vermisst.",
        "Sven, der genauso große Füße hat wie Papa, zuckt mit den Schultern.",
        "Die kleine Pien, noch im Schlafanzug, sagt, ihre eigenen Stiefel seien noch nass von gestern.",
        "Die Fußabdrücke sind riesig, aber die Schritte winzig klein, einer dicht hinter dem anderen."
      ],
      "question": "Wer hat den Schneemann gebaut?",
      "options": [
        "Pien, noch im Schlafanzug",
        "Papa, der sagt, er habe ausgeschlafen",
        "Sven, mit seinen großen Füßen",
        "Papa und Sven zusammen"
      ],
      "answer": 0,
      "explain": "Große Abdrücke, aber winzige Schritte: Jemand mit kurzen Beinen lief in Papas großen Stiefeln, während Sven und Papa große Schritte machen. Pien hatte keine trockenen Stiefel und lieh sich Papas."
    },
    "fr": {
      "title": "Les grandes bottes",
      "story": [
        "Un matin d’hiver, un bonhomme de neige trône soudain devant la maison avec l’écharpe de papa.",
        "Des traces de pas y mènent, exactement de la taille des bottes de papa, posées mouillées près de la porte.",
        "Papa dit qu’il a fait la grasse matinée et qu’il avait perdu cette écharpe depuis des jours.",
        "Sven, qui a les pieds aussi grands que papa, hausse les épaules.",
        "La petite Pien, encore en pyjama, dit que ses propres bottes sont toujours mouillées de la veille.",
        "Les empreintes sont grandes, mais les pas sont minuscules, collés les uns derrière les autres."
      ],
      "question": "Qui a fait le bonhomme de neige ?",
      "options": [
        "Pien, encore en pyjama",
        "Papa, qui dit avoir fait la grasse matinée",
        "Sven, avec ses grands pieds",
        "Papa et Sven ensemble"
      ],
      "answer": 0,
      "explain": "De grandes empreintes mais des pas minuscules : quelqu’un aux jambes courtes a marché dans les bottes de papa. Sven et papa font de grandes enjambées, tandis que Pien n’avait pas de bottes sèches et a emprunté celles de papa."
    },
    "es": {
      "title": "Las botas grandes",
      "story": [
        "Una mañana de invierno aparece de pronto un muñeco de nieve en el jardín delantero, con la bufanda de papá.",
        "Hasta él llegan unas huellas del tamaño exacto de las botas de papá, que están mojadas junto a la puerta.",
        "Papá dice que se quedó durmiendo hasta tarde y que hacía días que había perdido esa bufanda.",
        "Sven, que tiene los pies igual de grandes que papá, se encoge de hombros.",
        "La pequeña Pien, aún en pijama, dice que sus propias botas siguen mojadas de ayer.",
        "Las huellas son grandes, pero los pasos son diminutos, uno pegado al otro."
      ],
      "question": "¿Quién hizo el muñeco de nieve?",
      "options": [
        "Pien, todavía en pijama",
        "Papá, que dice haber dormido hasta tarde",
        "Sven, con sus pies grandes",
        "Papá y Sven juntos"
      ],
      "answer": 0,
      "explain": "Huellas grandes pero pasos diminutos: alguien de piernas cortas caminó con las botas grandes de papá, pues Sven y él dan zancadas largas. Pien no tenía botas secas y tomó prestadas las de papá."
    }
  },
  {
    "id": "r068",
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
    },
    "de": {
      "title": "Viele Hände, nichts greifbar",
      "story": [
        "Hunderte Hände erschaffen mich, doch niemand kann mich festhalten.",
        "Meistens entstehe ich erst, wenn etwas vorbei ist.",
        "Je mehr Menschen da sind, desto lauter klinge ich.",
        "Man kann mich nicht kaufen, doch Künstler verbeugen sich tief vor mir."
      ],
      "question": "Was bin ich?",
      "options": [
        "Applaus",
        "Jubel",
        "Ein Blumenstrauß",
        "Eine La-Ola-Welle"
      ],
      "answer": 0,
      "explain": "Auch Jubel kommt am Ende, wird mit mehr Menschen lauter, und Künstler verbeugen sich dafür – doch gejubelt wird mit dem Mund. Hunderte Hände, die etwas erschaffen, das niemand festhalten kann: Applaus."
    },
    "fr": {
      "title": "Tant de mains vides",
      "story": [
        "Des centaines de mains me font naître, mais personne ne peut me tenir.",
        "En général, j’apparais seulement quand quelque chose se termine.",
        "Plus il y a de monde, plus je résonne fort.",
        "Vous ne pouvez pas m’acheter, mais les artistes s’inclinent bien bas devant moi."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Des applaudissements",
        "Des acclamations",
        "Un bouquet de fleurs",
        "Une ola dans un stade"
      ],
      "answer": 0,
      "explain": "Les acclamations retentissent aussi à la fin, s’amplifient avec la foule et font saluer les artistes, mais on acclame avec la voix. Ce que font naître des centaines de mains sans qu’on puisse le tenir, ce sont des applaudissements."
    },
    "es": {
      "title": "Manos que nada sujetan",
      "story": [
        "Me crean cientos de manos, pero nadie puede sujetarme.",
        "Normalmente nazco solo cuando algo termina.",
        "Cuanta más gente hay, más fuerte sueno.",
        "No puedes comprarme, pero los artistas se inclinan ante mí."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Un aplauso",
        "Una aclamación",
        "Un ramo de flores",
        "Una ola en el estadio"
      ],
      "answer": 0,
      "explain": "Una aclamación también llega al final, suena más fuerte cuanta más gente hay y hace inclinarse a los artistas, pero se hace con la voz. Cientos de manos creando algo que nadie puede sujetar: un aplauso."
    }
  },
  {
    "id": "r069",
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
    },
    "de": {
      "title": "Auf dem Konzertfoto",
      "story": [
        "Am Abend des Schulkonzerts lag Iris erkältet zu Hause im Bett.",
        "Trotzdem war sie am nächsten Morgen in der Zeitung, auf dem Foto zum Artikel über das Konzert.",
        "Auf dem Bild trägt sie ihre neue rote Brille, die sie erst seit einer Woche hat.",
        "Alle Kinder auf dem Foto tragen Alltagskleidung, obwohl sie beim Konzert in Schwarz-Weiß auftreten mussten."
      ],
      "question": "Wie kann das sein?",
      "options": [
        "Die Zeitung nutzte ein Foto vom letzten Jahr",
        "Eine Doppelgängerin stand an ihrem Platz",
        "Sie war über eine große Leinwand zugeschaltet",
        "Das Foto entstand bei einer Probe"
      ],
      "answer": 3,
      "explain": "Das Foto wurde früher in derselben Woche bei einer Probe aufgenommen. Die neue Brille zeigt, dass es aktuell ist, und die Alltagskleidung verrät, dass es nicht das Konzert selbst war."
    },
    "fr": {
      "title": "La photo du concert",
      "story": [
        "Le soir du concert de l’école, Iris était couchée chez elle avec un rhume.",
        "Pourtant, le lendemain matin, elle figurait dans le journal, sur la photo qui accompagnait l’article sur le concert.",
        "Sur ce cliché, elle porte ses nouvelles lunettes rouges, qu’elle n’a que depuis une semaine.",
        "Tous les enfants sur la photo portent des vêtements ordinaires, alors qu’ils devaient être en noir et blanc au concert."
      ],
      "question": "Comment est-ce possible ?",
      "options": [
        "La photo du journal datait de l’an dernier",
        "Un sosie a pris sa place",
        "Elle a participé par écran géant",
        "La photo a été prise lors d’une répétition"
      ],
      "answer": 3,
      "explain": "La photo a été prise lors d’une répétition plus tôt dans la semaine. Les nouvelles lunettes montrent qu’elle est récente, et les vêtements ordinaires prouvent qu’il ne s’agit pas du concert lui-même."
    },
    "es": {
      "title": "La foto del concierto",
      "story": [
        "La noche del concierto del colegio, Iris estaba en casa en la cama con un resfriado.",
        "Sin embargo, a la mañana siguiente salió en el periódico, en la foto del artículo sobre el concierto.",
        "En esa foto lleva sus nuevas gafas rojas, que solo tiene desde hace una semana.",
        "Todos los niños de la foto llevan ropa de diario, cuando en el concierto debían vestir de blanco y negro."
      ],
      "question": "¿Cómo es posible?",
      "options": [
        "El periódico usó una foto del año pasado",
        "Una niña muy parecida ocupó su lugar",
        "Participó a través de una gran pantalla",
        "La foto se hizo en un ensayo"
      ],
      "answer": 3,
      "explain": "La foto se hizo en un ensayo unos días antes del concierto. Las gafas nuevas demuestran que es reciente, y la ropa de diario, que no era el concierto."
    }
  },
  {
    "id": "r070",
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
    },
    "de": {
      "title": "Das Geburtstagsfoto",
      "story": [
        "Auf dem Geburtstagsfoto steht Jesse neben dem einzigen Sohn von Opa Henk.",
        "Jesses Vater hat zwei Brüder.",
        "Jesse selbst hat keine Geschwister.",
        "Opa Henk ist auch auf dem Foto, auf der anderen Seite."
      ],
      "question": "Wer steht neben Jesse?",
      "options": [
        "Sein Vater",
        "Sein Onkel",
        "Opa Henk",
        "Sein Bruder"
      ],
      "answer": 1,
      "explain": "Lies genau: Opa Henk hat nur einen Sohn, aber Jesses Vater hat zwei Brüder. Henk ist also der Vater von Jesses Mutter, und sein einziger Sohn ist der Bruder von Jesses Mutter: Jesses Onkel."
    },
    "fr": {
      "title": "La photo d’anniversaire",
      "story": [
        "Sur la photo d’anniversaire, Jesse pose à côté du fils unique de papi Henk.",
        "Le père de Jesse a deux frères.",
        "Jesse lui-même n’a ni frère ni sœur.",
        "Papi Henk est aussi sur la photo, de l’autre côté."
      ],
      "question": "Qui se tient à côté de Jesse ?",
      "options": [
        "Son père",
        "Son oncle",
        "Papi Henk",
        "Son frère"
      ],
      "answer": 1,
      "explain": "Lisez bien : papi Henk n’a qu’un seul fils, alors que le père de Jesse a deux frères. Henk est donc le père de la mère de Jesse, et son fils unique est le frère de sa mère, c’est-à-dire l’oncle de Jesse."
    },
    "es": {
      "title": "La foto de cumpleaños",
      "story": [
        "En la foto de cumpleaños, Jesse está junto al único hijo varón del abuelo Henk.",
        "El padre de Jesse tiene dos hermanos varones.",
        "El propio Jesse no tiene hermanos ni hermanas.",
        "El abuelo Henk también sale en la foto, al otro lado."
      ],
      "question": "¿Quién está junto a Jesse?",
      "options": [
        "Su padre",
        "Su tío",
        "El abuelo Henk",
        "Su hermano"
      ],
      "answer": 1,
      "explain": "Lee bien: el abuelo Henk solo tiene un hijo varón, pero el padre de Jesse tiene dos hermanos varones. Por tanto, Henk es el padre de la madre de Jesse y su único hijo varón es el hermano de esta: el tío de Jesse."
    }
  },
  {
    "id": "r071",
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
    },
    "de": {
      "title": "Die leere Packung",
      "story": [
        "Mama holt eine Packung Milch aus dem Kühlschrank und merkt, dass jemand sie leer zurückgestellt hat.",
        "Ties trinkt zu jeder Mahlzeit Milch, sagt aber, heute Morgen habe er Tee getrunken.",
        "Tatsächlich steht seine Tasse mit dem Teebeutel noch auf der Arbeitsplatte.",
        "Milan hat einen weißen Schnurrbart und sagt, der komme vom Joghurt; der leere Becher steht neben ihm.",
        "Rosa sagt: „Ich nicht, ich habe gar nichts getrunken, sondern nur wie immer eine Schüssel Cornflakes gegessen.“"
      ],
      "question": "Wer hat die leere Packung zurückgestellt?",
      "options": [
        "Ties, der immer Milch trinkt",
        "Milan, mit seinem weißen Schnurrbart",
        "Ties und Milan zusammen",
        "Rosa, die nichts getrunken hat"
      ],
      "answer": 3,
      "explain": "Rosa denkt, es gehe ums Trinken, aber sie aß eine Schüssel Cornflakes – und darüber gießt man Milch. Sie hat die Milch also aufgebraucht, nur nicht getrunken, während Milans Schnurrbart vom Joghurt kommt."
    },
    "fr": {
      "title": "La brique vide",
      "story": [
        "Maman sort une brique de lait du réfrigérateur et découvre que quelqu’un l’y a remise vide.",
        "Ties boit du lait à chaque repas, mais dit qu’il a pris du thé ce matin.",
        "Effectivement, sa tasse est encore sur le plan de travail avec le sachet de thé dedans.",
        "Milan a une moustache blanche et dit que c’est du yaourt ; le pot vide est à côté de lui.",
        "Rosa dit : « Pas moi, je n’ai rien bu, j’ai juste mangé un bol de céréales, comme d’habitude. »"
      ],
      "question": "Qui a remis la brique vide ?",
      "options": [
        "Ties, qui boit toujours du lait",
        "Milan, avec sa moustache blanche",
        "Ties et Milan ensemble",
        "Rosa, qui n’a rien bu"
      ],
      "answer": 3,
      "explain": "Rosa pense qu’il s’agit de boire, mais elle a mangé un bol de céréales, sur lesquelles on verse du lait. Elle a donc fini le lait sans le boire, tandis que la moustache de Milan vient de son yaourt."
    },
    "es": {
      "title": "El cartón vacío",
      "story": [
        "Mamá saca un cartón de leche de la nevera y descubre que alguien lo ha vuelto a guardar vacío.",
        "Ties bebe leche en todas las comidas, pero dice que esta mañana ha tomado té.",
        "En efecto, su taza sigue en la encimera con la bolsita de té dentro.",
        "Milan tiene un bigote blanco y dice que es de su yogur; el envase vacío está a su lado.",
        "Rosa dice: «Yo no, no he bebido nada, solo he comido un tazón de cereales, como siempre»."
      ],
      "question": "¿Quién volvió a guardar el cartón vacío?",
      "options": [
        "Ties, que siempre bebe leche",
        "Milan, con su bigote blanco",
        "Ties y Milan juntos",
        "Rosa, que no bebió nada"
      ],
      "answer": 3,
      "explain": "Rosa cree que la pregunta va solo de beber, pero se comió un tazón de cereales, a los que se echa leche. Acabó la leche sin beberla, y el bigote de Milan es de su yogur."
    }
  },
  {
    "id": "r072",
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
    },
    "de": {
      "title": "Immer wieder da",
      "story": [
        "Niemand stellt mich her, und doch bin ich jede Woche wieder da.",
        "Ich wachse unter deinem Bett, ohne jemals etwas zu essen.",
        "Ein Sonnenstrahl lässt mich in der Luft tanzen, obwohl du mich sonst nicht siehst.",
        "Ich liebe Orte, an denen niemand nachsieht, wie oben auf dem Schrank."
      ],
      "question": "Was bin ich?",
      "options": [
        "Ein Spinnennetz",
        "Staub",
        "Schimmel",
        "Eine Motte"
      ],
      "answer": 1,
      "explain": "Ein Spinnennetz versteckt sich ebenfalls dort, wo niemand hinschaut, wird aber von einer Spinne gemacht, und eine Motte frisst sehr wohl. Was im Sonnenstrahl tanzt und sonst unsichtbar bleibt: Staub."
    },
    "fr": {
      "title": "Toujours de retour",
      "story": [
        "Personne ne me fabrique, et pourtant je reviens chaque semaine.",
        "Je grandis sous votre lit sans jamais rien manger.",
        "Un rayon de soleil me fait danser dans l’air, alors qu’autrement vous ne me voyez pas.",
        "J’adore les recoins où personne ne regarde, comme le haut de l’armoire."
      ],
      "question": "Qui suis-je ?",
      "options": [
        "Une toile d’araignée",
        "La poussière",
        "La moisissure",
        "Une mite"
      ],
      "answer": 1,
      "explain": "Une toile d’araignée se cache aussi hors de vue, mais une araignée la tisse, et une mite vole au soleil mais se nourrit. Ce qui danse dans un rayon de soleil en restant invisible autrement, c’est la poussière."
    },
    "es": {
      "title": "Siempre de vuelta",
      "story": [
        "Nadie me fabrica y, sin embargo, vuelvo cada semana.",
        "Crezco debajo de tu cama sin comer jamás nada.",
        "Un rayo de sol me hace bailar en el aire, aunque de otro modo no puedes verme.",
        "Me encantan los lugares donde nadie mira, como lo alto del armario."
      ],
      "question": "¿Qué soy?",
      "options": [
        "Una telaraña",
        "El polvo",
        "El moho",
        "Una polilla"
      ],
      "answer": 1,
      "explain": "Una telaraña también se esconde donde nadie mira, pero la hace una araña, y una polilla revolotea al sol pero sí come. Lo que baila en un rayo de sol y, de otro modo, es invisible es el polvo."
    }
  }
];
