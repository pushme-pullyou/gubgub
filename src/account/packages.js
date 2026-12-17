// packages.js: a button that leads to the account's packages on GitHub.
// GitHub won't list them without a token, so there is no list here: only a link.

const Packages = {

  name: 'packages',
  label: 'Packages ↗',

  link: ( owner, accountType ) => ( accountType === 'Organization'
    ? `https://github.com/orgs/${ encodeURIComponent( owner ) }/packages`
    : `https://github.com/${ encodeURIComponent( owner ) }?tab=packages` ),

};
