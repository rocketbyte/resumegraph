import type { ArticleCopy, ArticleKey } from './blog.js';

/**
 * Los artículos en español.
 *
 * Escritos, no traducidos frase a frase. Breves, claros y cercanos: quien los
 * lee está buscando trabajo, que ya es bastante estresante. Mismas cifras,
 * mismas fuentes y los mismos hechos de 2026 que la versión en inglés.
 */
export const ARTICLE_ES: Record<ArticleKey, ArticleCopy> = {
  'ats-format': {
    title: 'Formato de currículum para ATS: cómo hacerlo fácil de leer',
    description:
      'Los sistemas ATS indexan tu currículum para que quien recluta lo encuentre. Cómo asegurarte de que el tuyo llega limpio, y qué cambió en la contratación en 2026.',
    updated: '2026-09-04',
    lede: 'La parte tranquilizadora: un sistema ATS es una herramienta de búsqueda, no un portero. Cuando sabes qué hace con tu archivo, adaptarlo te lleva unos diez minutos.',
    sections: [
      {
        heading: 'Qué hace de verdad el sistema con tu archivo',
        paragraphs: [
          'Piensa en un ATS como una base de datos con un buscador. Tu archivo se procesa en campos —nombre, empresas, cargos, fechas, habilidades—, se guarda, y luego alguien de selección lo busca cuando necesita perfiles para un puesto.',
          'Jobscan, que trabaja con estos sistemas a diario, lo describe igual: el ATS está para guardar y sacar candidaturas, y quien decide es la persona que busca.',
          'Es una buena noticia, porque tu tarea se vuelve sencilla. No estás intentando burlar nada: estás asegurándote de que tu experiencia caiga en los campos correctos para que aparezca cuando alguien busca justo lo que sabes hacer.',
        ],
      },
      {
        heading: 'Cuatro cosas que conviene ajustar',
        paragraphs: [
          'Las columnas son lo principal. El sistema recorre la página como un único flujo de texto, así que a dos columnas tu lista de habilidades puede acabar en mitad de la descripción de un puesto. Con una columna todo se mantiene en el orden en que lo escribiste.',
          'Las tablas y los cuadros de texto se leen celda a celda, o se saltan, así que los párrafos y las viñetas normales viajan mejor. Pon el teléfono y el correo en el cuerpo y no en el encabezado, donde se leen con fiabilidad. Y deja que las palabras hagan el trabajo que los iconos y los gráficos no pueden hacer: no llevan texto que el sistema pueda encontrar.',
          'Y usa los nombres de sección estándar. El sistema encuentra tu historial buscando el encabezado «Experiencia», así que esa palabra hace mucho trabajo en silencio, y usarla no te cuesta nada.',
        ],
      },
      {
        heading: 'La persona que lee quiere el mismo archivo',
        paragraphs: [
          'Podrías pensar que un currículum apto para ATS es uno que a una persona le parecerá soso. El seguimiento ocular dice lo contrario: cuando Ladders observó a gente de selección leyendo, los currículums que perdían la atención eran los recargados y a varias columnas. Los de maquetación simple y encabezados claros la mantenían.',
          'Así que no estás eligiendo entre el software y la persona. Un mismo formato les vale a los dos.',
        ],
      },
      {
        heading: 'Qué ha cambiado en 2026',
        paragraphs: [
          'La IA ya forma parte de casi todos los procesos: en una encuesta de 2026 a equipos de contratación, el 87 % dijo usar IA en alguna fase de la selección. Eso no significa que decida una máquina; significa que la primera pasada está más automatizada y que un formato limpio importa más que antes.',
          'Las normas se han puesto al día este año. Con el Reglamento de IA de la UE, el cribado de currículums cuenta como alto riesgo, con obligaciones de supervisión humana y transparencia que se aplican desde el 2 de agosto de 2026. En Illinois, las empresas tienen que avisar a las personas candidatas cuando usan IA en decisiones de contratación desde el 1 de enero de 2026. Si tienes dudas sobre si te ha cribado una IA, cada vez es más razonable preguntarlo.',
        ],
      },
      {
        heading: 'El formato que llega limpio',
        paragraphs: [
          'Una columna. Encabezados estándar: Experiencia, Habilidades, Formación. Sin tablas, cuadros de texto, iconos ni gráficos, y nada en el encabezado o el pie. Un PDF real desde un procesador de textos, no una imagen.',
          'Y dedícale diez segundos a comprobarlo: abre el PDF, selecciona todo, copia y pega en un editor de texto plano. Eso es más o menos lo que ve el sistema. Si tus cargos se han mezclado con tus habilidades, has encontrado el problema antes que la empresa.',
        ],
      },
    ],
    outro:
      'Resume Graph produce este formato por defecto —una columna, encabezados estándar, sin tablas ni gráficos— y puedes copiar el resultado como texto plano que sobrevive a cualquier lector automático. Es la misma comprobación de diez segundos de arriba, ya superada.',
    sources: [
      {
        title: 'How to Write an ATS Resume That Gets Past the Bots',
        publisher: 'Jobscan',
        url: 'https://www.jobscan.co/blog/ats-resume/',
        year: '2026',
      },
      {
        title: 'AI’s Impact on Hiring in 2026',
        publisher: 'Resume Genius',
        url: 'https://resumegenius.com/blog/ai-impact-on-hiring-2026',
        year: '2026',
      },
      {
        title:
          'Artificial Intelligence and Human Resources in the EU: a 2026 Legal Overview',
        publisher: 'Crowell & Moring',
        url: 'https://www.crowell.com/en/insights/client-alerts/artificial-intelligence-and-human-resources-in-the-eu-a-2026-legal-overview',
        year: '2026',
      },
      {
        title:
          'Illinois Anti-Discrimination Law to Address AI Goes Into Effect on 1 January 2026',
        publisher: 'National Law Review',
        url: 'https://natlawreview.com/article/illinois-anti-discrimination-law-address-ai-goes-effect-1-january-2026',
        year: '2026',
      },
      {
        title: 'Eye-Tracking Study',
        publisher: 'Ladders',
        url: 'https://www.theladders.com/static/images/basicSite/pdfs/TheLadders-EyeTracking-StudyC2.pdf',
        year: '2018',
      },
    ],
  },

  impact: {
    title: 'Escribe logros, no funciones',
    description:
      'Por qué «responsable de» es la frase más débil de tu currículum, qué estructura sencilla la sustituye y cómo encontrar un número cuando el trabajo nunca vino con uno.',
    updated: '2026-09-04',
    lede: 'Dos personas pueden tener el mismo puesto y escribir la misma línea. Solo una dice qué cambió mientras estuvo ahí.',
    sections: [
      {
        heading:
          'Las funciones describen el puesto. Los resultados te describen a ti.',
        paragraphs: [
          'Casi todos los currículums se leen como la descripción de un puesto con la persona borrada: responsable de la plataforma de pagos, participación en contrataciones, trabajo en fiabilidad. Todo eso sería cierto de cualquiera que ocupara el puesto, incluida alguien que lo hiciera mal.',
          'Ese es el problema. Quien compara dos candidaturas no puede usar una frase que encaja con las dos.',
        ],
      },
      {
        heading: 'Una estructura que funciona',
        paragraphs: [
          'Verbo de acción, qué hiciste, la herramienta si importa, y el resultado con un número. El verbo va primero porque es donde cae la vista.',
          '«Responsable de mejorar la fiabilidad» se convierte en «Bajé la latencia p99 del checkout de 840 ms a 210 ms y subí la disponibilidad de 99,2 % a 99,95 %». El mismo trabajo, bien contado: la segunda versión muestra el tamaño del sistema y la magnitud del cambio.',
          'Fíjate en que no afirma más: afirma lo mismo con precisión. La precisión es lo que se lee como seniority, y aguanta la entrevista, porque cada número es uno del que puedes hablar.',
        ],
      },
      {
        heading: 'Demuestra tu nivel con alcance, no con adjetivos',
        paragraphs: [
          '«Senior», «experto» o «amplia experiencia» son gratis de escribir, así que no pesan. El alcance no es gratis: tamaño del equipo, usuarios, ingresos, peticiones, latencia, disponibilidad, presupuesto, sistemas migrados.',
          '«Lideré un equipo de 6 personas en pagos durante un aumento de volumen de 3×» dice senior sin usar la palabra, y de una forma que nadie podría afirmar sin haberlo hecho.',
        ],
      },
      {
        heading: 'Cuando de verdad no tienes ningún número',
        paragraphs: [
          'Mucho buen trabajo nunca vino con una métrica. No te inventes una: una cifra falsa es lo más peligroso del currículum, porque es justo por lo que te van a preguntar.',
          'Prueba a contar: ¿cuántas personas, servicios, clientes, países, versiones? Prueba el antes y el después: qué era cierto cuando llegaste y cuando te fuiste. Prueba la frecuencia, o cuánto se tardaba antes.',
          'Si no sale nada, escríbelo concreto y sin número. «Migré 14 servicios a despliegues en contenedores» ya es fuerte. Una línea concreta sin estadística gana siempre a una vaga con una estadística inventada.',
        ],
      },
      {
        heading: 'Por qué los detalles importan más en 2026',
        paragraphs: [
          'Los equipos de contratación saben que las candidaturas llevan ayuda de IA: en una encuesta de 2026, el 86 % coincidió en que la IA hace más difícil verificar la autenticidad de una candidatura. El efecto práctico es que el texto pulido, genérico e imposible de comprobar ha perdido valor.',
          'Lo que ha ganado valor es el detalle que solo tú puedes saber. Un número real, un sistema real, una limitación real: cuesta generarlos y es fácil hablar de ellos, y por eso funcionan.',
        ],
      },
    ],
    outro:
      'Para esto están las preguntas. Resume Graph no puede cuantificar una línea que tú no le has cuantificado, así que cuando la oferta pide una cifra y falta, te la pregunta con una frase sencilla. Y si no la tienes, escribe la versión concreta más fuerte posible y deja la afirmación sin cuantificar en vez de inventarse algo que luego tendrías que defender.',
    sources: [
      {
        title: 'AI’s Impact on Hiring in 2026',
        publisher: 'Resume Genius',
        url: 'https://resumegenius.com/blog/ai-impact-on-hiring-2026',
        year: '2026',
      },
    ],
  },

  keywords: {
    title: 'Palabras clave: usa las que están en la oferta',
    description:
      'Por qué «pipelines de datos» pierde contra «ETL» aunque signifiquen lo mismo, dónde van de verdad las palabras clave y por qué saturar sale mal.',
    updated: '2026-09-04',
    lede: 'Escribe «pipelines de datos» donde la oferta dice «ETL» y puedes parecer un hueco, con exactamente la misma experiencia detrás.',
    sections: [
      {
        heading: 'Las palabras clave son cómo te encuentran',
        paragraphs: [
          'Las palabras clave van de que te encuentren, y verlo así ayuda. Jobscan informa de que el 99,7 % de quienes reclutan usan filtros en su sistema para buscar candidaturas: alguien escribe los dos o tres términos que definen el puesto y revisa lo que sale.',
          'Así que cada término que compartes con la oferta es una búsqueda más en la que apareces. Acierta con los importantes y estarás en la lista corta que una persona sí lee.',
        ],
      },
      {
        heading: 'La búsqueda compara palabras, no significados',
        paragraphs: [
          'Quien busca «ETL» no va a encontrar tus «pipelines de datos». Una persona diría que son lo mismo. La búsqueda no lee: compara.',
          'Así que la oferta te está diciendo qué escribir. Si dice «K8s», ese es el término. Si dice «Kubernetes», usa ese. Si usa los dos, «K8s (Kubernetes)» cubre ambas búsquedas, se lee con normalidad y ocupa una sola línea.',
        ],
      },
      {
        heading: 'Dónde ponerlas',
        paragraphs: [
          'Una lista de habilidades agrupada y cerca del principio hace el trabajo directo: es donde se mira para confirmar rápido si encajas.',
          'Pero una lista sola es evidencia débil. El sitio fuerte es dentro de tu experiencia, donde la habilidad hace algo: «Migré 14 servicios a despliegues en contenedores sobre Kubernetes» vale más que la palabra Kubernetes en una lista, porque lo demuestra en lugar de decirlo.',
          'Lo ideal es tener las dos: la lista te hace encontrable y la línea te hace creíble.',
        ],
      },
      {
        heading: 'Por qué saturar te perjudica',
        paragraphs: [
          'Tienta añadir todos los términos posibles. Fallan dos cosas. Alguien acaba leyéndolo, y un muro de tecnologías sin contexto parece relleno. Y coincidir con todas las búsquedas significa coincidir con las que no deberías, y eso lleva a conversaciones para las que no vas preparado.',
          'Las barras de nivel y los años por habilidad tienen el mismo problema: ocupan espacio, se procesan mal y un cuatro sobre cinco que te has puesto tú no dice nada.',
          'La regla que te protege: incluye solo aquello sobre lo que te alegraría que te preguntaran.',
        ],
      },
    ],
    outro:
      'Resume Graph toma los términos exactos de la oferta en vez de adivinarlos, y solo usa una habilidad que pueda rastrear hasta tu currículum o tus respuestas. Lo que no puede sustentar te lo informa como pendiente en lugar de escribirlo, así que cada palabra clave de la página es una de la que puedes hablar.',
    sources: [
      {
        title: '500+ Resume Keywords for the ATS',
        publisher: 'Jobscan',
        url: 'https://www.jobscan.co/blog/top-resume-keywords-boost-resume/',
        year: '2026',
      },
    ],
  },

  'six-seconds': {
    title: 'Los seis segundos: qué se mira primero en tu currículum',
    description:
      'La investigación con seguimiento ocular midió cuánto se dedica a un currículum y el recorrido que hace la mirada. Qué significa para el primer tercio de tu página.',
    updated: '2026-09-04',
    lede: 'La primera mirada a tu currículum no es una lectura. Es la decisión de si va a haber una.',
    sections: [
      {
        heading: 'Los seis segundos son una medición, no un dicho',
        paragraphs: [
          'Ladders midió con seguimiento ocular a personas de selección cribando currículums en 2012 y obtuvo unos seis segundos por documento antes de decidir si lo conservaban. Lo repitió en 2018 con mejor equipo y midió 7,4 segundos.',
          'No da para leer una página. Da, más o menos, para comprobar cuatro cosas, y cuáles son esas cuatro es la parte útil.',
        ],
      },
      {
        heading: 'El recorrido que hace la mirada',
        paragraphs: [
          'El seguimiento mostró una ruta constante: cargo y empresa actuales, luego los anteriores, después a la derecha para ver si las fechas tienen sentido, y por último abajo a la formación.',
          'Son cuatro preguntas disfrazadas. ¿Hace este trabajo? ¿Lleva suficiente tiempo? ¿Hay algo raro en la cronología? ¿Cumple el mínimo? Tu currículum las responde lo pretendas o no.',
        ],
      },
      {
        heading: 'Qué va en el primer tercio',
        paragraphs: [
          'Todo lo que responde a esas preguntas. Tu puesto objetivo tiene que verse de inmediato y usar las palabras de la oferta: si buscan un «Ingeniero Backend Staff» y tu titular dice «Desarrollador de Software», has añadido una traducción a un proceso de seis segundos.',
          'Si pones resumen, que sean dos o tres líneas: el puesto al que vas y tu evidencia más fuerte para él. Un resumen que podrías haber escrito antes de leer la oferta no se está ganando el sitio.',
          'Pon primero el puesto más relevante, con sus líneas más relevantes delante. El orden cronológico inverso lo resuelve para la mayoría, pero si tu trabajo actual es menos relevante que el anterior, empieza por las líneas que importan.',
        ],
      },
      {
        heading: 'La maquetación es parte de la respuesta',
        paragraphs: [
          'El mismo estudio encontró que los currículums recargados y a varias columnas perdían la atención, mientras que los simples con encabezados claros la mantenían. En seis segundos, quien tiene que buscar tu cargo ya ha gastado todo el presupuesto sin encontrar nada.',
          'No es una cuestión de diseño sino de navegación, y la solución es poco vistosa: encabezados claros, estructura consistente y espacio en blanco suficiente.',
        ],
      },
      {
        heading: 'Qué significa esto para ti',
        paragraphs: [
          'Si la primera pasada solo llega al primer tercio, una tercera línea excelente de tu segundo puesto puede no leerse nunca. Ser exhaustivo no ayuda; ordenar, sí.',
          'Eso es difícil con un currículum genérico, porque el orden correcto cambia con cada oferta. Es el mejor argumento para adaptar: no decir cosas distintas, sino poner las cosas ciertas en otro orden.',
        ],
      },
    ],
    outro:
      'Como Resume Graph parte de una oferta concreta, puede ordenar para ella y poner delante la experiencia y las líneas que responden a las preguntas de ese puesto. Es lo único que un currículum único enviado a todas partes no puede hacer.',
    sources: [
      {
        title: 'Eye-Tracking Study',
        publisher: 'Ladders',
        url: 'https://www.theladders.com/static/images/basicSite/pdfs/TheLadders-EyeTracking-StudyC2.pdf',
        year: '2018',
      },
      {
        title:
          'Eye tracking study shows recruiters look at resumes for 7 seconds',
        publisher: 'HR Dive',
        url: 'https://www.hrdive.com/news/eye-tracking-study-shows-recruiters-look-at-resumes-for-7-seconds/541582/',
        year: '2018',
      },
    ],
  },

  sections: {
    title: 'Secciones del currículum: qué poner, qué quitar y en qué orden',
    description:
      'El orden de secciones que se espera, las partes que te están costando espacio en silencio y por qué un encabezado creativo puede romper cómo se archiva tu currículum.',
    updated: '2026-09-04',
    lede: 'Quien revisa busca una forma que reconoce. Todo lo que le obliga a buscar cuesta atención que necesitabas para el contenido.',
    sections: [
      {
        heading: 'El orden que funciona',
        paragraphs: [
          'Datos de contacto. Un resumen breve, opcional. Una lista de habilidades agrupada. Experiencia, de más reciente a más antigua. Formación. Certificaciones, si son relevantes.',
          'No es solo tradición: sigue el orden de las preguntas de quien revisa. Cómo te localizo, qué eres, qué sabes hacer, dónde lo has hecho, cuál es tu base.',
          'También importa por lo mecánico. El sistema encuentra tu experiencia reconociendo el encabezado «Experiencia». «Mi trayectoria» no lo reconoce, y lo que va debajo puede quedar archivado como nada en concreto.',
        ],
      },
      {
        heading: 'El resumen suele ser el espacio peor aprovechado',
        paragraphs: [
          'El resumen ocupa la parte de la página que sí se lee, y la mayoría están llenos de una frase que podría ser de cualquiera: profesional orientado a resultados con trayectoria probada en entornos dinámicos.',
          'Solo se gana el sitio si es específico de este puesto. Dos o tres líneas: el puesto al que vas y tu mejor evidencia para él. Si pudieras mandarlo tal cual a otra oferta, bórralo y empieza tu experiencia más arriba.',
        ],
      },
      {
        heading: 'Qué dejar fuera',
        paragraphs: [
          'El objetivo profesional: le dice a la empresa lo que tú quieres, justo en el espacio donde está decidiendo si tú eres lo que quiere ella.',
          '«Referencias disponibles a petición»: todo el mundo lo sabe, y gasta una línea en no decir nada.',
          'Foto, fecha de nacimiento, estado civil o dirección completa. En muchos mercados crean un riesgo de discriminación que las empresas prefieren no tener archivado, y algunas apartan el currículum solo por eso. Con la ciudad y el país basta.',
          'Barras de habilidades y estrellas. Se procesan mal, ocupan espacio y un 4/5 que te has puesto tú no le sirve a nadie.',
        ],
      },
      {
        heading: 'Dónde va la formación',
        paragraphs: [
          'Debajo de la experiencia, en cuanto tengas algo. Quien acaba de titularse puede ponerla primero porque es su mejor evidencia; unos años después pasa a ser un trámite, que es justo donde el seguimiento ocular muestra que se busca.',
          'Que sea breve: institución, titulación, año. Las asignaturas y las notas dejan de importar rápido, salvo que tu sector las pida.',
        ],
      },
    ],
    outro:
      'Todos los currículums que escribe Resume Graph siguen este orden, y el resumen se reescribe para la oferta concreta en lugar de arrastrarse igual, que es la única forma de que valga el espacio que ocupa.',
  },

  'dates-voice': {
    title: 'Fechas, tiempo verbal y voz: detalles pequeños que se notan',
    description:
      'Orden cronológico inverso, fechas sin ambigüedad, tiempo verbal por puesto y por qué el «yo» no va en un currículum. Reglas pequeñas que suman.',
    updated: '2026-09-04',
    lede: 'Ninguna te va a conseguir una entrevista por sí sola. Juntas son la diferencia entre un documento que se lee como pensado y uno que se lee como montado.',
    sections: [
      {
        heading: 'Lo más reciente primero, casi siempre',
        paragraphs: [
          'Orden cronológico inverso en todas las secciones. Es lo que se espera, y el seguimiento ocular muestra que tu cargo actual se comprueba antes que nada.',
          'El currículum funcional se sugiere a veces para cambios de sector o huecos. Úsalo con cuidado: quien tiene experiencia sabe que suele usarse para tapar una cronología, así que puede atraer el escrutinio que querías evitar. Una cronología normal con una línea honesta sobre el hueco suele ir mejor.',
        ],
      },
      {
        heading: 'Un formato de fecha, sin ambigüedad',
        paragraphs: [
          'Usa AAAA-MM y «Presente» para el puesto actual. Mantenlo igual en toda la página.',
          'La razón es sencilla: 03/04/2024 es marzo en Estados Unidos y abril en casi todo el resto, y el software no puede saber cuál. Fechas que no puede leer se convierten en un historial por el que no puede ordenarte.',
          'Pon meses, no solo años. «2022–2024» pueden ser veinticuatro meses o trece, y quien lee con prudencia asume lo segundo.',
        ],
      },
      {
        heading: 'El tiempo verbal sigue al puesto',
        paragraphs: [
          'Presente para el puesto actual, pasado para lo anterior. Dice al instante cuál es el actual y se lee como algo escrito y no pegado a trozos.',
          'Mezclar tiempos dentro de un mismo puesto es el fallo típico, normalmente por líneas acumuladas durante años. Nadie lo nota conscientemente y todo el mundo lo registra.',
        ],
      },
      {
        heading: 'Sin «yo», y el verbo delante',
        paragraphs: [
          'Los currículums omiten el «yo» y el «mi». No es gramática, es espacio. «Yo era responsable de liderar la migración de nuestros servicios» son once palabras para decir lo que «Migré 14 servicios» dice en tres, y la versión corta empieza por el verbo, que es lo que busca una vista que escanea.',
          'Empezar cada línea con un verbo de acción también deja un margen izquierdo limpio, y eso hace la lista mucho más fácil de recorrer. Vale más de lo que parece cuando tienes seis segundos.',
        ],
      },
    ],
    outro:
      'Resume Graph aplica esto automáticamente, que es el sitio adecuado para reglas fáciles de enunciar y fáciles de olvidar. Normaliza las fechas, ajusta el tiempo verbal al puesto y reescribe cada línea para que empiece por el verbo.',
  },

  length: {
    title: '¿Cuánto debe medir un currículum? Lo que dice la investigación',
    description:
      'Una página o dos, con evidencia: qué encontró un estudio con 482 personas de selección, cuándo te ayuda una segunda página y la pregunta que decide cada línea.',
    updated: '2026-09-04',
    lede: 'La regla de la página única no es la ley que te contaron, y la investigación sobre esto es más alentadora de lo que la mayoría espera.',
    sections: [
      {
        heading: 'Lo que encontró la investigación',
        paragraphs: [
          'ResumeGo hizo una simulación de contratación con 482 personas de selección y recursos humanos sobre 7.712 elecciones de currículum. Preferían el de dos páginas 2,3 veces más que el de una.',
          'Además dedicaban más tiempo a los currículums más largos: unos cuatro minutos frente a dos y medio. Ese es el dato más útil: el espacio, bien usado, compra atención.',
        ],
      },
      {
        heading: 'Qué significa en la práctica',
        paragraphs: [
          'Una segunda página no es el problema que suele pintarse, siempre que se gane su sitio. La extensión juega a tu favor cuando el espacio extra lleva evidencia que sostiene el puesto, y en tu contra cuando lleva más de lo mismo.',
          'La versión simple que le sirve a casi todo el mundo: una página mientras llevas menos de unos diez años, dos a partir de ahí. Encaja con lo que se espera y hace la decisión fácil.',
        ],
      },
      {
        heading: 'La pregunta que decide cada línea',
        paragraphs: [
          'El número de páginas no es lo que hay que optimizar. Para cada línea, pregúntate si sostiene el puesto al que te postulas. Si lo sostiene, se queda. Si no, está compitiendo con las que sí.',
          'Esa pregunta tiene respuesta clara con una oferta concreta delante, y casi ninguna cuando escribes un currículum general para nadie en particular. Es la mayor razón por la que adaptar hace que editar sea más fácil.',
        ],
      },
      {
        heading: 'Qué quitar primero',
        paragraphs: [
          'Puestos de hace más de quince años, salvo que sean directamente relevantes: una línea cada uno, o un bloque de «Experiencia anterior».',
          'Funciones repetidas entre puestos: quédate con la versión más fuerte y borra el resto.',
          'Todo aquello sobre lo que no querrías que te entrevistaran. Todo lo que sea función y no resultado. Y el objetivo profesional, la línea de referencias y las barras de habilidades, que nunca se ganaron el sitio.',
        ],
      },
    ],
    outro:
      'Adaptar es lo que hace posible recortar. Con una oferta concreta delante, «¿esto sostiene el puesto?» tiene respuesta para cada línea, que es justo lo que le falta a un currículum genérico y por lo que cuesta tanto decidir qué quitar sin ella.',
    sources: [
      {
        title: 'Settling the Debate: One or Two Page Resumes',
        publisher: 'ResumeGo',
        url: 'https://www.resumego.net/research/one-or-two-page-resumes/',
        year: '2018',
      },
      {
        title: 'Hiring managers prefer candidates with two-page resumes',
        publisher: 'CNBC',
        url: 'https://www.cnbc.com/2018/12/19/resumego-hiring-managers-prefer-candidates-with-two-page-resumes.html',
        year: '2018',
      },
    ],
  },
};
