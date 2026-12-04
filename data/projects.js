/* Projects shown on the site, in display order. While this list is empty the
   page shows an honest empty state. Only add real projects.

   {
     id: 'my-project',
     year: 2027,
     status: 'live',                       // 'development' | 'beta' | 'live'
     name: { ar: '…', fr: '…', en: '…' },
     description: { ar: '…', fr: '…', en: '…' },
     stack: ['HTML', 'CSS', 'JavaScript'], // optional
     url: 'https://…',                     // or null
     repo: 'https://github.com/…'          // or null
   }
*/
AD.data.projects = [];
