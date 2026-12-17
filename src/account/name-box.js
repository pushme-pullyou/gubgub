// name-box.js: "show me someone else": a box for a GitHub name, with a drop-down list of recent accounts.

const NameBox = {

  html: () => `
    <form class="name-form">
      <label for="name-input">Show me</label>
      <span class="name-box">
        <input id="name-input" list="recent-accounts" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="anyone on GitHub, e.g. mrdoob">
        <button type="button" class="name-clear" title="Delete this entry" aria-label="Delete this entry" hidden>✕</button>
      </span>
      <button class="primary">Go</button>
      <datalist id="recent-accounts">${ NameBox.recent().map( ( name ) => `<option value="${ Shell.escape( name ) }"></option>` ).join( '' ) }</datalist>
      <p class="name-message" role="alert"></p>
    </form>`,

  mount: ( element ) => {
    element.innerHTML = NameBox.html();
    const find = ( selector ) => element.querySelector( selector );
    const box = { input: find( '#name-input' ), clear: find( '.name-clear' ), message: find( '.name-message' ) };
    box.input.addEventListener( 'input', () => { box.clear.hidden = ! box.input.value; } );
    box.clear.addEventListener( 'click', () => NameBox.clearName( box ) );
    find( 'form' ).addEventListener( 'submit', ( event ) => { event.preventDefault(); NameBox.open( box ); } );
  },

  go: ( url ) => { location.href = url; },   // tests swap this

  // The browser lists only the recent names that match the box, so an empty box shows them all.
  clearName: ( { input, clear } ) => {
    input.value = '';
    clear.hidden = true;
    input.focus();
    try { input.showPicker(); } catch ( error ) { /* an older browser: the list opens on a click or ↓ */ }
  },

  // 'nasa', '@nasa', 'nasa/fprime' or 'https://github.com/nasa/fprime' → { owner, repo }.
  parseName: ( text ) => {
    const [ owner = '', repo = '' ] = text.trim().replace( /^(https?:\/\/)?(www\.)?github\.com\//i, '' ).replace( /^@/, '' ).split( /[/?#]/ );
    return { owner, repo };
  },

  open: ( { input, message } ) => {
    const { owner, repo } = NameBox.parseName( input.value );
    if ( AccountApi.isName( owner ) ) { NameBox.go( Shell.pageUrl( owner, repo ) ); return; }
    message.textContent = owner ? `"${ owner }" can't be a GitHub name: they have only letters, digits and hyphens.` : 'Type a name first.';
  },

  // ── Recent accounts: the last 10 that opened, newest first ──

  recent: () => Shell.load( 'recent' ) || [],
  remember: ( login ) => {
    const others = NameBox.recent().filter( ( name ) => name.toLowerCase() !== login.toLowerCase() );
    Shell.save( 'recent', [ login, ...others ].slice( 0, 10 ) );
  },

};
