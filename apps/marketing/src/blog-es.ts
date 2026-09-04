import type { ArticleCopy, ArticleKey } from './blog.js';

/**
 * Los artículos en español.
 *
 * Escritos, no traducidos frase a frase: un texto que se lee como una
 * traducción se lee como un producto que no se hizo para ti. La estructura, las
 * cifras y las fuentes son las mismas; las frases son frases en español.
 */
export const ARTICLE_ES: Record<ArticleKey, ArticleCopy> = {
  'ats-format': {
    title: 'Formato de currículum para ATS: qué se rompe de verdad, y por qué',
    description:
      'Los sistemas ATS no rechazan currículums: los indexan para búsquedas. Qué le hacen realmente a tu documento las dos columnas, las tablas y los encabezados, y qué formato sobrevive.',
    lede: 'El dato más repetido sobre los sistemas ATS no es cierto, y creerlo hace que la gente optimice justo lo que no toca.',
    sections: [
      {
        heading: 'No, un ATS no rechaza el 75 % de los currículums',
        paragraphs: [
          'Habrás visto la cifra: los sistemas ATS rechazan el 75 % de los currículums antes de que los vea una persona. Aparece en guías de búsqueda de empleo, en LinkedIn y en el marketing de casi todas las herramientas del sector. No tiene ningún estudio detrás. Viene de un argumento de venta de 2012 de una empresa llamada Preptel, que vendía optimización de currículums, no publicó metodología y cerró al año siguiente. El número simplemente se siguió repitiendo.',
          'La corrección más clara viene de quien tendría todos los motivos comerciales para decir lo contrario. Jobscan vende optimización para ATS y afirma sin rodeos que un sistema de seguimiento de candidaturas casi nunca rechaza a nadie de forma automática, y que la afirmación del 75 % «sencillamente no es cierta».',
          'Esto importa porque el mito enseña la lección equivocada. Si crees que un robot está tirando tu currículum, empiezas a buscar trucos para vencerlo: texto en blanco, bloques de palabras clave, caracteres ocultos. Todo eso lo ve la persona que acaba abriendo el archivo, y todo eso se lee exactamente como lo que es.',
        ],
      },
      {
        heading: 'Qué hace realmente un ATS con tu archivo',
        paragraphs: [
          'Un sistema de seguimiento de candidaturas es una base de datos con un buscador encima. Cuando te postulas, procesa tu documento en campos —nombre, contacto, empresas, cargos, fechas, habilidades—, guarda el resultado y espera. Más tarde, alguien de selección lo abre y busca, igual que buscarías en una carpeta compartida.',
          'Nada de ese proceso te rechaza. Lo que sí puede hacer es archivarte mal. El punto débil es el procesado, y cuando falla tu experiencia no aparece en la búsqueda que te habría encontrado. No te descartan: no estás.',
          'Ese es el riesgo real de un formato poco convencional, y es más silencioso y más dañino que un rechazo. Un rechazo produce un correo. Un fallo de procesado produce silencio.',
        ],
      },
      {
        heading: 'Las cuatro cosas que rompen el procesado',
        paragraphs: [
          'Las columnas múltiples son la principal. Un lector automático recorre la página como un flujo de texto. Ante dos columnas, muchas veces lee de lado a lado y mezcla tu lista de habilidades en mitad de la descripción de un puesto, o lee una columna y para. Tu contenido sigue ahí y ya no significa nada.',
          'Las tablas y los cuadros de texto fallan igual o peor: muchos lectores extraen el texto celda a celda, o se saltan el contenedor entero. Un currículum con toda la experiencia dentro de una tabla invisible puede llegar como un nombre y nada más.',
          'Los encabezados y pies de página se ignoran a menudo, y por eso poner ahí tu teléfono y tu correo es una buena forma de ser ilocalizable. Los iconos y los gráficos no llevan texto: un icono de teléfono junto a un número no le dice nada al sistema, y un gráfico de habilidades tampoco.',
          'Los encabezados creativos rompen algo más sutil. Los ATS segmentan el currículum reconociendo títulos de sección convencionales. «Experiencia» se reconoce. «Dónde he dejado huella» no, y todo lo que va debajo puede quedar archivado como texto sin categoría.',
        ],
      },
      {
        heading: 'La persona que lee quiere el mismo documento',
        paragraphs: [
          'Sería razonable suponer que un formato apto para ATS significa un currículum feo que a una persona le gustará menos. La evidencia de seguimiento ocular dice lo contrario. Cuando Ladders midió a personas de selección leyendo currículums, los documentos que perdían la atención eran los de maquetación recargada, poco espacio en blanco y varias columnas. Los que la retenían tenían maquetación simple, encabezados claros y estructura visible.',
          'Esta es la parte cómoda del asunto: el formato que sobrevive al procesado es también el que prefiere quien recluta. No estás eligiendo entre dos públicos.',
        ],
      },
      {
        heading: 'El formato que sobrevive',
        paragraphs: [
          'Una columna. Encabezados convencionales: Experiencia, Habilidades, Formación. Sin tablas, sin cuadros de texto, sin iconos, sin gráficos, sin nada en el encabezado ni en el pie. Tipografías estándar. Un PDF real exportado desde un procesador de textos, no una imagen ni un archivo de diseño.',
          'La prueba que lo zanja lleva diez segundos: selecciona todo en tu PDF, copia y pega en un editor de texto plano. Lo que ves es más o menos lo que ve el sistema. Si tus cargos se han mezclado con tus habilidades, o falta media página, has encontrado el problema antes que la empresa.',
        ],
      },
    ],
    outro:
      'Resume Graph produce este formato por construcción, no por revisión. Cada documento que escribe es de una sola columna, con encabezados convencionales y sin tablas ni gráficos, y puedes copiarlo como texto plano que sobrevive a cualquier lector automático: la misma prueba de arriba, superada antes de que lo envíes.',
    sources: [
      {
        title: 'How to Write an ATS Resume That Gets Past the Bots',
        publisher: 'Jobscan',
        url: 'https://www.jobscan.co/blog/ats-resume/',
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
    title: 'Cómo escribir logros en el currículum, y no funciones',
    description:
      'Por qué «responsable de» es la frase más débil de tu currículum, qué estructura la sustituye y cómo cuantificar un trabajo que nunca vino con un número.',
    lede: 'Dos personas pueden tener el mismo cargo y escribir la misma línea. Solo una de las dos dice qué cambió mientras lo tuvo.',
    sections: [
      {
        heading:
          'Las funciones describen el puesto. Los resultados te describen a ti.',
        paragraphs: [
          'Abre casi cualquier currículum y encontrarás la descripción de un puesto con la persona borrada: responsable de la plataforma de pagos, participación en contrataciones, trabajo en la fiabilidad del sistema. Todas esas frases serían ciertas de cualquiera que hubiera ocupado el puesto, incluida alguien que lo hizo mal.',
          'Ese es el problema entero de las líneas con forma de función. Quien compara dos candidaturas no puede usarlas, porque no distinguen. Las que distinguen son las que dicen qué era distinto después.',
        ],
      },
      {
        heading: 'La estructura que funciona',
        paragraphs: [
          'Verbo de acción, qué hiciste, la herramienta si importa, y el resultado con un número. En ese orden, porque el verbo es lo primero donde cae la vista.',
          '«Responsable de mejorar la fiabilidad del sistema» se convierte en «Bajé la latencia p99 del checkout de 840 ms a 210 ms y subí la disponibilidad de 99,2 % a 99,95 % en dos trimestres». El mismo trabajo. La segunda versión dice el tamaño del sistema, el tipo de problema y la magnitud de la mejora; la primera no contiene nada de eso.',
          'Fíjate en lo que la versión fuerte no hace: no afirma más. Afirma lo mismo con precisión. La precisión es lo que se lee como seniority, y también lo que sobrevive a una entrevista, porque cada número que contiene es uno del que puedes hablar diez minutos.',
        ],
      },
      {
        heading: 'Demuestra nivel con alcance, no con adjetivos',
        paragraphs: [
          'Las palabras «senior», «experto», «amplia experiencia» son gratis. Cualquiera puede escribirlas, así que no aportan información y quien revisa las descuenta por completo.',
          'El alcance no es gratis. Tamaño del equipo, número de usuarios, ingresos gestionados, volumen de peticiones, latencia, disponibilidad, presupuesto, sistemas migrados: son hechos que solo conoce quien hizo el trabajo, y colocan a la persona en una escala comparable.',
          '«Lideré un equipo de 6 personas en pagos durante un aumento de volumen de 3×» dice senior sin usar la palabra, y lo dice de una forma que no puede afirmar quien no lo ha hecho.',
        ],
      },
      {
        heading: 'Qué hacer cuando no tienes ningún número',
        paragraphs: [
          'Mucho trabajo real nunca vino con una métrica. La respuesta no es inventarse una —una cifra falsa es lo más peligroso que puedes poner en un currículum, porque te van a preguntar por ella—, pero casi siempre tienes más de lo que crees.',
          'Prueba a contar en vez de medir. ¿Cuántas personas, equipos, servicios, países, clientes o versiones? Prueba el antes y el después: qué era cierto cuando llegaste y qué lo era cuando te fuiste. Prueba la frecuencia: diario, semanal, por despliegue. Prueba la duración: cuánto tardaba antes, cuánto después.',
          'Si aun así no sale nada, escribe la línea con detalles concretos y sin número. «Migré 14 servicios a despliegues en contenedores» es fuerte sin ningún porcentaje. Una línea vaga con una estadística inventada es mucho peor que una línea concreta sin ella.',
        ],
      },
      {
        heading: 'Las expresiones que hacen que un texto parezca generado',
        paragraphs: [
          'Ciertas palabras han sido tan absorbidas por las herramientas de escritura automática y las plantillas que ahora señalan lo contrario del esfuerzo: «aproveché», «lideré iniciativas de vanguardia», «apasionado por», «orientado a resultados», «jugador de equipo dinámico».',
          'Nunca informaron de nada, pero antes solo estaban vacías. Ahora se leen como un documento que no escribió nadie, y esa impresión sale mucho más cara en 2026 de lo que salía hace cinco años.',
        ],
      },
    ],
    outro:
      'Esta es la parte de la reescritura que hacen posible las preguntas. Resume Graph no puede cuantificar una línea que tú no le has cuantificado, así que cuando falta una cifra y la oferta la pide, te lo pregunta con una frase sencilla. Y cuando no tienes el número, escribe la versión concreta más fuerte posible y deja la afirmación sin cuantificar en lugar de inventarse un dato que luego tendrías que defender.',
  },

  keywords: {
    title:
      'Palabras clave en el currículum: usa las de la oferta, no las tuyas',
    description:
      'Por qué «pipelines de datos» pierde contra «ETL» aunque signifiquen lo mismo, cómo funciona de verdad la búsqueda de quien recluta, y cómo usar palabras clave sin saturar.',
    lede: 'Escribe «pipelines de datos» donde la oferta dice «ETL» y apareces como un hueco, con exactamente la misma experiencia detrás.',
    sections: [
      {
        heading:
          'Las palabras clave importan, pero no por lo que te han contado',
        paragraphs: [
          'La versión habitual es que un filtro revisa tu currículum buscando términos obligatorios y lo descarta si faltan demasiados. No es lo que pasa. Casi nada te descarta automáticamente por una palabra clave que falte.',
          'Lo que pasa es más silencioso. Jobscan informa de que el 99,7 % de quienes reclutan usan filtros en su ATS para encontrar candidaturas. Alguien abre el sistema, escribe los dos o tres términos que definen el puesto y revisa lo que sale. Una búsqueda que no coincides es una búsqueda en la que no apareces.',
          'No te rechazan: nunca te ven. La distinción importa porque cambia el objetivo: no se trata de pasar un examen, sino de ser encontrable.',
        ],
      },
      {
        heading: 'La búsqueda compara cadenas, no significados',
        paragraphs: [
          'Quien busca «ETL» no obtiene tu resultado de «pipelines de datos». Una persona que lea ambos diría que son lo mismo. El índice de búsqueda no lee: compara.',
          'Por eso la forma literal que usa la oferta vale más que el sinónimo mejor elegido. Si la oferta dice «K8s», te está diciendo qué va a escribir quien recluta. Si dice «Kubernetes», esa es la cadena. Si en distintas partes usa las dos, usa las dos.',
          'La forma limpia de cubrir unas siglas y su desarrollo es escribirlo una vez como «K8s (Kubernetes)». Coincides con cualquiera de las dos búsquedas, lo has dicho una sola vez y se lee como una frase normal y no como una lista de cosas metidas a presión.',
        ],
      },
      {
        heading: 'Dónde deben ir las palabras clave',
        paragraphs: [
          'Una lista de habilidades agrupada y cerca del principio hace el trabajo directo: es donde se mira para confirmar rápido una coincidencia, y donde los términos aparecen en su forma simple.',
          'Pero una lista sola es evidencia débil. La colocación más fuerte es dentro de las líneas de experiencia, en una frase donde la habilidad hace algo: «Migré 14 servicios a despliegues en contenedores sobre Kubernetes» vale más que la palabra Kubernetes en una lista, porque demuestra en lugar de afirmar.',
          'Lo ideal es tener las dos. La lista te hace encontrable; la línea te hace creíble.',
        ],
      },
      {
        heading: 'Por qué saturar sale mal',
        paragraphs: [
          'Como la búsqueda compara cadenas, tienta añadir todos los términos posibles. Fallan dos cosas. El bloque de palabras clave acaba leyéndolo una persona, y un muro de tecnologías sin contexto se lee como relleno. Y un currículum que coincide con todas las búsquedas coincide también con las que no debería, lo que genera conversaciones para las que no vas preparado.',
          'Las barras de nivel y los años por habilidad tienen el mismo problema con otra forma. Ocupan espacio, se procesan mal y quien revisa las ignora, porque un cuatro sobre cinco autoevaluado no significa nada.',
          'La regla dura que hay debajo de todo esto: incluye solo una habilidad por la que podrías responder. Una palabra clave que no puedes sostener no es una ventaja, es un mal rato con fecha.',
        ],
      },
    ],
    outro:
      'Resume Graph toma las formas literales de la propia oferta en vez de adivinarlas, y solo usa una habilidad que pueda sustentar en tu currículum o en tus respuestas. Un requisito que no puede sostener con esas dos fuentes se te informa como no cubierto en lugar de escribirse: así, las palabras clave del documento final son de las que puedes hablar.',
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
    title: 'Los seis segundos del reclutador: qué mira de verdad',
    description:
      'La investigación con seguimiento ocular midió cuánto tiempo se dedica a un currículum y el recorrido exacto que hace la mirada. Qué significa eso para el primer tercio de tu página.',
    lede: 'La primera pasada por tu currículum no es una lectura. Es la decisión de si va a haber una.',
    sections: [
      {
        heading: 'Los seis segundos son una medición, no una forma de hablar',
        paragraphs: [
          'En 2012, Ladders puso software de seguimiento ocular a personas de selección mientras cribaban currículums y midió una media de unos seis segundos por documento antes de decidir si lo conservaban. Repitió el estudio en 2018 con mejor instrumental y midió 7,4 segundos.',
          'Seis o siete segundos no dan para leer una página. Dan, más o menos, para comprobar cuatro o cinco cosas. Cuáles son esas cuatro o cinco es la parte útil del hallazgo.',
        ],
      },
      {
        heading: 'El recorrido que hace la mirada',
        paragraphs: [
          'El seguimiento mostró una ruta constante. La atención iba primero al cargo y la empresa actuales. Luego al cargo y la empresa anteriores. Después a la derecha, a las fechas, para ver si la progresión tenía sentido. Y por último abajo, a la formación. Solo después empezaba algo parecido a leer, y solo en los currículums que habían sobrevivido.',
          'Ese recorrido es una secuencia de preguntas: ¿esta persona hace lo que estamos contratando?, ¿lleva suficiente tiempo haciéndolo?, ¿hay algún hueco o patrón que deba preocuparme?, ¿cumple el mínimo? Tu currículum responde a esas cuatro preguntas lo hayas diseñado para ello o no.',
        ],
      },
      {
        heading: 'Qué va en el primer tercio',
        paragraphs: [
          'Todo lo que responde a esas preguntas. Tu puesto objetivo debe verse de inmediato y usar el lenguaje de la oferta: si buscan un «Ingeniero Backend Staff» y tu titular dice «Desarrollador de Software», has añadido un paso de traducción a un proceso de seis segundos.',
          'El resumen, si lo usas, debe ser de dos o tres líneas que digan el puesto objetivo y la evidencia más fuerte que tienes para él. Un resumen que podrías haber escrito antes de leer la oferta está desperdiciando el espacio más valioso de la página.',
          'Y el puesto más relevante debe ir primero, con sus líneas más relevantes primero dentro de él. El orden cronológico inverso resuelve esto para la mayoría, pero no para todo el mundo: si tu trabajo actual es menos relevante que el anterior, pon delante las líneas que importan en vez de empezar por lo más reciente pero menos aplicable.',
        ],
      },
      {
        heading: 'Por qué el formato es parte de la respuesta',
        paragraphs: [
          'El mismo estudio encontró que los currículums con maquetación recargada, poco espacio en blanco y varias columnas perdían la atención, mientras que los de maquetación simple y encabezados claros la retenían. En una pasada de seis segundos, quien tiene que buscar tu cargo ya ha gastado el presupuesto antes de encontrar nada.',
          'No es un problema de diseño, es de navegación, y la solución es aburrida: encabezados claros, estructura consistente y suficiente espacio en blanco para que la vista encuentre lo siguiente sin esfuerzo.',
        ],
      },
      {
        heading: 'La consecuencia incómoda',
        paragraphs: [
          'Si la primera pasada solo llega al primer tercio, puede que una tercera línea excelente de tu segundo puesto no se lea nunca. Ser exhaustivo no te ayuda. Ordenar, sí.',
          'Eso es difícil con un único currículum genérico, porque el orden correcto es distinto para cada oferta. Es el argumento más fuerte que existe a favor de adaptar: no para decir cosas distintas, sino para poner las cosas ciertas en otro orden.',
        ],
      },
    ],
    outro:
      'Como Resume Graph trabaja contra una oferta concreta, puede ordenar para esa oferta y poner delante la experiencia y las líneas que responden a las preguntas de ese puesto. Es lo único que un currículum único enviado a todas partes no puede hacer, por bueno que sea.',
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
    title: 'Secciones del currículum: qué incluir, qué quitar y en qué orden',
    description:
      'El orden de secciones que se espera, las secciones que te están costando espacio y por qué un encabezado creativo puede romper cómo se archiva tu currículum.',
    lede: 'Quien revisa busca una forma que reconoce. Todo lo que le obliga a buscar gasta la atención que necesitabas para el contenido.',
    sections: [
      {
        heading: 'El orden que funciona, y por qué es ese',
        paragraphs: [
          'Datos de contacto. Un titular o resumen breve, opcional. Una lista de habilidades agrupada. Experiencia en orden cronológico inverso. Formación. Certificaciones, si son relevantes.',
          'No es tradición arbitraria. Es más o menos el orden de las preguntas de quien revisa: cómo te localizo, qué eres, qué sabes hacer, dónde lo has hecho, cuál es tu base. Cada sección responde a la siguiente pregunta, y por eso salirse del orden cuesta más de lo que parece.',
          'También importa por lo mecánico. Los ATS segmentan el currículum reconociendo encabezados convencionales. «Experiencia» se reconoce; «Mi trayectoria» no, y todo lo que va debajo puede quedar archivado como texto sin categoría.',
        ],
      },
      {
        heading:
          'El resumen es el espacio peor aprovechado de casi todos los currículums',
        paragraphs: [
          'El resumen ocupa la posición más valiosa de la página —la que se lee en la primera pasada— y la mayoría están rellenos de una frase que podría ser de cualquiera: profesional orientado a resultados con trayectoria probada aportando valor en entornos dinámicos.',
          'Un resumen se gana su sitio solo si es específico del puesto al que te postulas. Dos o tres líneas: el puesto objetivo y la evidencia más fuerte que tienes para él. Si pudieras mandar el mismo resumen a otra oferta sin tocarlo, no está haciendo su trabajo, y te iría mejor borrándolo y empezando la experiencia más arriba.',
        ],
      },
      {
        heading: 'Qué dejar fuera',
        paragraphs: [
          'El objetivo profesional. Le cuenta a la empresa lo que tú quieres, en el espacio donde está decidiendo si tú eres lo que quiere ella. La oferta ya dejó claro cuál es el puesto.',
          '«Referencias disponibles a petición.» Todo el mundo lo sabe. Gasta una línea en no decir nada.',
          'Una foto, tu fecha de nacimiento, estado civil, nacionalidad o dirección completa. En muchos mercados introducen un riesgo de discriminación que las empresas no quieren tener archivado, y algunas descartan directamente un currículum con foto por ese motivo. Con la ciudad y el país basta.',
          'Barras de habilidades, estrellas y porcentajes de dominio. Se procesan mal, ocupan espacio y un 4/5 autoevaluado en Python no le dice nada accionable a nadie.',
        ],
      },
      {
        heading: 'Dónde va la formación',
        paragraphs: [
          'Debajo de la experiencia, en cuanto tengas alguna. Alguien recién titulado puede ponerla primero porque es lo más fuerte que tiene; tres años después deja de serlo y pasa a ser un trámite que se comprueba al final, que es justo donde el seguimiento ocular muestra que se busca.',
          'Que sea breve: institución, titulación, año. Las asignaturas y las notas dejan de ser relevantes casi de inmediato, salvo en sectores que las piden expresamente.',
        ],
      },
    ],
    outro:
      'Todos los currículums que escribe Resume Graph siguen este orden, y el resumen se reescribe para la oferta concreta en lugar de arrastrarse igual, que es la única forma de que un resumen valga el espacio que ocupa.',
  },

  'dates-voice': {
    title:
      'Fechas, tiempo verbal y voz en el currículum: los detalles que se notan',
    description:
      'Orden cronológico inverso, fechas sin ambigüedad, tiempo verbal por puesto y por qué la palabra «yo» no va en un currículum. Reglas pequeñas, efecto acumulado.',
    lede: 'Ninguna de estas te va a conseguir una entrevista por sí sola. Juntas son la diferencia entre un documento que se lee como pensado y uno que se lee como montado.',
    sections: [
      {
        heading: 'Cronológico inverso, casi siempre',
        paragraphs: [
          'El puesto más reciente primero, en todas las secciones. Es lo que se espera, el seguimiento ocular muestra que se comprueba tu cargo actual antes que nada, y cualquier otro orden obliga a averiguar qué se está mirando.',
          'El currículum funcional —agrupar logros por temas en vez de por puesto— se recomienda a veces para cambios de sector o para huecos. Úsalo con cuidado. Quien revisa con experiencia sabe que suele usarse para tapar una cronología, así que puede atraer justo el escrutinio que querías evitar. Un currículum cronológico con una línea honesta sobre el hueco suele funcionar mejor.',
        ],
      },
      {
        heading: 'Un solo formato de fecha, sin ambigüedad',
        paragraphs: [
          'Usa AAAA-MM, y «Presente» para el puesto en el que sigues. Mantenlo idéntico en toda la página.',
          'La razón es que 03/04/2024 significa marzo en Estados Unidos y abril en casi todo el resto, y un lector automático no tiene forma de resolverlo. Una fecha que no se puede procesar se convierte en un historial que no se puede procesar, y un historial que el sistema no lee es uno por el que no puede ordenarte en una búsqueda.',
          'Incluye meses, no solo años. «2022–2024» pueden ser veinticuatro meses o trece, y quien revisa asumirá la lectura corta cuando esté siendo prudente.',
        ],
      },
      {
        heading: 'Tiempo verbal según el puesto',
        paragraphs: [
          'Presente para el puesto actual, pasado para todo lo anterior. Es una señal pequeña que hace dos cosas: dice de inmediato cuál es el puesto actual, y se lee como un documento escrito y no pegado a trozos.',
          'Mezclar tiempos dentro de un mismo puesto es el error habitual, casi siempre porque las líneas se copiaron de sitios distintos a lo largo de los años. Es el tipo de detalle que nadie nota conscientemente y todo el mundo registra sin darse cuenta.',
        ],
      },
      {
        heading: 'Nada de primera persona, y el verbo delante',
        paragraphs: [
          'La convención del currículum omite el «yo» y el «mi». No es una regla de gramática, es de densidad. «Yo era responsable de liderar la migración de nuestros servicios» son once palabras para decir lo que «Migré 14 servicios» dice en tres, y la versión de tres empieza por el verbo, que es la palabra que busca una vista que escanea.',
          'Empezar cada línea con un verbo de acción fuerte también produce un margen izquierdo visualmente consistente, y eso hace la lista escaneable de un vistazo. Vale más de lo que parece cuando te están dando seis segundos.',
        ],
      },
    ],
    outro:
      'Resume Graph aplica estas reglas de forma mecánica, que es el lugar correcto para algo fácil de enunciar y fácil de olvidar. Normaliza las fechas, ajusta el tiempo verbal al puesto y reescribe cada línea para que empiece por el verbo.',
  },

  length: {
    title: '¿Cuánto debe medir un currículum? Qué encontró la investigación',
    description:
      'Una página o dos, decidido por evidencia y no por folclore, incluido un estudio con 482 personas de selección que contradice el consejo que suele darse.',
    lede: 'La extensión no es una decisión de formato. Es la prueba de criterio más visible de la página, y por eso la regla de la página única ha sobrevivido mucho después de que la evidencia dejara de sostenerla.',
    sections: [
      {
        heading: 'Qué encontró la investigación',
        paragraphs: [
          'ResumeGo hizo una simulación de contratación con 482 personas de selección, responsables de contratación y profesionales de recursos humanos, sobre 7.712 elecciones de currículum. Preferían un currículum de dos páginas 2,3 veces más que uno de una sola. Y le dedicaban bastante más tiempo: unos cuatro minutos frente a dos y medio.',
          'El resultado se mantuvo donde menos se esperaría. Para puestos de entrada, seguían prefiriendo dos páginas 1,4 veces más.',
          'Es un resultado genuinamente sorprendente, y va en contra del consejo que se lleva dando veinte años.',
        ],
      },
      {
        heading: 'Por qué la regla de la página única sigue viva',
        paragraphs: [
          'Porque una simulación no es un martes por la mañana. Pedir que se elija entre dos currículums es una tarea distinta de cribar doscientas candidaturas antes de comer, y los seis segundos de la primera pasada son una restricción real que una comparación pausada no reproduce.',
          'Hay además un efecto de selección que conviene nombrar. Los currículums largos no son mejores por ser largos: son mejores cuando la página extra contiene evidencia relevante. Una segunda página con más relleno no da el mismo resultado, y el estudio no probó eso.',
          'Así que la postura honesta no es «dos páginas es lo correcto». Es que una segunda página no es el problema que suele describirse, siempre que se gane su sitio.',
        ],
      },
      {
        heading: 'Una regla que puedes aplicar de verdad',
        paragraphs: [
          'La regla que aplica Resume Graph es la conservadora: una página con menos de unos diez años de experiencia, dos a partir de ahí. Con la evidencia de arriba, puede que se quede corta para parte de la gente a mitad de carrera, y preferimos decirlo a fingir que la cuestión está zanjada.',
          'La prueba más útil no va de número de páginas. Para cada línea de la página, pregúntate si sostiene el puesto al que te postulas. Si no lo sostiene, está compitiendo con las que sí. Esa pregunta tiene respuesta clara cuando tienes una oferta concreta delante, y no tiene ninguna cuando escribes un currículum general para nadie en particular.',
        ],
      },
      {
        heading: 'Qué recortar primero',
        paragraphs: [
          'Los puestos de hace más de quince años, salvo que sean directamente relevantes: una línea cada uno, o un único bloque de «Experiencia anterior».',
          'Las funciones que se repiten entre puestos. Si tres roles dicen que gestionabas stakeholders, quédate con el más fuerte y borra el resto.',
          'Las tecnologías por las que no querrías que te entrevistaran. Todo lo que sea función y no resultado. Y el objetivo profesional, la línea de referencias y las barras de habilidades, que nunca se estaban ganando el espacio.',
        ],
      },
    ],
    outro:
      'Adaptar es lo que hace que el recorte se pueda decidir. Con una oferta concreta delante, «¿esto sostiene el puesto objetivo?» tiene respuesta para cada línea, que es justo lo que le falta a un currículum genérico y por lo que decidir qué quitar es tan difícil sin ella.',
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
