/* Products shown on the site, in display order. See README.md for every field.
   - status: 'development' | 'beta' | 'live'
   - version: optional, shown next to the status.
   - url:    null until a real, working link exists. The "open" button only
             appears when url is set.
   - note:   optional, what the current version includes.
   - visual: a key from js/visuals.js, or null for a compact text row. */
AD.data.products = [
  {
    id: 'mizan',
    status: 'beta',
    version: 'V0.1',
    url: 'mizan/',
    visual: 'balance',
    name: { ar: 'مِيزَان', fr: 'MIZAN', en: 'MIZAN' },
    altName: { ar: 'MIZAN', fr: 'مِيزَان', en: 'مِيزَان' },
    tagline: {
      ar: 'وعيٌ ماليّ، وقرارٌ أفضل.',
      fr: 'Une conscience financière, de meilleures décisions.',
      en: 'Financial awareness, better decisions.'
    },
    description: {
      ar: 'تطبيق للإدارة المالية الشخصية، يساعد على تنظيم الدخل والمصروفات والمحافظ والميزانيات والمدخرات والالتزامات المالية.',
      fr: 'Une application de gestion des finances personnelles qui aide à organiser revenus, dépenses, portefeuilles, budgets, épargne et engagements financiers.',
      en: 'A personal finance app that helps you organise income, expenses, wallets, budgets, savings and financial commitments.'
    },
    note: {
      ar: 'يشمل الإصدار الحالي المحافظ والدخل والمصروفات والتحويلات. أما الميزانيات والمدخرات والالتزامات فستأتي في إصدارات لاحقة.',
      fr: 'La version actuelle couvre les portefeuilles, les revenus, les dépenses et les transferts. Budgets, épargne et engagements viendront dans de prochaines versions.',
      en: 'The current version covers wallets, income, expenses and transfers. Budgets, savings and commitments will come in later versions.'
    },
    areas: {
      ar: ['الدخل', 'المصروفات', 'المحافظ', 'الميزانيات', 'المدخرات', 'الالتزامات'],
      fr: ['Revenus', 'Dépenses', 'Portefeuilles', 'Budgets', 'Épargne', 'Engagements'],
      en: ['Income', 'Expenses', 'Wallets', 'Budgets', 'Savings', 'Commitments']
    },
    visualNote: {
      ar: 'رسم يعبّر عن فكرة المنتج: كتلتان متساويتان، إحداهما مجتمعة والأخرى موزّعة. ليس لقطة من التطبيق.',
      fr: 'Illustration du concept : deux masses égales, l’une entière, l’autre répartie. Ce n’est pas une capture de l’application.',
      en: 'An illustration of the idea: two equal masses, one whole and one divided. Not a screenshot of the app.'
    }
  }
];
