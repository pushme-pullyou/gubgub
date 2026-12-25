// orgs.js: a Collections type: the organizations a person belongs to.
// The parts of a type are listed in SPEC.md §7.

const Orgs = {

  name: 'orgs',
  label: 'Organizations',
  only: 'User',   // an organization doesn't belong to organizations
  oftenEmpty: true,
  note: 'Memberships that this person keeps private may be missing.',

  // This one counts against the 60 an hour.
  load: async ( { owner } ) => {
    const found = await AccountApi.get( `/users/${ encodeURIComponent( owner ) }/orgs?per_page=100`, owner );
    const items = found.map( ( org ) => ( { login: org.login, avatar: org.avatar_url, about: org.description || '' } ) );
    return { items, total: items.length, none: 'No public organizations.' };
  },

  // The owner can name the ones GitHub doesn't show. Their pictures don't count against any limit.
  adds: ( owner, found ) => ( Settings.isHome( owner ) ? SETTINGS.organizations : [] )
    .filter( ( name ) => AccountApi.isName( name ) && ! found.some( ( org ) => Settings.same( org.login, name ) ) )
    .map( ( name ) => ( { login: name, avatar: `https://github.com/${ name }.png?size=100`, about: '' } ) ),

  text: ( org ) => `${ org.login } ${ org.about }`,

  draw: ( orgs ) => Orgs.listHtml( orgs, 'org' ),

  // kind: 'org' or 'person'. A plain click shows the README first (preview.js).
  listHtml: ( orgs, kind ) => `<ul>${ orgs.sort( ( a, b ) => a.login.localeCompare( b.login ) ).map( ( org ) => `<li class="item org">
    <img class="avatar" src="${ Shell.escape( org.avatar ) }" alt="">
    <div><a class="item-name" data-${ kind }="${ Shell.escape( org.login ) }"${ org.login === Preview.shown ? ' aria-current' : '' } href="${ Shell.escape( Shell.pageUrl( org.login ) ) }">${ Shell.escape( org.login ) }</a>
      ${ org.about ? `<p>${ Shell.escape( org.about ) }</p>` : '' }</div>
  </li>` ).join( '' ) }</ul>`,

};
