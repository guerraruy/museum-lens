import type { Translation as T } from '../i18n';
import { objects } from './objects';

export const questions: T[] = [
  ['How did early microscopes work?', 'Come funzionavano i primi microscopi?', 'Como funcionavam os primeiros microscópios?'],
  ['How did the telegraph send messages?', 'Come inviava messaggi il telegrafo?', 'Como o telégrafo enviava mensagens?'],
  ['How did early calculators work?', 'Come funzionavano le prime calcolatrici?', 'Como funcionavam as primeiras calculadoras?'],
  ['How did sailors find longitude?', 'Come trovavano la longitudine i marinai?', 'Como os navegadores encontravam a longitude?'],
];

export const themes: T[] = [
  ['Mechanical calculators', 'Calcolatrici meccaniche', 'Calculadoras mecânicas'],
  ['Flight and aviation', 'Volo e aviazione', 'Voo e aviação'],
  ['Electric light', 'Luce elettrica', 'Iluminação elétrica'],
];

type Note = { history?: T; mechanism?: T; significance?: T; question?: T };

export const notes: Record<string, Note> = {
  nmah_994345: {
    history: ['London instrument maker James Wilson described this form in 1702. The museum notes that instruments of this type predated his account, although his name became associated with the form.', 'Il costruttore londinese James Wilson descrisse questo tipo nel 1702. Il museo osserva che strumenti simili esistevano già, anche se il suo nome rimase legato a questa forma.', 'O fabricante londrino James Wilson descreveu esse tipo em 1702. O museu observa que instrumentos assim já existiam, embora o nome dele tenha ficado associado ao formato.'],
    question: questions[0],
  },
  nmah_728052: {
    mechanism: ['This compound microscope has a push-pull focus, a square stage and an aperture ring and mirror below the stage.', 'Il microscopio composto ha una messa a fuoco a scorrimento, un tavolino quadrato, un anello di apertura e uno specchio sotto il tavolino.', 'Este microscópio composto tem ajuste de foco por deslizamento, platina quadrada, anel de abertura e espelho sob a platina.'],
    question: questions[0],
  },
  nasm_A19610048000: {
    history: ['The Wright brothers tested three full-size gliders before flight testing their powered aircraft. The museum records their successful powered flights at Kitty Hawk, North Carolina, on December 17, 1903.', 'I fratelli Wright collaudarono tre alianti a grandezza naturale prima di provare l’aereo a motore. Il museo documenta i voli riusciti a Kitty Hawk, in Carolina del Nord, il 17 dicembre 1903.', 'Os irmãos Wright testaram três planadores em escala natural antes dos ensaios com o avião motorizado. O museu registra os voos bem-sucedidos em Kitty Hawk, na Carolina do Norte, em 17 de dezembro de 1903.'],
    significance: ['The brothers used wind-tunnel experiments and test flights to guide design decisions. The museum identifies these methods as foundations of modern aeronautical engineering.', 'I fratelli usarono esperimenti in galleria del vento e prove di volo per orientare le scelte progettuali. Il museo riconosce in questi metodi alcune basi della moderna ingegneria aeronautica.', 'Os irmãos usaram experimentos em túnel de vento e ensaios de voo para orientar decisões de projeto. O museu identifica esses métodos como bases da engenharia aeronáutica moderna.'],
    question: ['What did the Wright brothers fly?', 'Con quale aereo volarono i fratelli Wright?', 'Em que avião os irmãos Wright voaram?'],
  },
  nasm_A19500082000: {
    history: ['The W.1X was an experimental engine used in taxi trials that included brief hops. The museum distinguishes those trials from the official 1941 flight of the aircraft with the W.1 engine.', 'Il W.1X era un motore sperimentale usato nelle prove di rullaggio, con brevi distacchi da terra. Il museo distingue queste prove dal volo ufficiale del 1941 con il motore W.1.', 'O W.1X era um motor experimental usado em testes de táxi com breves saídas do solo. O museu distingue esses testes do voo oficial de 1941 com o motor W.1.'],
  },
  nmah_1096762: {
    history: ['Alfred Vail made this key as an improvement on Samuel Morse’s transmitter. The catalogue says it is believed to come from the first Baltimore–Washington telegraph line, where the system was demonstrated successfully in 1844.', 'Alfred Vail costruì questo tasto per migliorare il trasmettitore di Samuel Morse. La scheda lo attribuisce con cautela alla prima linea Baltimora–Washington, sulla quale il sistema fu dimostrato con successo nel 1844.', 'Alfred Vail construiu esta chave como um aperfeiçoamento do transmissor de Samuel Morse. A ficha a associa, com ressalva, à primeira linha Baltimore–Washington, onde o sistema foi demonstrado com sucesso em 1844.'],
    mechanism: ['The key was part of a system that sent coded electrical signals along a wire. The same system also provided a way to receive and interpret those signals.', 'Il tasto faceva parte di un sistema che inviava segnali elettrici codificati lungo un filo. Il sistema permetteva anche di ricevere e interpretare quei segnali.', 'A chave fazia parte de um sistema que enviava sinais elétricos codificados por um fio. O sistema também permitia receber e interpretar esses sinais.'],
    significance: ['The catalogue marks Morse’s telegraph as the arrival of instant long-distance communication in the United States.', 'La scheda indica il telegrafo di Morse come l’inizio delle comunicazioni istantanee a lunga distanza negli Stati Uniti.', 'A ficha apresenta o telégrafo de Morse como um marco da chegada da comunicação instantânea a longa distância nos Estados Unidos.'],
    question: questions[1],
  },
  nmah_689864: {
    history: ['Bell showed this and several other experimental telephones at the Philadelphia Centennial Exposition in 1876. The museum associates this object with his patent “Improvement in Telegraphy”.', 'Bell presentò questo e altri telefoni sperimentali all’Esposizione del centenario di Filadelfia nel 1876. Il museo associa l’oggetto al suo brevetto «Improvement in Telegraphy».', 'Bell mostrou este e outros telefones experimentais na Exposição do Centenário da Filadélfia em 1876. O museu associa o objeto à sua patente “Improvement in Telegraphy”.'],
    mechanism: ['Sound made a parchment diaphragm vibrate. Its metal plate varied the current in an electromagnet. At the other end of the wire, a receiver’s diaphragm vibrated and recreated the sound.', 'Il suono faceva vibrare una membrana di pergamena. La sua piastra metallica variava la corrente nell’elettromagnete. All’altro capo del filo, la membrana del ricevitore vibrava ricreando il suono.', 'O som fazia vibrar um diafragma de pergaminho. Sua placa metálica variava a corrente em um eletroímã. Na outra ponta do fio, o diafragma do receptor vibrava e recriava o som.'],
    question: ['How did Bell’s telephone transmit sound?', 'Come trasmetteva il suono il telefono di Bell?', 'Como o telefone de Bell transmitia o som?'],
  },
  nmah_855475: {
    history: ['Edison invented the phonograph in 1877. This surviving example is dated 1878. The museum describes an unmarked, hand-driven machine without a speaking horn.', 'Edison inventò il fonografo nel 1877. Questo esemplare è datato 1878. Il museo descrive una macchina priva di marchi, azionata a mano e senza tromba parlante.', 'Edison inventou o fonógrafo em 1877. Este exemplar é de 1878. O museu descreve uma máquina sem marca, acionada à mão e sem corneta para falar.'],
    mechanism: ['A stylus attached to a diaphragm indented foil wrapped around a rotating drum. During playback the stylus traced those indentations and made the diaphragm vibrate again.', 'Una puntina collegata a una membrana incideva la stagnola avvolta su un tamburo rotante. In riproduzione, la puntina seguiva le impronte e faceva vibrare di nuovo la membrana.', 'Uma agulha ligada a um diafragma marcava a folha metálica enrolada em um tambor giratório. Na reprodução, a agulha seguia essas marcas e fazia o diafragma vibrar novamente.'],
    significance: ['The museum describes Edison’s phonograph as the first device able to record sound and play it back.', 'Il museo descrive il fonografo di Edison come il primo apparecchio capace di registrare il suono e riprodurlo.', 'O museu descreve o fonógrafo de Edison como o primeiro aparelho capaz de gravar e reproduzir som.'],
    question: ['How did the phonograph record sound?', 'Come registrava il suono il fonografo?', 'Como o fonógrafo registrava o som?'],
  },
  nmah_1814345: {
    history: ['Jules Duboscq began making spectroscopes after Robert Bunsen and Gustav Kirchhoff’s pioneering observations. This instrument was used at the U.S. Military Academy.', 'Jules Duboscq iniziò a costruire spettroscopi dopo le osservazioni pionieristiche di Robert Bunsen e Gustav Kirchhoff. Questo strumento fu usato all’Accademia militare degli Stati Uniti.', 'Jules Duboscq começou a fabricar espectroscópios após as observações pioneiras de Robert Bunsen e Gustav Kirchhoff. Este instrumento foi usado na Academia Militar dos Estados Unidos.'],
    mechanism: ['Light entered through a slit and a prism spread it into a spectrum. The observer viewed the spectrum through the long arm, while a shorter arm held a linear scale.', 'La luce entrava da una fenditura e un prisma la separava in uno spettro. L’osservatore guardava dal braccio lungo, mentre quello corto conteneva una scala lineare.', 'A luz entrava por uma fenda e um prisma a separava em um espectro. O observador olhava pelo braço longo, enquanto um braço mais curto continha uma escala linear.'],
    question: ['How did a spectroscope separate light?', 'Come separava la luce uno spettroscopio?', 'Como um espectroscópio separava a luz?'],
  },
  nmah_690692: {
    history: ['The museum describes this object as the oldest surviving example of the machine built under Charles Xavier Thomas’s 1820 patents. Later Thomas arithmometers became commercially successful.', 'Il museo lo descrive come il più antico esemplare superstite della macchina costruita secondo i brevetti di Charles Xavier Thomas del 1820. Gli aritmometri di Thomas ebbero poi successo commerciale.', 'O museu o descreve como o mais antigo exemplar sobrevivente da máquina construída sob as patentes de Charles Xavier Thomas, de 1820. Aritmômetros posteriores de Thomas alcançaram sucesso comercial.'],
    mechanism: ['Sliding levers entered digits on brass stepped drums. A movable carriage at the back contained windows for reading the digits on numeral wheels.', 'Le leve scorrevoli impostavano le cifre sui tamburi a gradini in ottone. Il carrello mobile posteriore aveva finestrelle per leggere le cifre sulle ruote numerate.', 'Alavancas deslizantes inseriam dígitos nos tambores escalonados de latão. Um carro móvel na parte de trás tinha janelas para ler os dígitos nas rodas numeradas.'],
    question: questions[2],
  },
  nmah_1127592: {
    mechanism: ['Rotating one disc aligned calendar scales to give the interval between two dates. The other side carried logarithmic scales for calculations involving area, distance, weight and volume.', 'Ruotando un disco si allineavano le scale del calendario per ottenere l’intervallo fra due date. L’altro lato portava scale logaritmiche per calcoli di area, distanza, peso e volume.', 'Girar um disco alinhava as escalas do calendário para indicar o intervalo entre duas datas. O outro lado tinha escalas logarítmicas para cálculos de área, distância, peso e volume.'],
  },
  nmah_690752: {
    history: ['Odhner showed his arithmometer at the 1893 World’s Fair in Chicago. The museum dates this example to the 1890s.', 'Odhner mostrò l’aritmometro all’Esposizione universale di Chicago del 1893. Il museo data questo esemplare agli anni 1890.', 'Odhner apresentou seu aritmômetro na Exposição Universal de Chicago em 1893. O museu situa este exemplar na década de 1890.'],
    mechanism: ['Levers set numbers on the pinwheels. Turning the crank in one direction added or multiplied, and turning it the other way subtracted or divided.', 'Le leve impostavano le cifre sulle ruote mobili. Girando la manovella in un senso si sommava o moltiplicava, nell’altro si sottraeva o divideva.', 'Alavancas ajustavam os números nas rodas de pinos. Girar a manivela em um sentido somava ou multiplicava. No outro, subtraía ou dividia.'],
  },
  nmah_856140: {
    history: ['The catalogue associates the instrument with Boston clockmaker William Cranch Bond and the War of 1812. It records a voyage to Sumatra in 1818 aboard the U.S. Navy vessel Cyrus.', 'La scheda collega lo strumento all’orologiaio di Boston William Cranch Bond e alla guerra del 1812. Registra un viaggio a Sumatra nel 1818 a bordo della nave statunitense Cyrus.', 'A ficha associa o instrumento ao relojoeiro de Boston William Cranch Bond e à Guerra de 1812. Ela registra uma viagem a Sumatra em 1818 a bordo do navio americano Cyrus.'],
    mechanism: ['At sea, mariners could compare local time with the time at a known place. Each hour of difference corresponded to 15 degrees of longitude.', 'In mare si poteva confrontare l’ora locale con quella di un luogo noto. Ogni ora di differenza equivaleva a 15 gradi di longitudine.', 'No mar, navegadores podiam comparar a hora local com a hora de um lugar conhecido. Cada hora de diferença correspondia a 15 graus de longitude.'],
    question: questions[3],
  },
  nmah_1167860: {
    history: ['Henry Ware made this patent model for Ralph Reeder’s “Mariner’s Time Compass”, patented in 1847. The museum reports that the invention did not become a commercial success.', 'Henry Ware costruì questo modello per la «Mariner’s Time Compass» di Ralph Reeder, brevettata nel 1847. Il museo riferisce che l’invenzione non ebbe successo commerciale.', 'Henry Ware fabricou este modelo da “Mariner’s Time Compass” de Ralph Reeder, patenteada em 1847. O museu informa que a invenção não teve sucesso comercial.'],
    mechanism: ['In its day, Scientific American described the instrument as showing the local deviation of the compass needle, the Sun’s altitude and true time.', 'All’epoca Scientific American descrisse lo strumento come capace di mostrare la deviazione locale dell’ago magnetico, l’altezza del Sole e l’ora vera.', 'Na época, a Scientific American descreveu o instrumento como capaz de mostrar a variação local da agulha magnética, a altura do Sol e a hora verdadeira.'],
  },
};

