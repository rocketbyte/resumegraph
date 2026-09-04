import type { SiteCopy } from './locale.js';
import type { FaqEntry } from './content.js';

/**
 * The Spanish site.
 *
 * Written, not translated word-for-word. "Recruiter-grade matching" has no
 * literal Spanish equivalent that a reader would say out loud, and a page that
 * reads as a translation reads as a product that was not built for you. The
 * argument, the order and the honesty are identical; the sentences are Spanish
 * sentences.
 *
 * Neutral Latin American Spanish, and `tú` rather than `usted` — the audience is
 * people looking for work, and the English page addresses them directly too.
 * "Currículum" over "CV" or "resumé": it is the word that carries across the
 * whole region.
 *
 * The same copy rule binds this file as binds the English one: every claim must
 * be something the product does. No testimonials, no customers, no counts.
 */

function esFaq(freeLimit: number): FaqEntry[] {
  const allowance =
    freeLimit === 1
      ? 'un currículum adaptado'
      : `${freeLimit} currículums adaptados`;
  return [
    {
      q: '¿En qué se diferencia de pedirle a un chatbot que reescriba mi currículum?',
      a: 'Un chatbot solo tiene la página que le pegas, así que puede repetir tu currículum o adornarlo, y no sabe qué evalúa el puesto. Resume Graph primero te hace unas preguntas cortas —las que haría un buen reclutador sobre el trabajo detrás de cada línea— y luego escribe a partir de tu currículum más tus respuestas. Por eso el documento final es lo bastante concreto para pasar el filtro y sostenerse en la conversación que viene después.',
    },
    {
      q: '¿Cuánto tarda un currículum adaptado?',
      a: 'Unos diez minutos, y la mayor parte la pasas escribiendo tú. El análisis y la redacción toman menos de dos minutos entre los dos; el resto son unas pocas preguntas que respondes en una o dos frases cada una.',
    },
    {
      q: '¿El resultado pasa los filtros ATS?',
      a: 'Sí, y por construcción. Una sola columna, sin tablas ni gráficos, orden de secciones estándar, fechas AAAA-MM y las palabras clave tal como las escribe la oferta. Puedes copiarlo como texto plano y sobrevive a cualquier lector automático.',
    },
    {
      q: '¿Qué pasa con mi currículum y mis respuestas?',
      a: 'Se guardan de forma privada en tu cuenta y se usan únicamente para producir tus propios currículums y cartas de presentación. Nunca se comparten, nunca se venden y nunca se usan para entrenar ningún modelo.',
    },
    {
      q: '¿Necesito tarjeta para empezar?',
      a: `No. El plan gratuito te da ${allowance} al mes, sin tarjeta y sin cuenta regresiva de prueba.`,
    },
    {
      q: '¿Cuántas preguntas me va a hacer?',
      a: 'Solo las que necesita: una por cada requisito que tu currículum todavía no cubre, y ninguna por los que ya cubre bien. A un currículum que ya se acerca a la oferta casi no le pregunta nada. No hay nada que preparar ni ningún formulario que llenar: cada pregunta es una frase sencilla que respondes con tus palabras.',
    },
    {
      q: '¿Puedo solo crear y editar un currículum, sin adaptarlo?',
      a: 'Sí. Las plantillas, la edición y la exportación están incluidas en todos los planes, incluido el gratuito, y cuestan muy poco. Adaptar el currículum a una oferta concreta es para lo que está hecho el producto, y es donde vas a notar la diferencia.',
    },
    {
      q: '¿También escribe la carta de presentación?',
      a: 'Sí, a partir de un currículum ya adaptado y de las mismas respuestas, para que la carta y el currículum cuenten una sola historia sobre el mismo puesto.',
    },
  ];
}

