// data.js — Exercise database, workout plans, and weight suggestion logic

const GymData = (() => {

  /* ─────────────────────────────────────────
     WEIGHT SUGGESTION FACTORS
     Percentage of body weight per category
  ───────────────────────────────────────── */
  const WEIGHT_FACTORS = {
    squat:        { beginner: 0.50, intermediate: 0.80, advanced: 1.30 },
    deadlift:     { beginner: 0.60, intermediate: 1.00, advanced: 1.50 },
    bench:        { beginner: 0.40, intermediate: 0.70, advanced: 1.10 },
    hip_thrust:   { beginner: 0.45, intermediate: 0.80, advanced: 1.20 },
    row:          { beginner: 0.35, intermediate: 0.60, advanced: 0.90 },
    overhead:     { beginner: 0.25, intermediate: 0.45, advanced: 0.70 },
    pull:         { beginner: 0.30, intermediate: 0.55, advanced: 0.85 },
    press_machine:{ beginner: 0.40, intermediate: 0.65, advanced: 1.00 },
    curl:         { beginner: 0.12, intermediate: 0.20, advanced: 0.30 },
    extension:    { beginner: 0.12, intermediate: 0.20, advanced: 0.30 },
    lateral:      { beginner: 0.05, intermediate: 0.09, advanced: 0.14 },
    shrug:        { beginner: 0.30, intermediate: 0.50, advanced: 0.80 },
    calf:         { beginner: 0.50, intermediate: 0.80, advanced: 1.20 },
    lunge:        { beginner: 0.20, intermediate: 0.35, advanced: 0.55 },
    cable:        { beginner: 0.15, intermediate: 0.25, advanced: 0.40 },
    bodyweight:   { beginner: 0,    intermediate: 0,    advanced: 0    },
    cardio:       { beginner: 0,    intermediate: 0,    advanced: 0    },
  };

  /* ─────────────────────────────────────────
     EXERCISE LIBRARY
  ───────────────────────────────────────── */
  const EXERCISES = {

    // ── PECHO ──
    'press-banca-plano': {
      id: 'press-banca-plano',
      name: 'Press Banca Plano',
      muscles: ['Pecho', 'Tríceps', 'Deltoides anterior'],
      imageUrl: 'images/press-banca-plano.png',
      type: 'compound', weightCategory: 'bench',
      instructions: [
        'Recuéstate en el banco con los pies apoyados en el suelo.',
        'Agarra la barra con manos ligeramente más anchas que los hombros.',
        'Baja la barra de forma controlada hasta el pecho (2-3 s).',
        'Empuja explosivamente hacia arriba hasta extender los codos sin bloquearlos.',
        'Mantén las escápulas retraídas y la zona lumbar con una leve curvatura natural.',
      ],
      tips: 'Exhala al empujar. El agarre nunca debe estar en los dedos, sino en la palma.',
    },

    'press-inclinado-mancuerna': {
      id: 'press-inclinado-mancuerna',
      name: 'Press Inclinado Mancuerna',
      muscles: ['Pecho superior', 'Tríceps', 'Hombros'],
      imageUrl: 'images/press-inclinado-mancuerna.png',
      type: 'compound', weightCategory: 'bench',
      instructions: [
        'Inclina el banco entre 30-45°.',
        'Sostén las mancuernas a la altura del pecho, codos a 45° del torso.',
        'Empuja las mancuernas hacia arriba y ligeramente hacia adentro.',
        'Baja lentamente hasta sentir estiramiento en el pecho.',
        'Repite sin que los codos sobrepasen la línea del banco.',
      ],
      tips: 'No cierres las mancuernas al tope; mantén 2-3 cm de separación para proteger las articulaciones.',
    },

    'aperturas-polea': {
      id: 'aperturas-polea',
      name: 'Aperturas en Polea',
      muscles: ['Pecho', 'Deltoides anterior'],
      imageUrl: 'images/aperturas-polea.png',
      type: 'isolation', weightCategory: 'cable',
      instructions: [
        'Ajusta las poleas a la altura del pecho o superior.',
        'Toma un agarre en cada polea, inclínate ligeramente hacia adelante.',
        'Con codos ligeramente flexionados, cruza los cables frente al pecho.',
        'Contrae el pecho 1 segundo en el punto de cruce.',
        'Regresa lentamente al inicio controlando la tensión.',
      ],
      tips: 'El movimiento es de abrazo, no de press. Mantén los codos quietos durante todo el recorrido.',
    },

    'fondos-paralelas': {
      id: 'fondos-paralelas',
      name: 'Fondos en Paralelas',
      muscles: ['Tríceps', 'Pecho', 'Hombros'],
      imageUrl: 'images/fondos-paralelas.png',
      type: 'compound', weightCategory: 'bodyweight',
      instructions: [
        'Agarra las barras paralelas y elévate con los brazos extendidos.',
        'Inclínate ligeramente hacia adelante para activar más pecho.',
        'Dobla los codos y desciende hasta que los hombros estén a la altura de los codos.',
        'Empuja hacia arriba hasta extender los brazos (sin bloquear codos).',
        'Para modo avanzado, cuelga peso con cinturón en la cintura.',
      ],
      tips: 'AMRAP = tantas repeticiones como sea posible con buena técnica. Para el pecho, inclínate; para tríceps, mantente vertical.',
    },

    'press-frances': {
      id: 'press-frances',
      name: 'Press Francés (Barra Z)',
      muscles: ['Tríceps (cabeza larga)'],
      imageUrl: 'images/press-frances.jpg',
      type: 'isolation', weightCategory: 'extension',
      instructions: [
        'Recuéstate en un banco plano sosteniendo la barra Z sobre la frente.',
        'Agarre supino (palmas arriba) al ancho de los hombros.',
        'Mantén los codos fijos apuntando al techo.',
        'Baja la barra doblando solo los codos hasta 2 cm de la frente.',
        'Extiende de vuelta a la posición inicial.',
      ],
      tips: 'Los codos son el eje del movimiento. Si se abren, el ejercicio pierde efectividad.',
    },

    'extension-triceps-polea': {
      id: 'extension-triceps-polea',
      name: 'Extensión de Tríceps (Polea)',
      muscles: ['Tríceps'],
      imageUrl: 'images/extension-triceps-polea.png',
      type: 'isolation', weightCategory: 'cable',
      instructions: [
        'Coloca una cuerda o barra recta en la polea alta.',
        'Agarra el accesorio y lleva los codos al lado del cuerpo.',
        'Empuja hacia abajo extendiendo completamente los codos.',
        'Al llegar al fondo, abre ligeramente los puños hacia afuera (si usas cuerda).',
        'Regresa lentamente controlando la tensión.',
      ],
      tips: 'Los codos deben quedar fijos junto a las costillas durante todo el ejercicio.',
    },

    // ── ESPALDA ──
    'dominadas-pronas': {
      id: 'dominadas-pronas',
      name: 'Dominadas Pronas',
      muscles: ['Dorsal', 'Bíceps', 'Romboides'],
      imageUrl: 'images/dominadas-pronas.png',
      type: 'compound', weightCategory: 'pull',
      instructions: [
        'Agarra la barra con agarre prono (palmas hacia afuera), más ancho que los hombros.',
        'Cuelga con brazos completamente extendidos y escápulas levemente retraídas.',
        'Jala el cuerpo hacia arriba llevando el pecho hacia la barra.',
        'Mantén el core tenso y evita el balanceo.',
        'Baja lentamente hasta el inicio (no te dejes caer).',
      ],
      tips: 'Si no puedes hacer dominadas completas, usa una banda elástica de asistencia o la máquina de pull-assisted.',
    },

    'remo-barra': {
      id: 'remo-barra',
      name: 'Remo con Barra',
      muscles: ['Dorsal', 'Trapecio medio', 'Romboides', 'Bíceps'],
      imageUrl: 'images/remo-barra.png',
      type: 'compound', weightCategory: 'row',
      instructions: [
        'Inclínate hacia adelante con la espalda recta, aproximadamente 45°.',
        'Agarra la barra con agarre prono, manos al ancho de los hombros.',
        'Jala la barra hacia el abdomen bajo manteniendo los codos pegados al cuerpo.',
        'Aprieta las escápulas en la posición superior durante 1 segundo.',
        'Extiende los brazos de vuelta controlando el movimiento.',
      ],
      tips: 'La espalda NO debe redondearse. Mantén el pecho levantado y la vista al frente-suelo.',
    },

    'jalon-cerrado': {
      id: 'jalon-cerrado',
      name: 'Jalón al Pecho Agarre Cerrado',
      muscles: ['Dorsal', 'Bíceps', 'Romboides'],
      imageUrl: 'images/jalon-cerrado.png',
      type: 'compound', weightCategory: 'pull',
      instructions: [
        'Siéntate en la máquina de jalón y agarra la barra con grip supino cerrado.',
        'Inclínate ligeramente hacia atrás (15°) manteniendo el pecho elevado.',
        'Jala la barra hacia la parte superior del pecho.',
        'Mantén los codos apuntando hacia el suelo y cerca del cuerpo.',
        'Regresa lentamente hasta extender completamente los brazos.',
      ],
      tips: 'El agarre cerrado activa más el dorsal central. Piensa en llevar los codos al bolsillo trasero.',
    },

    'jalon-amplio': {
      id: 'jalon-amplio',
      name: 'Jalón al Pecho Agarre Amplio',
      muscles: ['Dorsal superior', 'Teres Mayor', 'Bíceps'],
      imageUrl: 'images/jalon-amplio.png',
      type: 'compound', weightCategory: 'pull',
      instructions: [
        'Agarra la barra del jalón más ancha que los hombros, palmas hacia afuera.',
        'Siéntate bien pegado al asiento, pies planos en el suelo.',
        'Jala hacia la clavícula llevando los codos hacia abajo y atrás.',
        'Aprieta escápulas en el punto inferior durante 1 segundo.',
        'Sube lentamente hasta estirar completamente.',
      ],
      tips: 'El agarre amplio desarrolla el dorsal en anchura. Evita traer la barra detrás de la nuca (riesgo cervical).',
    },

    'remo-sentado-polea': {
      id: 'remo-sentado-polea',
      name: 'Remo Sentado en Polea',
      muscles: ['Dorsal', 'Trapecio', 'Romboides'],
      imageUrl: 'images/remo-sentado-polea.jpeg',
      type: 'compound', weightCategory: 'row',
      instructions: [
        'Siéntate frente a la polea baja y agarra el triángulo con ambas manos.',
        'Mantén la espalda recta y el torso erguido.',
        'Jala el accesorio hacia el abdomen llevando los codos hacia atrás.',
        'Aprieta las escápulas al final del movimiento.',
        'Extiende lentamente los brazos resistiendo el peso.',
      ],
      tips: 'No te inclines hacia atrás para ayudarte; el torso debe permanecer casi vertical.',
    },

    'remo-mancuerna': {
      id: 'remo-mancuerna',
      name: 'Remo con Mancuerna (1 Brazo)',
      muscles: ['Dorsal', 'Romboides', 'Bíceps'],
      imageUrl: 'images/remo-mancuerna.jpeg',
      type: 'compound', weightCategory: 'row',
      instructions: [
        'Apoya una rodilla y la mano del mismo lado sobre un banco.',
        'Con la mano libre sostiene la mancuerna, brazo colgando.',
        'Jala la mancuerna hacia la cadera llevando el codo hacia el techo.',
        'Rota levemente el torso para mayor rango de movimiento.',
        'Baja controladamente hasta estirar completamente el brazo.',
      ],
      tips: 'El codo es el guía. Piensa en "meter el codo al bolsillo trasero" en lugar de "levantar la mano".',
    },

    'remo-inclinado-mancuerna': {
      id: 'remo-inclinado-mancuerna',
      name: 'Remo Inclinado Mancuerna',
      muscles: ['Dorsal', 'Romboides', 'Bíceps'],
      imageUrl: 'images/remo-inclinado-mancuerna.png',
      type: 'compound', weightCategory: 'row',
      instructions: [
        'Inclínate hacia adelante con la espalda recta (30-45°).',
        'Sostén una mancuerna en cada mano con brazos extendidos.',
        'Jala ambas mancuernas hacia las caderas simultáneamente.',
        'Aprieta las escápulas en el tope.',
        'Baja con control.',
      ],
      tips: 'Mantén los abdominales activos para proteger la zona lumbar.',
    },

    'face-pull-polea': {
      id: 'face-pull-polea',
      name: 'Face Pull en Polea',
      muscles: ['Deltoides posterior', 'Trapecio', 'Rotadores externos'],
      imageUrl: 'images/face-pull-polea.png',
      type: 'isolation', weightCategory: 'cable',
      instructions: [
        'Ajusta la polea a la altura de la cara y usa una cuerda doble.',
        'Da un paso atrás sosteniendo la cuerda con ambas manos.',
        'Jala la cuerda hacia la cara, separando las manos al final.',
        'Los codos deben quedar a la altura de los hombros o más arriba.',
        'Regresa lentamente resistiendo el peso.',
      ],
      tips: 'Ejercicio esencial para la salud de los hombros. Úsalo siempre antes o después del press.',
    },

    // ── PIERNAS ──
    'sentadilla-barra': {
      id: 'sentadilla-barra',
      name: 'Sentadilla con Barra',
      muscles: ['Cuádriceps', 'Glúteos', 'Isquiotibiales', 'Core'],
      imageUrl: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'squat',
      instructions: [
        'Coloca la barra en el trapecio superior (baja barra) o parte media (alta barra).',
        'Pies al ancho de los hombros o ligeramente más abiertos, punteras ligeramente hacia afuera.',
        'Desciende como si fueras a sentarte en una silla, rodillas en línea con los pies.',
        'Baja hasta que los muslos queden paralelos al suelo o más abajo.',
        'Empuja a través de los talones para subir, manteniendo el pecho elevado.',
      ],
      tips: 'La rodilla no debe desplomarse hacia adentro. Si las talones se levantan, trabaja la movilidad de tobillo.',
    },

    'sentadilla-goblet': {
      id: 'sentadilla-goblet',
      name: 'Sentadilla Goblet',
      muscles: ['Cuádriceps', 'Glúteos', 'Core'],
      imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'squat',
      instructions: [
        'Sostén una mancuerna o pesa rusa verticalmente a la altura del pecho.',
        'Pies al ancho de los hombros, punteras hacia afuera 30-45°.',
        'Desciende lentamente manteniendo el pecho elevado y la espalda recta.',
        'Los codos empujan las rodillas hacia afuera para mayor apertura.',
        'Empuja desde los talones para volver.',
      ],
      tips: 'Ideal para aprender la mecánica de la sentadilla. El peso frente al cuerpo facilita la postura erguida.',
    },

    'sentadilla-mancuernas': {
      id: 'sentadilla-mancuernas',
      name: 'Sentadilla con Mancuernas',
      muscles: ['Cuádriceps', 'Glúteos', 'Isquiotibiales'],
      imageUrl: 'https://images.unsplash.com/photo-1549060279-7e168fcee0c2?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'squat',
      instructions: [
        'Sostén una mancuerna en cada mano a los costados del cuerpo.',
        'Pies al ancho de los hombros, punteras ligeramente abiertas.',
        'Desciende controladamente hasta paralelo o más abajo.',
        'Mantén el torso erguido durante todo el movimiento.',
        'Empuja desde los talones para volver a la posición inicial.',
      ],
      tips: 'Opción excelente cuando no hay rack o se quiere entrenar con menos carga lumbar.',
    },

    'sentadilla-bulgara': {
      id: 'sentadilla-bulgara',
      name: 'Sentadilla Búlgara',
      muscles: ['Cuádriceps', 'Glúteos', 'Equilibrio'],
      imageUrl: 'https://images.unsplash.com/photo-1434596922112-19c563067271?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'lunge',
      instructions: [
        'Apoya el empeine del pie trasero en un banco a unos 50 cm detrás.',
        'El pie delantero queda adelantado, rodilla sobre el tobillo.',
        'Desciende hasta que la rodilla trasera casi toque el suelo.',
        'Empuja a través del talón del pie delantero para volver.',
        'Mantén el torso erguido, sosteniendo mancuernas a los costados.',
      ],
      tips: 'Uno de los mejores ejercicios para glúteo y cuádriceps unilateral. Requiere equilibrio — empieza sin peso.',
    },

    'prensa-inclinada': {
      id: 'prensa-inclinada',
      name: 'Prensa Inclinada 45°',
      muscles: ['Cuádriceps', 'Glúteos', 'Isquiotibiales'],
      imageUrl: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'press_machine',
      instructions: [
        'Siéntate en la prensa y apoya los pies en la plataforma al ancho de los hombros.',
        'Retira los seguros y desciende la plataforma hasta 90° en la rodilla.',
        'Empuja explosivamente hasta casi extender las rodillas (sin bloquearlas).',
        'Pies más arriba activan más isquiotibiales/glúteos; más abajo, más cuádriceps.',
        'Nunca levantes la zona lumbar del respaldo.',
      ],
      tips: 'La prensa es excelente para manejar grandes cargas con menor riesgo lumbar que la sentadilla.',
    },

    'peso-muerto-rumano': {
      id: 'peso-muerto-rumano',
      name: 'Peso Muerto Rumano',
      muscles: ['Isquiotibiales', 'Glúteos', 'Espalda baja'],
      imageUrl: 'https://images.unsplash.com/photo-1541534741688-6078c8b29629?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'deadlift',
      instructions: [
        'De pie, barra o mancuernas al frente del cuerpo.',
        'Mantén la espalda recta y empuja las caderas hacia atrás al bajar.',
        'Desliza el peso por las piernas hasta sentir tirón en los isquiotibiales.',
        'La barra no llega al suelo — para a la altura de la mitad de la tibia.',
        'Extiende las caderas para volver, apretando glúteos arriba.',
      ],
      tips: 'El movimiento es de "bisagra de cadera", no de sentadilla. Las rodillas se doblan levemente pero son fijas.',
    },

    'peso-muerto-sumo': {
      id: 'peso-muerto-sumo',
      name: 'Peso Muerto Sumo',
      muscles: ['Isquiotibiales', 'Glúteos', 'Aductores'],
      imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'deadlift',
      instructions: [
        'Pies más abiertos que los hombros, punteras muy abiertas.',
        'Agarra la barra al ancho de los hombros (agarre neutral).',
        'Desciende manteniendo la espalda recta, rodillas abriendo hacia afuera.',
        'Empuja el suelo con los pies y extiende caderas y rodillas simultáneamente.',
        'Abre los glúteos y presiona al llegar arriba.',
      ],
      tips: 'Activa más el glúteo y aductores que el peso muerto convencional. Ideal para mujeres que buscan trabajar tren inferior.',
    },

    'peso-muerto-rumano-mancuerna': {
      id: 'peso-muerto-rumano-mancuerna',
      name: 'Peso Muerto Rumano Mancuerna',
      muscles: ['Isquiotibiales', 'Glúteos'],
      imageUrl: 'https://images.unsplash.com/photo-1434596922112-19c563067271?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'deadlift',
      instructions: [
        'Sostén una mancuerna en cada mano frente a los muslos.',
        'Empuja las caderas hacia atrás e inclínate hacia adelante con espalda recta.',
        'Las mancuernas bajan pegadas a las piernas hasta sentir tensión en isquiotibiales.',
        'Extiende caderas para volver apretando los glúteos.',
        'Versión unilateral: sostén una mancuerna y eleva la pierna contraria.',
      ],
      tips: 'La mancuerna permite una postura más neutral de espalda. Buena progresión antes de pasar a barra.',
    },

    'peso-muerto-barra': {
      id: 'peso-muerto-barra',
      name: 'Peso Muerto con Barra',
      muscles: ['Isquiotibiales', 'Glúteos', 'Espalda', 'Core'],
      imageUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'deadlift',
      instructions: [
        'Párate con pies al ancho de las caderas, barra sobre el mediopié.',
        'Agáchate y agarra la barra al ancho de los hombros.',
        'Pecho elevado, espalda plana, caderas más bajas que los hombros.',
        'Empuja el suelo con los pies y extiende caderas y rodillas a la vez.',
        'Mantén la barra pegada al cuerpo durante todo el recorrido.',
      ],
      tips: 'Rey de los ejercicios compuestos. La técnica perfecta tarda semanas en desarrollarse — no apresures el peso.',
    },

    'zancadas-mancuerna': {
      id: 'zancadas-mancuerna',
      name: 'Zancadas con Mancuerna',
      muscles: ['Cuádriceps', 'Glúteos', 'Isquiotibiales'],
      imageUrl: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'lunge',
      instructions: [
        'De pie, mancuernas a los costados, pies juntos.',
        'Da un paso largo hacia adelante con una pierna.',
        'Desciende hasta que la rodilla trasera casi toque el suelo.',
        'La rodilla delantera no debe pasar la punta del pie.',
        'Empuja hacia atrás para regresar y repite con la otra pierna.',
      ],
      tips: 'Puedes hacerlas estáticas o caminando. Las caminando añaden coordinación y mayor rango.',
    },

    'step-up': {
      id: 'step-up',
      name: 'Step-Up en Cajón',
      muscles: ['Cuádriceps', 'Glúteos'],
      imageUrl: 'https://images.unsplash.com/photo-1434596922112-19c563067271?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'lunge',
      instructions: [
        'Colócate frente a un cajón (40-60 cm de altura).',
        'Apoya un pie completamente en el cajón.',
        'Empuja con el talón de la pierna elevada para subir al cajón.',
        'El pie que queda abajo no debe dar impulso.',
        'Baja controladamente y repite.',
      ],
      tips: 'La pierna apoyada en el cajón hace todo el trabajo. No uses la pierna del suelo como trampolín.',
    },

    'extension-cuadriceps': {
      id: 'extension-cuadriceps',
      name: 'Extensión de Cuádriceps',
      muscles: ['Cuádriceps'],
      imageUrl: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&w=800&q=80',
      type: 'isolation', weightCategory: 'press_machine',
      instructions: [
        'Siéntate en la máquina ajustando el cojín sobre el empeine.',
        'Extiende las piernas hasta casi bloquear las rodillas (contracción máxima).',
        'Mantén la contracción 1 segundo en el tope.',
        'Baja de forma controlada — no dejes que el peso caiga.',
        'El torso no debe moverse durante el ejercicio.',
      ],
      tips: 'Aísla perfectamente el cuádriceps. Úsalo como finalizador después de sentadilla o prensa.',
    },

    'gemelos-pie': {
      id: 'gemelos-pie',
      name: 'Elevación de Gemelos de Pie',
      muscles: ['Gastrocnemio', 'Sóleo'],
      imageUrl: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&w=800&q=80',
      type: 'isolation', weightCategory: 'calf',
      instructions: [
        'De pie, apoya la parte delantera del pie en un step o bloque.',
        'Baja los talones tanto como puedas para estirar el gemelo.',
        'Sube en punta de pie lo más alto posible.',
        'Mantén la contracción 1 segundo arriba.',
        'Baja lentamente — la fase de bajada es igual de importante.',
      ],
      tips: 'Los gemelos responden bien al volumen. Series de 15-20 reps con pausa en el tope dan mejores resultados.',
    },

    'sentadilla-salto': {
      id: 'sentadilla-salto',
      name: 'Sentadilla Salto',
      muscles: ['Cuádriceps', 'Glúteos', 'Potencia'],
      imageUrl: 'https://images.unsplash.com/photo-1434596922112-19c563067271?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'bodyweight',
      instructions: [
        'De pie, pies al ancho de los hombros.',
        'Desciende a media sentadilla (90°).',
        'Salta explosivamente lo más alto posible.',
        'Aterriza suavemente amortiguando con las rodillas.',
        'Aterriza en la misma posición de inicio y repite.',
      ],
      tips: 'Aterrizar con las rodillas en colapso varo es la lesión más común. Mantén las rodillas alineadas con los pies al aterrizaje.',
    },

    // ── HOMBROS ──
    'press-militar': {
      id: 'press-militar',
      name: 'Press Militar con Barra',
      muscles: ['Deltoides', 'Tríceps', 'Trapecio'],
      imageUrl: 'https://images.unsplash.com/photo-1581122584612-713f89daa8eb?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'overhead',
      instructions: [
        'De pie o sentado, barra al frente de los hombros, agarre al ancho de los hombros.',
        'Empuja la barra verticalmente por encima de la cabeza.',
        'En la posición superior, la barra queda sobre las muñecas y las muñecas sobre los codos.',
        'Baja lentamente hasta la posición inicial (clavícula).',
        'Mantén el core tenso para proteger la zona lumbar.',
      ],
      tips: 'No arquees la espalda baja. Si lo haces, el peso es demasiado alto o la movilidad de hombros es limitada.',
    },

    'press-arnold': {
      id: 'press-arnold',
      name: 'Press Arnold',
      muscles: ['Deltoides (las 3 cabezas)', 'Tríceps'],
      imageUrl: 'https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'overhead',
      instructions: [
        'Sentado, mancuernas a la altura de los hombros con palmas hacia ti.',
        'Al empujar hacia arriba, rota las palmas hacia afuera (pronación).',
        'Extiende completamente los brazos en el tope.',
        'Al bajar, rota las palmas de vuelta hacia ti.',
        'El movimiento de rotación activa las 3 cabezas del deltoides.',
      ],
      tips: 'Creado por Arnold Schwarzenegger. La rotación es lenta y controlada, no brusca.',
    },

    'elevaciones-laterales': {
      id: 'elevaciones-laterales',
      name: 'Elevaciones Laterales',
      muscles: ['Deltoides lateral'],
      imageUrl: 'https://images.unsplash.com/photo-1541534741688-6078c8b29629?auto=format&fit=crop&w=800&q=80',
      type: 'isolation', weightCategory: 'lateral',
      instructions: [
        'De pie, mancuernas a los costados con codos ligeramente flexionados.',
        'Eleva los brazos hacia los lados hasta la altura de los hombros.',
        'El dedo meñique ligeramente más alto que el pulgar (como verter agua).',
        'Mantén 1 segundo en el tope y baja controladamente.',
        'Evita el balanceo de torso.',
      ],
      tips: 'Usa menos peso del que crees necesitar. El error más común es compensar con movimiento de torso.',
    },

    'pajaros': {
      id: 'pajaros',
      name: 'Pájaros (Deltoides Posterior)',
      muscles: ['Deltoides posterior', 'Romboides'],
      imageUrl: 'https://images.unsplash.com/photo-1595078475328-1ab05d0a6a0e?auto=format&fit=crop&w=800&q=80',
      type: 'isolation', weightCategory: 'lateral',
      instructions: [
        'Inclínate hacia adelante con espalda recta (torso casi paralelo al suelo).',
        'Mancuernas colgando, codos ligeramente flexionados.',
        'Eleva los brazos hacia los lados hasta la altura de los hombros.',
        'Piensa en "abrir las alas" apretando los omóplatos.',
        'Baja lentamente resistiendo la gravedad.',
      ],
      tips: 'El deltoides posterior es clave para la postura. Trabájalo con pajaros y face pulls siempre.',
    },

    'encogimientos-mancuerna': {
      id: 'encogimientos-mancuerna',
      name: 'Encogimientos (Trapecio)',
      muscles: ['Trapecio superior'],
      imageUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80',
      type: 'isolation', weightCategory: 'shrug',
      instructions: [
        'De pie, mancuernas a los costados con agarre neutro.',
        'Eleva los hombros directamente hacia las orejas.',
        'Mantén 1-2 segundos en el tope apretando el trapecio.',
        'Baja lentamente a la posición inicial.',
        'No rotar los hombros — el movimiento es vertical puro.',
      ],
      tips: 'La rotación circular de hombros es un mito. El movimiento correcto es estrictamente vertical.',
    },

    'press-hombro-sentada': {
      id: 'press-hombro-sentada',
      name: 'Press de Hombro Sentada',
      muscles: ['Deltoides', 'Tríceps'],
      imageUrl: 'https://images.unsplash.com/photo-1549060279-7e168fcee0c2?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'overhead',
      instructions: [
        'Siéntate en un banco con respaldo vertical.',
        'Mancuernas a la altura de los hombros, codos a 90°.',
        'Empuja hacia arriba hasta casi extender los codos.',
        'Baja controladamente hasta la posición inicial.',
        'El respaldo te da estabilidad para concentrarte en los hombros.',
      ],
      tips: 'La versión sentada reduce la participación del core, aislando más los hombros.',
    },

    // ── BRAZOS ──
    'curl-barra-z': {
      id: 'curl-barra-z',
      name: 'Curl con Barra Z',
      muscles: ['Bíceps', 'Braquial'],
      imageUrl: 'images/curl-barra-z.png',
      type: 'isolation', weightCategory: 'curl',
      instructions: [
        'De pie, agarra la barra Z con agarre supino al ancho de los hombros.',
        'Codos pegados a los costados durante todo el ejercicio.',
        'Sube la barra curvando solo los codos hasta que los bíceps estén completamente contraídos.',
        'Baja lentamente en 3 segundos hasta extender casi completamente.',
        'No balancees el torso para ayudarte.',
      ],
      tips: 'La barra Z reduce el estrés en las muñecas comparado con la barra recta. Usa plena contracción en el tope.',
    },

    'curl-martillo': {
      id: 'curl-martillo',
      name: 'Curl Martillo',
      muscles: ['Braquiorradial', 'Bíceps'],
      imageUrl: 'images/curl-martillo.png',
      type: 'isolation', weightCategory: 'curl',
      instructions: [
        'De pie, mancuernas a los costados con agarre neutro (palmas enfrentadas).',
        'Sube una o ambas mancuernas sin rotar la muñeca.',
        'El pulgar siempre apunta hacia el techo.',
        'Baja lentamente.',
        'Puedes hacerlo alternando o simultáneo.',
      ],
      tips: 'El curl martillo desarrolla el antebrazo y el braquiorradial, dando más grosor al brazo completo.',
    },

    'curl-scott': {
      id: 'curl-scott',
      name: 'Curl Bíceps (Banco Scott)',
      muscles: ['Bíceps (porción larga)'],
      imageUrl: 'images/curl-scott.png',
      type: 'isolation', weightCategory: 'curl',
      instructions: [
        'Apoya la parte posterior del brazo en el pad del banco Scott.',
        'Agarra la barra o mancuerna con agarre supino.',
        'Sube controladamente hasta contraer completamente el bíceps.',
        'Baja despacio, el banco evita que te puedas ayudar con el cuerpo.',
        'No extiendas completamente al final — mantén tensión constante.',
      ],
      tips: 'El banco Scott es el mejor ejercicio para aislar el bíceps y construir el "pico".',
    },

    'curl-alterno-mancuerna': {
      id: 'curl-alterno-mancuerna',
      name: 'Curl Alterno con Mancuerna',
      muscles: ['Bíceps'],
      imageUrl: 'images/curl-alterno-mancuerna.png',
      type: 'isolation', weightCategory: 'curl',
      instructions: [
        'De pie, mancuernas a los costados con agarre supino.',
        'Sube una mancuerna rotando la palma hacia arriba al subir.',
        'Contrae el bíceps completamente en el tope.',
        'Baja lentamente y repite con el otro brazo.',
        'El torso no debe moverse.',
      ],
      tips: 'Alternar permite concentrarte en cada brazo por separado. La supinación extra activa mejor el bíceps.',
    },

    'curl-biceps-mancuerna': {
      id: 'curl-biceps-mancuerna',
      name: 'Curl de Bíceps (Mancuerna)',
      muscles: ['Bíceps'],
      imageUrl: 'images/curl-biceps-mancuerna.png',
      type: 'isolation', weightCategory: 'curl',
      instructions: [
        'De pie o sentada, mancuernas a los costados.',
        'Sube ambas mancuernas simultáneamente manteniendo codos fijos.',
        'Gira las muñecas al subir para maximizar la contracción del bíceps.',
        'Baja con control en 3 segundos.',
        'Repite.',
      ],
      tips: 'La versión simultánea requiere más estabilidad de core. Empieza sentada si tienes dificultad en el equilibrio.',
    },

    'press-cerrado': {
      id: 'press-cerrado',
      name: 'Press Cerrado con Barra',
      muscles: ['Tríceps', 'Pecho interno', 'Hombros'],
      imageUrl: 'images/press-cerrado.png',
      type: 'compound', weightCategory: 'bench',
      instructions: [
        'Recuéstate en un banco, agarra la barra con manos a ancho de hombros o ligeramente más cerrado.',
        'Baja la barra al pecho con los codos pegados al torso.',
        'Empuja hacia arriba extendiendo los tríceps.',
        'Los codos nunca deben abrirse — eso es lo que activa los tríceps.',
        'Controla la bajada en 2-3 segundos.',
      ],
      tips: 'Agarre demasiado cerrado fuerza las muñecas. Mantén al ancho de hombros como mínimo.',
    },

    'patada-triceps': {
      id: 'patada-triceps',
      name: 'Patada de Tríceps (Polea)',
      muscles: ['Tríceps'],
      imageUrl: 'images/patada-triceps.png',
      type: 'isolation', weightCategory: 'cable',
      instructions: [
        'Inclínate hacia adelante con la polea en la parte baja.',
        'Codo pegado al cuerpo a 90°.',
        'Extiende el brazo hacia atrás hasta bloquear el codo.',
        'Mantén la contracción 1 segundo.',
        'Regresa lentamente sin dejar caer el codo.',
      ],
      tips: 'La polea mantiene tensión constante a diferencia de la versión con mancuerna. Mejor para el pico de tríceps.',
    },

    // ── CORE ──
    'plancha-frontal': {
      id: 'plancha-frontal',
      name: 'Plancha Frontal',
      muscles: ['Core', 'Transverso abdominal', 'Glúteos'],
      imageUrl: 'https://images.unsplash.com/photo-1518310383802-640c2de311b2?auto=format&fit=crop&w=800&q=80',
      type: 'isolation', weightCategory: 'bodyweight',
      instructions: [
        'Apóyate en antebrazos y puntillas de pie.',
        'Cuerpo en línea recta de cabeza a talones.',
        'Activa el abdomen llevando el ombligo hacia la columna.',
        'Aprieta glúteos y cuádriceps simultáneamente.',
        'Respira lentamente manteniendo la tensión.',
      ],
      tips: 'Si las caderas caen o suben, la plancha pierde efectividad. Pide a alguien que te grabe de perfil.',
    },

    'plancha-lateral': {
      id: 'plancha-lateral',
      name: 'Plancha Lateral',
      muscles: ['Oblicuos', 'Core lateral', 'Glúteo medio'],
      imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=800&q=80',
      type: 'isolation', weightCategory: 'bodyweight',
      instructions: [
        'Apóyate en el antebrazo y el borde del pie.',
        'Cuerpo en línea recta de cabeza a pies, caderas elevadas.',
        'El brazo libre puede apoyar en la cadera o extenderse al techo.',
        'Mantén la posición sin dejar caer la cadera.',
        'Repite del otro lado.',
      ],
      tips: 'Para la versión avanzada, eleva el pie superior o apoya en la mano en lugar del antebrazo.',
    },

    'mountain-climbers': {
      id: 'mountain-climbers',
      name: 'Mountain Climbers',
      muscles: ['Core', 'Cardio', 'Hombros'],
      imageUrl: 'https://images.unsplash.com/photo-1434596922112-19c563067271?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'bodyweight',
      instructions: [
        'Posición de plancha con brazos extendidos.',
        'Lleva una rodilla hacia el pecho lo más rápido posible.',
        'Vuelve rápido y lleva la otra rodilla.',
        'Las caderas no deben moverse arriba o abajo.',
        'Mantén el ritmo constante durante el tiempo indicado.',
      ],
      tips: 'La velocidad es clave para el beneficio cardiovascular. Si pierdes la forma, baja el ritmo.',
    },

    'crunch-polea': {
      id: 'crunch-polea',
      name: 'Crunch en Polea (Arrodillado)',
      muscles: ['Recto abdominal', 'Oblicuos'],
      imageUrl: 'https://images.unsplash.com/photo-1549719386-74dfcbf7dbed?auto=format&fit=crop&w=800&q=80',
      type: 'isolation', weightCategory: 'cable',
      instructions: [
        'Arrodíllate frente a la polea alta con la cuerda detrás de la cabeza.',
        'Contrae el abdomen hacia abajo llevando los codos hacia las rodillas.',
        'El movimiento es de "encogerse", no de tirar con los brazos.',
        'Mantén la contracción 1 segundo en el fondo.',
        'Regresa lentamente controlando la tensión.',
      ],
      tips: 'Permite añadir resistencia progresiva al abdomen, algo que los crunches en el suelo no permiten.',
    },

    // ── GLÚTEOS ──
    'hip-thrust': {
      id: 'hip-thrust',
      name: 'Hip Thrust con Barra',
      muscles: ['Glúteo mayor', 'Isquiotibiales', 'Core'],
      imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'hip_thrust',
      instructions: [
        'Apoya la parte alta de la espalda en un banco.',
        'Coloca la barra sobre las caderas (usa un pad protector).',
        'Pies planos en el suelo, al ancho de los hombros.',
        'Empuja las caderas hacia el techo apretando glúteos en el tope.',
        'En la posición superior, muslos paralelos al suelo y core activo.',
      ],
      tips: 'El mejor ejercicio aislado para glúteos. La bascula pélvica al tope (caderas hacia el pecho) activa más el glúteo.',
    },

    'patada-gluteo-polea': {
      id: 'patada-gluteo-polea',
      name: 'Patada de Glúteo (Polea)',
      muscles: ['Glúteo mayor', 'Isquiotibiales'],
      imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=800&q=80',
      type: 'isolation', weightCategory: 'cable',
      instructions: [
        'Conecta el accesorio de tobillo a la polea baja.',
        'Agárrate al marco de la máquina para equilibrio.',
        'Extiende la pierna hacia atrás apretando el glúteo en el tope.',
        'Mantén el torso estático — solo la pierna se mueve.',
        'Regresa lentamente y repite.',
      ],
      tips: 'Usa el glúteo para empujar, no los isquiotibiales. Si sientes más la parte posterior del muslo, baja el peso.',
    },

    'abduccion-banda': {
      id: 'abduccion-banda',
      name: 'Abducción con Banda (Sentada)',
      muscles: ['Glúteo medio', 'Glúteo menor', 'TFL'],
      imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=800&q=80',
      type: 'isolation', weightCategory: 'bodyweight',
      instructions: [
        'Siéntate en un banco con la banda elástica sobre las rodillas.',
        'Abre las rodillas hacia afuera contra la resistencia de la banda.',
        'Mantén la contracción 2 segundos en el tope.',
        'Regresa lentamente sin dejar que la banda cierre las rodillas de golpe.',
        'Mantén los pies planos en el suelo.',
      ],
      tips: 'El glúteo medio previene lesiones de rodilla. Este ejercicio también mejora la estabilidad pélvica.',
    },

    'plancha-abduccion': {
      id: 'plancha-abduccion',
      name: 'Plancha + Abducción Lateral',
      muscles: ['Core', 'Glúteo medio', 'Estabilizadores'],
      imageUrl: 'https://images.unsplash.com/photo-1549060279-7e168fcee0c2?auto=format&fit=crop&w=800&q=80',
      type: 'compound', weightCategory: 'bodyweight',
      instructions: [
        'Posición de plancha lateral apoyada en el antebrazo.',
        'Sin mover las caderas, eleva la pierna superior hacia el techo.',
        'Mantén 1 segundo arriba con el glúteo contraído.',
        'Baja lentamente y repite.',
        'Cambia de lado al terminar la serie.',
      ],
      tips: 'Combina el trabajo de core con el glúteo medio. Perfecto como finalizador de sesión.',
    },

    // ── CARDIO ──
    'cinta-inclinada': {
      id: 'cinta-inclinada',
      name: 'Cinta Inclinada (Caminata)',
      muscles: ['Glúteos', 'Isquiotibiales', 'Cardio'],
      imageUrl: 'https://images.unsplash.com/photo-1518310383802-640c2de311b2?auto=format&fit=crop&w=800&q=80',
      type: 'cardio', weightCategory: 'cardio',
      instructions: [
        'Ajusta la inclinación al 10-15% y la velocidad a 4-6 km/h.',
        'Camina sin agarrarte de las manijas — esto neutraliza el beneficio.',
        'Mantén la espalda recta y los hombros relajados.',
        'El ritmo cardíaco objetivo es 65-70% del máximo.',
        'Mantén el ritmo constante durante el tiempo indicado.',
      ],
      tips: 'La caminata inclinada quema grasa sin el impacto del trote. Excelente finalizador de sesión.',
    },

    'bicicleta-estacionaria': {
      id: 'bicicleta-estacionaria',
      name: 'Bicicleta Estacionaria',
      muscles: ['Cuádriceps', 'Glúteos', 'Cardio'],
      imageUrl: 'https://images.unsplash.com/photo-1518310383802-640c2de311b2?auto=format&fit=crop&w=800&q=80',
      type: 'cardio', weightCategory: 'cardio',
      instructions: [
        'Ajusta el asiento a la altura de la cadera.',
        'Pedalea a ritmo moderado-intenso (RPM 70-90).',
        'Mantén la espalda levemente inclinada.',
        'Alterna entre intervalos intensos y suaves si quieres HIIT.',
        'Mantén el tiempo indicado.',
      ],
      tips: 'Bajo impacto articular. Ideal como calentamiento o finalizador cardiovascular.',
    },

    'circuito-hiit': {
      id: 'circuito-hiit',
      name: 'Circuito HIIT (4 Rondas)',
      muscles: ['Full Body', 'Cardio'],
      imageUrl: 'https://images.unsplash.com/photo-1434596922112-19c563067271?auto=format&fit=crop&w=800&q=80',
      type: 'cardio', weightCategory: 'cardio',
      instructions: [
        '40 segundos de trabajo: Burpee → Zancada → Plancha.',
        '20 segundos de descanso entre ejercicios.',
        'Repite 4 rondas completas.',
        'Burpee: desde de pie, agáchate, salta a posición de plancha, vuelve y salta.',
        'Objetivo: mantener intensidad máxima en los 40 segundos activos.',
      ],
      tips: 'El HIIT es efectivo por la intensidad, no por la duración. Si puedes mantener una conversación, no es HIIT.',
    },

    'estiramientos': {
      id: 'estiramientos',
      name: 'Estiramientos Finales',
      muscles: ['Flexibilidad general', 'Recuperación'],
      imageUrl: 'https://images.unsplash.com/photo-1518310383802-640c2de311b2?auto=format&fit=crop&w=800&q=80',
      type: 'cardio', weightCategory: 'cardio',
      instructions: [
        '30 segundos por estiramiento: isquiotibiales, cuádriceps, cadera.',
        'Estira suavemente sin rebotes.',
        'Mantén la respiración lenta y profunda.',
        'Incluye piriforme, psoas, hombros y cuello.',
        'La flexibilidad mejora con la práctica diaria.',
      ],
      tips: 'El estiramiento post-entrenamiento mejora la recuperación y la movilidad a largo plazo.',
    },

  }; // end EXERCISES


  /* ─────────────────────────────────────────
     WORKOUT PLANS
  ───────────────────────────────────────── */
  const WORKOUT_PLANS = {
    male: {
      1: { // Monday — Pecho & Tríceps
        name: 'Pecho & Tríceps',
        focus: 'Empuje · Fuerza',
        duration: 60,
        color: '#4DE0FF',
        imageUrl: 'images/day-h-lunes.png',
        restBetweenSets: 90,
        exercises: [
          { id: 'press-banca-plano',         sets: 4, reps: 8,    restSeconds: 120 },
          { id: 'press-inclinado-mancuerna', sets: 4, reps: 10,   restSeconds: 90  },
          { id: 'aperturas-polea',           sets: 3, reps: 12,   restSeconds: 75  },
          { id: 'fondos-paralelas',          sets: 3, reps: 'AMRAP', restSeconds: 90 },
          { id: 'press-frances',             sets: 4, reps: 10,   restSeconds: 75  },
          { id: 'extension-triceps-polea',   sets: 3, reps: 12,   restSeconds: 60  },
        ],
      },
      2: { // Tuesday — Espalda & Bíceps
        name: 'Espalda & Bíceps',
        focus: 'Tracción · Volumen',
        duration: 70,
        color: '#D8FF3A',
        imageUrl: 'images/day-h-martes.png',
        restBetweenSets: 90,
        exercises: [
          { id: 'dominadas-pronas',      sets: 4, reps: 8,  restSeconds: 120 },
          { id: 'remo-barra',            sets: 4, reps: 8,  restSeconds: 90  },
          { id: 'jalon-cerrado',         sets: 3, reps: 12, restSeconds: 75  },
          { id: 'remo-sentado-polea',    sets: 3, reps: 12, restSeconds: 75  },
          { id: 'curl-barra-z',          sets: 4, reps: 10, restSeconds: 75  },
          { id: 'curl-martillo',         sets: 3, reps: 12, restSeconds: 60  },
        ],
      },
      3: { // Wednesday
        name: 'Piernas Completo',
        focus: 'Tren Inferior · Fuerza',
        duration: 75,
        color: '#FF7A1A',
        imageUrl: 'images/day-h-miercoles.png',
        restBetweenSets: 150,
        exercises: [
          { id: 'sentadilla-barra',    sets: 5, reps: 5,  restSeconds: 180 },
          { id: 'prensa-inclinada',    sets: 4, reps: 10, restSeconds: 120 },
          { id: 'peso-muerto-rumano',  sets: 4, reps: 8,  restSeconds: 90  },
          { id: 'zancadas-mancuerna',  sets: 3, reps: 12, restSeconds: 75  },
          { id: 'extension-cuadriceps',sets: 3, reps: 15, restSeconds: 60  },
          { id: 'gemelos-pie',         sets: 4, reps: 15, restSeconds: 60  },
        ],
      },
      4: { // Thursday — Hombros & Trapecio
        name: 'Hombros & Trapecio',
        focus: 'Empuje Vertical · Hipertrofia',
        duration: 60,
        color: '#B68BFF',
        imageUrl: 'images/day-h-jueves.png',
        restBetweenSets: 75,
        exercises: [
          { id: 'press-militar',           sets: 4, reps: 8,  restSeconds: 90 },
          { id: 'press-arnold',            sets: 4, reps: 10, restSeconds: 75 },
          { id: 'elevaciones-laterales',   sets: 4, reps: 12, restSeconds: 60 },
          { id: 'pajaros',                 sets: 3, reps: 15, restSeconds: 60 },
          { id: 'encogimientos-mancuerna', sets: 4, reps: 12, restSeconds: 60 },
          { id: 'face-pull-polea',         sets: 3, reps: 15, restSeconds: 60 },
        ],
      },
      5: { // Friday — Brazos & Core
        name: 'Brazos & Core',
        focus: 'Aislamiento · Bombeo',
        duration: 55,
        color: '#FF2E84',
        imageUrl: 'images/day-h-viernes.png',
        restBetweenSets: 60,
        exercises: [
          { id: 'curl-scott',            sets: 4, reps: 10, restSeconds: 75 },
          { id: 'press-cerrado',         sets: 4, reps: 10, restSeconds: 75 },
          { id: 'curl-alterno-mancuerna',sets: 3, reps: 12, restSeconds: 60 },
          { id: 'patada-triceps',        sets: 3, reps: 15, restSeconds: 60 },
          { id: 'plancha-frontal',       sets: 3, reps: '60s', restSeconds: 45 },
          { id: 'crunch-polea',          sets: 4, reps: 15, restSeconds: 60 },
        ],
      },
      6: null, // Saturday - rest
      0: null, // Sunday - rest
    },

    female: {
      1: { // Monday
        name: 'Glúteos & Piernas',
        focus: 'Tren Inferior · Hipertrofia',
        duration: 60,
        color: '#FF2E84',
        imageUrl: 'images/day-m-lunes.png',
        restBetweenSets: 75,
        exercises: [
          { id: 'hip-thrust',         sets: 4, reps: 12, restSeconds: 75 },
          { id: 'sentadilla-goblet',  sets: 4, reps: 12, restSeconds: 75 },
          { id: 'peso-muerto-sumo',   sets: 4, reps: 10, restSeconds: 75 },
          { id: 'patada-gluteo-polea',sets: 3, reps: 15, restSeconds: 60 },
          { id: 'abduccion-banda',    sets: 3, reps: 20, restSeconds: 45 },
          { id: 'gemelos-pie',        sets: 3, reps: 20, restSeconds: 45 },
        ],
      },
      2: { // Tuesday
        name: 'Espalda & Brazos',
        focus: 'Tracción · Tonificación',
        duration: 55,
        color: '#4DE0FF',
        imageUrl: 'images/day-m-martes.png',
        restBetweenSets: 60,
        exercises: [
          { id: 'jalon-amplio',          sets: 4, reps: 12, restSeconds: 75 },
          { id: 'remo-sentado-polea',    sets: 4, reps: 12, restSeconds: 60 },
          { id: 'remo-mancuerna',        sets: 3, reps: 12, restSeconds: 60 },
          { id: 'curl-biceps-mancuerna', sets: 3, reps: 12, restSeconds: 60 },
          { id: 'extension-triceps-polea',sets:3, reps: 15, restSeconds: 60 },
          { id: 'face-pull-polea',       sets: 3, reps: 15, restSeconds: 45 },
        ],
      },
      3: { // Wednesday
        name: 'Core & Cardio',
        focus: 'Resistencia · Quema',
        duration: 45,
        color: '#D8FF3A',
        imageUrl: 'images/day-m-miercoles.png',
        restBetweenSets: 40,
        exercises: [
          { id: 'plancha-frontal',      sets: 4, reps: '45s', restSeconds: 45 },
          { id: 'plancha-lateral',      sets: 3, reps: '30s', restSeconds: 30 },
          { id: 'mountain-climbers',    sets: 4, reps: '40s', restSeconds: 30 },
          { id: 'crunch-polea',         sets: 3, reps: 15,    restSeconds: 45 },
          { id: 'cinta-inclinada',      sets: 1, reps: '20min',restSeconds: 0 },
          { id: 'bicicleta-estacionaria',sets:1, reps: '10min',restSeconds: 0 },
        ],
      },
      4: { // Thursday
        name: 'Tren Inferior · HIIT',
        focus: 'Fuerza Explosiva',
        duration: 60,
        color: '#FF7A1A',
        imageUrl: 'images/day-m-jueves.png',
        restBetweenSets: 60,
        exercises: [
          { id: 'sentadilla-bulgara',           sets: 4, reps: 10, restSeconds: 75 },
          { id: 'peso-muerto-rumano-mancuerna', sets: 4, reps: 12, restSeconds: 75 },
          { id: 'step-up',                      sets: 3, reps: 12, restSeconds: 60 },
          { id: 'sentadilla-salto',             sets: 4, reps: 15, restSeconds: 60 },
          { id: 'circuito-hiit',                sets: 4, reps: '40s',restSeconds: 20 },
          { id: 'estiramientos',                sets: 1, reps: '8min',restSeconds: 0 },
        ],
      },
      5: { // Friday
        name: 'Full Body',
        focus: 'Cuerpo Completo · Funcional',
        duration: 60,
        color: '#B68BFF',
        imageUrl: 'images/day-m-viernes.png',
        restBetweenSets: 60,
        exercises: [
          { id: 'sentadilla-mancuernas',   sets: 4, reps: 12, restSeconds: 75 },
          { id: 'press-inclinado-mancuerna',sets:3, reps: 12, restSeconds: 75 },
          { id: 'remo-inclinado-mancuerna', sets: 3, reps: 12, restSeconds: 60 },
          { id: 'press-hombro-sentada',    sets: 3, reps: 12, restSeconds: 60 },
          { id: 'peso-muerto-barra',       sets: 4, reps: 10, restSeconds: 75 },
          { id: 'plancha-abduccion',       sets: 3, reps: 12, restSeconds: 45 },
        ],
      },
      6: null,
      0: null,
    },
  };


  /* ─────────────────────────────────────────
     WEIGHT SUGGESTION
  ───────────────────────────────────────── */
  function getSuggestedWeight(exerciseId, profile) {
    const exercise = EXERCISES[exerciseId];
    if (!exercise) return 0;
    if (exercise.weightCategory === 'bodyweight' || exercise.weightCategory === 'cardio') return 0;

    const factors = WEIGHT_FACTORS[exercise.weightCategory];
    if (!factors) return 0;

    const level = profile.fitnessLevel || 'beginner';
    const factor = factors[level] || factors.beginner;
    const genderMult = profile.gender === 'female' ? 0.65 : 1.0;
    const bw = parseFloat(profile.weight) || 70;

    const raw = bw * factor * genderMult;
    return Math.max(2.5, Math.round(raw / 2.5) * 2.5);
  }


  /* ─────────────────────────────────────────
     TODAY'S WORKOUT
  ───────────────────────────────────────── */
  function getTodayWorkout(profile) {
    const day = new Date().getDay(); // 0=Sun, 1=Mon, ... 6=Sat
    const gender = profile.gender || 'male';
    const plan = WORKOUT_PLANS[gender];
    return plan[day] || null;
  }

  function getWorkoutByDay(gender, dayOfWeek) {
    return WORKOUT_PLANS[gender]?.[dayOfWeek] || null;
  }

  const DAY_NAMES_ES = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];

  return {
    EXERCISES,
    WORKOUT_PLANS,
    getSuggestedWeight,
    getTodayWorkout,
    getWorkoutByDay,
    DAY_NAMES_ES,
  };
})();