type Stop = { id: string; heading?: T; transition?: T };
export type Exhibition = { id: string; title: T; intro: T; category: string; cover: string; stops: Stop[] };
export const exhibitions: Exhibition[] = [
  {
    id: 'electric-message',
    title: ['From electric messages to the human voice', 'Dal messaggio elettrico alla voce umana', 'Da mensagem elétrica à voz humana'],
    intro: ['Three objects tell a story of sending signals, carrying speech across a wire and giving sound a physical trace.', 'Tre oggetti raccontano come si inviavano segnali, si trasmetteva la voce su un filo e si dava al suono una traccia fisica.', 'Três objetos contam a história do envio de sinais, da transmissão da voz por um fio e de como o som ganhou um registro físico.'],
    category: 'communication', cover: 'nmah_1096762',
    stops: [
      { id: 'nmah_1096762', heading: ['A message becomes a signal', 'Un messaggio diventa segnale', 'Uma mensagem se torna sinal'] },
      {
        id: 'nmah_689864',
        heading: ['A voice travels by wire', 'Una voce viaggia sul filo', 'A voz viaja por um fio'],
        transition: ['A telegraph wire carried coded signals. Bell used a wire to carry changes in current caused by the sound of a voice.', 'Il filo del telegrafo trasportava segnali codificati. Bell usò un filo per trasmettere le variazioni di corrente provocate dal suono della voce.', 'O fio do telégrafo levava sinais codificados. Bell usou um fio para transmitir as variações de corrente provocadas pelo som da voz.'],
      },
      {
        id: 'nmah_855475',
        heading: ['Sound leaves a trace', 'Il suono lascia una traccia', 'O som deixa um rastro'],
        transition: ['In Bell’s receiver, variations in current became sound again. The phonograph made a physical trace of sound that could be played back later.', 'Nel ricevitore di Bell le variazioni di corrente tornavano a essere suono. Il fonografo lasciava una traccia fisica del suono che si poteva riascoltare.', 'No receptor de Bell, as variações de corrente voltavam a ser som. O fonógrafo registrava o som em marcas que podiam ser reproduzidas mais tarde.'],
      },
    ],
  },
  {
    id: 'art-of-calculation',
    title: ['The art of calculation', 'L’arte di calcolare', 'A arte de calcular'],
    intro: ['Follow three approaches to mechanical calculation, from stepped drums to circular scales and pinwheels.', 'Segui tre approcci al calcolo meccanico, dai tamburi a gradini alle scale circolari e alle ruote mobili.', 'Conheça três maneiras de calcular com mecanismos, dos tambores escalonados às escalas circulares e rodas de pinos.'],
    category: 'computing', cover: 'nmah_690692',
    stops: [
      { id: 'nmah_690692', heading: ['Setting digits in brass', 'Impostare le cifre nell’ottone', 'Ajustando dígitos no latão'] },
      {
        id: 'nmah_1127592',
        heading: ['Turning calendars into calculations', 'Calcolare con il calendario', 'Calculando com o calendário'],
        transition: ['Thomas used drums to set digits. Fuller arranged the days of a year on circular scales, so turning a disc could reveal the interval between dates.', 'Thomas usava tamburi per impostare le cifre. Fuller dispose i giorni dell’anno su scale circolari, così bastava ruotare un disco per leggere l’intervallo tra due date.', 'Thomas usava tambores para ajustar dígitos. Fuller dispôs os dias do ano em escalas circulares, de modo que girar um disco revelasse o intervalo entre duas datas.'],
      },
      {
        id: 'nmah_690752',
        heading: ['Arithmetic with a crank', 'Aritmetica a manovella', 'Aritmética com uma manivela'],
        transition: ['With Odhner’s arithmometer, we return to entering digits. Pinwheels replaced the stepped drums used by Thomas.', 'Con l’aritmometro di Odhner torniamo a impostare cifre. Le ruote a denti mobili prendevano il posto dei tamburi a gradini usati da Thomas.', 'Com o aritmômetro de Odhner, voltamos à entrada de dígitos. As rodas de pinos ocupavam o lugar dos tambores escalonados usados por Thomas.'],
      },
    ],
  },
  {
    id: 'navigation-measurement',
    title: ['Instruments for navigation and measurement', 'Strumenti per navigare e misurare', 'Instrumentos para navegar e medir'],
    intro: ['From keeping time at sea to watching the ground from an aircraft, these instruments made position and motion measurable.', 'Dall’ora in mare all’osservazione del suolo da un aereo, questi strumenti permisero di misurare posizione e movimento.', 'Da marcação da hora no mar à observação do solo de um avião, estes instrumentos permitiram medir posição e movimento.'],
    category: 'navigation', cover: 'nmah_856140',
    stops: [
      { id: 'nmah_856140', heading: ['Finding longitude with a clock', 'Trovare la longitudine con l’orologio', 'Encontrando a longitude com um relógio'] },
      {
        id: 'nmah_1167860',
        heading: ['Reading the Sun and the compass', 'Leggere il Sole e la bussola', 'Lendo o Sol e a bússola'],
        transition: ['Bond’s chronometer kept a reference time. Reeder’s compass sought to bring more readings into one instrument, including the altitude of the Sun.', 'Il cronometro di Bond conservava un’ora di riferimento. La bussola di Reeder riuniva più letture in uno strumento, tra cui l’altezza del Sole.', 'O cronômetro de Bond conservava uma hora de referência. A bússola de Reeder buscava reunir mais leituras em um instrumento, entre elas a altura do Sol.'],
      },
      {
        id: 'nasm_A19500075025',
        heading: ['Watching for drift from above', 'Osservare la deriva dall’alto', 'Observando a deriva do alto'],
        transition: ['After measuring position at sea, the exhibition turns to the problem of observing drift from the air when the surface is visible.', 'Dalla misurazione della posizione in mare, la mostra passa all’osservazione della deriva in volo quando la superficie è visibile.', 'Da medição da posição no mar, a exposição passa à observação da deriva em voo quando a superfície está visível.'],
      },
    ],
  },
];

export const getObject = (id: string) => objects.find(object => object.id === id);
