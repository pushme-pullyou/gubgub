// preview.js: a click on a repo in the list shows its README in the panel beside it,
// so many repos can be looked through quickly. ↑ and ↓ go to the repo above or below.

const Preview = {

  shown: '',    // 'owner/name' of the repo on show
  ticket: 0,    // counts clicks, so a slow README can't replace a newer one

  mount: ( page ) => {
    Preview.shown = '';
    const list = page.element.querySelector( '.collections' );
    list.addEventListener( 'click', ( event ) => Preview.onClick( page, event ) );
    list.addEventListener( 'keydown', ( event ) => Preview.onKey( page, event ) );
  },

  // A Ctrl, Shift or middle click still opens the repo in a new tab or window.
  onClick: ( page, event ) => {
    const link = event.target.closest( '[data-repo]' );
    if ( ! link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ) { return; }
    event.preventDefault();
    Preview.show( page, link );
  },

  // Holding an arrow key down moves fast, so the README waits until it rests.
  onKey: ( page, event ) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[ event.key ];
    if ( ! step || ! event.target.matches( '[data-repo]' ) ) { return; }
    event.preventDefault();
    const links = [ ...page.element.querySelectorAll( '[data-repo]' ) ];
    const next = links[ links.indexOf( event.target ) + step ];
    if ( ! next ) { return; }
    next.focus();
    clearTimeout( Preview.timer );
    Preview.timer = setTimeout( () => Preview.show( page, next ), 150 );
  },

  show: async ( page, link ) => {
    const esc = Shell.escape;
    const [ owner, name ] = link.dataset.repo.split( '/' );
    Preview.ticket += 1;
    const ticket = Preview.ticket;
    Preview.shown = link.dataset.repo;
    page.element.querySelectorAll( '[data-repo]' ).forEach( ( each ) => each.toggleAttribute( 'aria-current', each === link ) );
    const body = document.createElement( 'div' );   // drawn off the page, then put in
    const found = await Readme.draw( body, { owner, name, private: 'private' in link.dataset } );
    if ( ticket !== Preview.ticket ) { return; }
    if ( ! found ) { body.innerHTML = '<p class="message">This repo has no README.</p>'; }
    // A new pane, so a welcome or commits still on their way can't land on top.
    const pane = document.createElement( 'section' );
    pane.className = 'pane';
    pane.innerHTML = `<div class="list-tools"><h2>${ esc( name ) }</h2>
      <a class="button primary" href="${ esc( link.href ) }">Open all files</a>
      <a class="button" href="https://github.com/${ esc( Router.encodePath( link.dataset.repo ) ) }">On GitHub</a></div>`;
    pane.append( body );
    const panel = page.element.querySelector( '.activity' );
    panel.querySelector( '.pane' ).replaceWith( pane );
    panel.querySelectorAll( '.types [aria-current]' ).forEach( ( each ) => each.removeAttribute( 'aria-current' ) );
    panel.scrollTop = 0;
    if ( Columns.isNarrow() ) { panel.scrollIntoView(); }
  },

};