export const ES: SiteCopy = {
  lang: 'es',
  tagline:
    'Currículums adaptados con criterio de reclutador, para cada puesto al que apliques.',
  description:
    'Resume Graph lee la oferta como la lee un equipo de contratación, te hace unas preguntas cortas sobre el trabajo detrás de tus líneas y escribe un currículum adaptado a ese puesto, aplicando las convenciones que revisan los reclutadores y los sistemas ATS en 2026.',
  faqEntries: esFaq,
  problem: [
    {
      title: 'Cada oferta evalúa con sus propias palabras',
      body: 'Escribe “pipelines de datos” donde la oferta dice “ETL” y apareces como un hueco, con la misma experiencia detrás.',
    },
    {
      title: 'Tu mejor trabajo nunca llega a la página',
      body: 'El alcance que tuviste, los números que moviste. Escrito una vez para todos, todo eso queda implícito.',
    },
    {
      title: 'Los lectores automáticos descartan lo que no entienden',
      body: 'Columnas, tablas, iconos. El sistema los pierde en silencio, y con ellos todo lo que pusiste dentro.',
    },
  ],
  coverageLabel: { strong: 'Sólido', partial: 'Parcial', none: 'Hueco' },
  requirementMock: {
    posting: 'Ingeniero Backend Senior · Pagos',
    meta: '4 requisitos',
    rows: [
      {
        kind: 'Imprescindible',
        text: 'Sistemas distribuidos en producción',
        coverage: 'strong',
      },
      {
        kind: 'Imprescindible',
        text: 'Experiencia en pagos o contabilidad',
        coverage: 'partial',
      },
      {
        kind: 'Imprescindible',
        text: '5+ años liderando un equipo distribuido',
        coverage: 'none',
      },
      { kind: 'Deseable', text: 'Terraform', coverage: 'none' },
    ],
  },
  interviewMock: {
    title: 'Preguntas rápidas',
    progress: 'Pregunta 2 de 5',
    question:
      'Mencionas que mejoraste la fiabilidad del sistema. ¿Qué cambió exactamente, y cuánto?',
    answerLabel: 'Tu respuesta',
    answer:
      'Bajamos la latencia p99 del checkout de 840 ms a 210 ms en dos trimestres, y subimos la disponibilidad de 99,2 % a 99,95 %.',
    note: 'Con eso basta: esto entra directo en tu currículum.',
  },
  auditMock: {
    rows: [
      {
        state: 'ok',
        text: 'Reescribimos 4 líneas para <em>“responsable de la fiabilidad en producción”</em>',
      },
      {
        state: 'ok',
        text: 'Evidenciamos <em>Terraform</em>, desde tus respuestas',
      },
      {
        state: 'gap',
        text: 'Por reforzar: <em>5+ años liderando un equipo distribuido</em>',
      },
    ],
    foot: 'Te lo informamos para que sepas en qué trabajar.',
  },
  documentMock: {
    name: 'S. G.',
    role: 'Ingeniero Backend Senior · Remoto',
    pills: ['Una columna', 'Apto para ATS', 'Adaptado a este puesto'],
    bullets: [
      'Bajé la latencia p99 del checkout de 840 ms a 210 ms; disponibilidad de 99,2 % a 99,95 %',
      'Lideré un equipo de 6 personas en pagos durante un aumento de volumen de 3×',
    ],
    receipt: '4 requisitos evidenciados · 1 por reforzar',
    label:
      'Ejemplo de un currículum adaptado terminado: un documento de una sola columna con dos logros cuantificados y una nota que informa cuatro requisitos evidenciados y uno por reforzar',
  },
  showcase: [
    {
      figure: 'requirements',
      step: '01',
      time: 'Unos segundos',
      title: 'Pega la oferta.',
      body: 'Vuelve convertida en la lista de requisitos con los que realmente te evalúan, cada uno contrastado con el currículum que ya tienes.',
      label:
        'Ejemplo: una oferta de empleo dividida en cuatro requisitos, cada uno marcado como imprescindible o deseable y contrastado con el currículum como sólido, parcial o hueco',
    },
    {
      figure: 'interview',
      step: '02',
      time: 'Cinco minutos',
      title: 'Responde un par de preguntas.',
      body: 'Solo donde la oferta pide algo que tu currículum todavía no muestra. Lenguaje sencillo, tus propias palabras, nada que preparar.',
      label:
        'Ejemplo: una pregunta corta sobre una afirmación de fiabilidad, respondida por la persona con cifras concretas de latencia y disponibilidad',
    },
    {
      figure: 'audit',
      step: '03',
      time: 'Menos de dos minutos',
      title: 'Recibe el currículum y las cuentas claras.',
      body: 'Un documento limpio de una sola columna escrito según las convenciones de reclutamiento de 2026, más qué cambió y qué conviene reforzar.',
      label:
        'Ejemplo de informe de coincidencia: dos requisitos evidenciados por la reescritura y uno señalado como pendiente de reforzar',
    },
  ],
  footerColumns: [
    {
      title: 'Producto',
      links: [
        { text: 'Por qué adaptar', href: '/es#problema' },
        { text: 'Cómo funciona', href: '/es#como' },
        { text: 'Precios', href: '/es#precios' },
        { text: 'Preguntas', href: '/es#faq' },
        { text: 'Blog', href: '/es/blog' },
      ],
    },
    {
      title: 'Empezar',
      links: [
        { text: 'Abrir la app', href: '%APP_URL%' },
        { text: 'Adaptar un currículum gratis', href: '%APP_URL%' },
        { text: 'Afiliados', href: '/es/afiliados' },
      ],
    },
    {
      title: 'Legal',
      links: [
        { text: 'Privacidad', href: '/es/privacidad' },
        { text: 'Términos', href: '/es/terminos' },
      ],
    },
  ],
  ui: {
    termTabs: { monthly: 'Mensual', quarterly: 'Trimestral', annual: 'Anual' },
    billingPeriodFor: (plan) => `Periodo de facturación de ${plan}`,
    perMonth: '/ mes',
    billedEvery: (amount, every) => `${amount} facturados cada ${every}`,
    saving: (amount, percent) =>
      `Ahorras ${amount} (${percent} %) frente al pago mensual`,
    savingBase: 'La tarifa con la que se comparan los demás periodos.',
    mostPopular: 'Más popular',
    noSubscription: 'Sin suscripción',
    everythingIn: (plan) => `Todo lo de ${plan}, más`,
    startOn: (plan) => `Empezar con ${plan}`,
    creditsBilled: (min) =>
      `Compra los que necesites, desde ${min}. Pagas una sola vez.`,
    creditsCta: 'Elegir cuántos',
    perResume: 'por currículum',
    month: 'mes',
    months: (n) => `${n} meses`,
    langSwitchLabel: 'View in English',
  },
  affiliate: {
    tierTitle: (days) => `Se suscriben en los primeros ${days} días`,
    tierBody: (percent) =>
      `Ganas el ${percent} % de todo lo que paguen, mientras sigan suscritos. La tarifa se fija cuando se suscriben y nunca baja.`,
    afterTitle: (days) => `Se suscriben después del día ${days}`,
    afterBody:
      'La referencia sigue contando, con la tarifa estándar y mientras sigan suscritos.',
    example: (amount, every, plan) =>
      `${amount} cada ${every}, mientras sigan en ${plan}`,
    note: (plan, price, every) =>
      `Calculado sobre ${plan} a ${price} cada ${every} — el plan y el precio de la`,
  },
};
