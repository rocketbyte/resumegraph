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
    title: 'Formato de currículum para ATS: qué se rompe y qué hacer',
    description:
      'Los sistemas ATS no rechazan currículums: los indexan para búsquedas. Qué le hacen de verdad las columnas y las tablas al tuyo, y qué formato llega limpio en 2026.',
    lede: 'Primero la buena noticia: casi nada está descartando tu currículum automáticamente. Lo que sí pasa es más silencioso, y más fácil de arreglar de lo que parece.',
    sections: [
      {
        heading: 'El 75 % que ves por todas partes no es real',
        paragraphs: [
          'Seguramente has leído que los sistemas ATS rechazan el 75 % de los currículums antes de que los vea una persona. No hay ningún estudio detrás. Viene de un argumento de venta de 2012 de una empresa que vendía optimización de currículums, que no publicó metodología y cerró al año siguiente.',
          'Jobscan vive de vender optimización para ATS, así que tendría todos los motivos para repetirlo. En cambio dice claramente que un ATS casi nunca rechaza a nadie de forma automática y que lo del 75 % «sencillamente no es cierto».',
          'Conviene saberlo, porque el mito empuja a la gente hacia trucos —texto en blanco, bloques ocultos de palabras clave— que la persona que abre el archivo ve enseguida y lee exactamente como lo que son.',
        ],
      },
      {
        heading: 'Qué hace en realidad el sistema',
        paragraphs: [
          'Piénsalo como una base de datos con un buscador. Tu archivo se procesa en campos —nombre, empresas, cargos, fechas, habilidades—, se guarda y luego alguien lo busca.',
          'Ahí no hay nada que te rechace. Lo que sí puede pasar es que te archive mal. Si el procesado falla, tu experiencia no aparece en la búsqueda que te habría encontrado. No te descartan: simplemente no estás. Un rechazo manda un correo; un fallo de procesado manda silencio.',
        ],
      },
      {
        heading: 'Cuatro cosas que rompen el procesado',
        paragraphs: [
          'Las columnas son la principal. El sistema recorre la página como un único flujo de texto, así que muchas veces lee de lado a lado y mete tu lista de habilidades en mitad de la descripción de un puesto.',
          'Las tablas y los cuadros de texto se leen celda a celda, o se saltan. Los encabezados y pies se ignoran a menudo, y por eso un teléfono puesto en el encabezado puede dejarte ilocalizable sin que te enteres. Los iconos y los gráficos no llevan texto.',
          'Los nombres creativos de sección rompen algo más sutil. El sistema encuentra tu experiencia buscando el encabezado «Experiencia». «Mi trayectoria» no lo reconoce, y lo que va debajo puede quedar archivado como nada en concreto.',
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
    lede: 'Escribe «pipelines de datos» donde la oferta dice «ETL» y puedes parecer un hueco, con exactamente la misma experiencia detrás.',
    sections: [
      {
        heading: 'Importan, pero no como te han contado',
        paragraphs: [
          'La versión habitual es que un filtro busca términos obligatorios y te descarta si faltan demasiados. No es realmente lo que pasa.',
          'Lo que pasa es más silencioso. Jobscan informa de que el 99,7 % de quienes reclutan usan filtros en su sistema para encontrar candidaturas. Alguien escribe los dos o tres términos que definen el puesto y revisa los resultados. Una búsqueda que no coincides es una búsqueda en la que no apareces: no te rechazan, simplemente no te ven.',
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
      'Una página o dos, decidido con evidencia y no con folclore, incluido un estudio con 482 personas de selección que contradice el consejo de siempre.',
    lede: 'La extensión no es realmente una decisión de formato. Es la prueba de criterio más clara de la página, y por eso la regla de la página única ha sobrevivido a la evidencia que la sostenía.',
    sections: [
      {
        heading: 'Lo que encontró la investigación',
        paragraphs: [
          'ResumeGo hizo una simulación de contratación con 482 personas de selección y recursos humanos sobre 7.712 elecciones de currículum. Preferían el de dos páginas 2,3 veces más que el de una, y le dedicaban unos cuatro minutos frente a dos y medio.',
          'Se mantuvo incluso en puestos de entrada, donde seguían prefiriendo dos páginas 1,4 veces más. Eso va en contra de veinte años de consejo estándar.',
        ],
      },
      {
        heading: 'Por qué sigue viva la regla de la página única',
        paragraphs: [
          'Porque una simulación no es un martes por la mañana. Elegir entre dos currículums no es lo mismo que revisar doscientas candidaturas antes de comer, y los seis segundos de la primera pasada son una restricción real que una comparación pausada no reproduce.',
          'Y hay un matiz que conviene decir: más largo no es mejor por ser más largo. Es mejor cuando la página extra lleva evidencia relevante. Una segunda página de relleno no da el mismo resultado, y el estudio no probó eso.',
          'Así que la postura honesta no es «dos páginas es lo correcto», sino que una segunda página no es el problema que suele pintarse, siempre que se gane su sitio.',
        ],
      },
      {
        heading: 'Una regla que puedes usar de verdad',
        paragraphs: [
          'Resume Graph aplica la versión conservadora: una página con menos de unos diez años de experiencia, dos a partir de ahí. Con la evidencia de arriba, puede quedarse corta para parte de la gente a mitad de carrera, y preferimos decirlo a fingir que está zanjado.',
          'La prueba más útil no va de páginas. Para cada línea, pregúntate si sostiene el puesto al que te postulas. Si no, está compitiendo con las que sí. Esa pregunta tiene respuesta clara con una oferta delante, y ninguna cuando escribes para nadie en particular.',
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
