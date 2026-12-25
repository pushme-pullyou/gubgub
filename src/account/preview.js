// preview.js: a click on a repo, an organization, a person or a gist in the list shows its README or files in the panel beside it,
// so many can be looked through quickly. ↑ and ↓ go to the one above or below.

const Preview = {

  links: '[data-repo], [data-org], [data-person], [data-gist]',   // the list's links that have a preview
  shown: '',    // what is on show: 'owner/name' for a repo, 'name' for an account, or a gist's id
  ticket: 0,    // counts clicks, so a slow README can't replace a newer one

  mount: ( page ) => {
    Preview.shown = '';
    const list = page.element.querySelector( '.collections' );
    list.addEventListener( 'click', ( event ) => Preview.onClick( page, event ) );
    list.addEventListener( 'keydown', ( event ) => Preview.onKey( page, event ) );
  },

  // A Ctrl, Shift or middle click still opens the link in a new tab or window.
  onClick: ( page, event ) => {
    const link = event.target.closest( Preview.links );
    if ( ! link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ) { return; }
    event.preventDefault();
    Preview.show( page, link );
  },

  // Holding an arrow key down moves fast, so the README waits until it rests.
  onKey: ( page, event ) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[ event.key ];
    if ( ! step || ! event.target.matches( Preview.links ) ) { return; }
    event.preventDefault();
    const links = [ ...event.target.closest( '.list' ).querySelectorAll( Preview.links ) ];
    const next = links[ links.indexOf( event.target ) + step ];
    if ( ! next ) { return; }
    next.focus();
    clearTimeout( Preview.timer );
    Preview.timer = setTimeout( () => Preview.show( page, next ), 150 );
  },

  show: async ( page, link ) => {
    const esc = Shell.escape;
    const { repo, org, person, gist } = link.dataset;
    const account = org || person;
    const [ owner, name ] = ( repo || '' ).split( '/' );
    Preview.ticket += 1;
    const ticket = Preview.ticket;
    Preview.shown = repo || account || gist;
    const item = gist && page.lists.gists.found.items.find( ( { id } ) => id === gist );
    page.element.querySelectorAll( Preview.links ).forEach( ( each ) => each.toggleAttribute( 'aria-current', each === link ) );
    const body = document.createElement( 'div' );   // drawn off the page, then put in
    // An account's is its Welcome, as on its own Account page.
    const found = gist ? await Gists.show( body, item ).then( () => true ) : await ( account ? Welcome.show( body, account, async () => ( org ? 'Organization' : 'User' ) )
      : Readme.draw( body, { owner, name, private: 'private' in link.dataset } ) );
    if ( ticket !== Preview.ticket ) { return; }
    if ( ! found ) { body.innerHTML = `<p class="message">This ${ org ? 'organization' : person ? 'person' : 'repo' } has no README.</p>`; }
    // A new pane, so a welcome or commits still on their way can't land on top.
    const pane = document.createElement( 'section' );
    pane.className = 'pane';
    pane.innerHTML = `<div class="list-tools"><h2>${ esc( item?.title || account || name ) }</h2>
      ${ gist ? '' : `<a class="button primary" href="${ esc( link.href ) }">${ account ? 'Open all repos' : 'Open all files' }</a>` }
      <a class="button" href="${ esc( gist ? link.href : `https://github.com/${ Router.encodePath( Preview.shown ) }` ) }">On GitHub</a></div>`;
    pane.append( body );
    const panel = page.element.querySelector( '.activity' );
    panel.querySelector( '.pane' ).replaceWith( pane );
    panel.querySelectorAll( '.types [aria-current]' ).forEach( ( each ) => each.removeAttribute( 'aria-current' ) );
    panel.scrollTop = 0;
    if ( Columns.isNarrow() ) { panel.scrollIntoView(); }
  },

};
