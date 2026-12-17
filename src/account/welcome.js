// welcome.js: an Activity type: the README of the account's home repo, name.github.io.
// Without one, it is the README that GitHub shows on the account's own page.
// It is a page, not a list, so it has show() instead of the parts List uses (SPEC.md §7).

const Welcome = {

  name: 'welcome',
  label: 'Welcome',

  homeRepo: ( owner ) => ( Settings.isHome( owner ) ? SETTINGS.repo : `${ owner }.github.io` ),

  // GitHub keeps it in a repo called '.github' for an organization, and in one named after the person.
  profileReadme: ( owner, accountType ) => ( accountType === 'Organization'
    ? { owner, name: '.github', paths: [ 'profile/README.md' ] } : { owner, name: owner } ),

  // False when there is no README. accountType: a function giving a promise of 'User' or 'Organization'.
  show: async ( element, owner, accountType ) => {
    element.innerHTML = '<p class="message">Loading…</p>';
    if ( await Readme.draw( element, { owner, name: Welcome.homeRepo( owner ) } ) ) { return true; }
    try {
      return await Readme.draw( element, Welcome.profileReadme( owner, await accountType() ) );
    } catch ( error ) { return false; }   // an unknown account: the lists say so
  },

};
