// gists.js: a Collections type: a person's public gists. A click on one shows its files (preview.js).
// The parts of a type are listed in SPEC.md §7.

const Gists = {

  name: 'gists',
  label: 'Gists',
  only: 'User',   // an organization can't have gists
  oftenEmpty: true,
  inProfile: 'gists',
  note: 'Secret gists aren\'t listed.',

  // One request, against the 60 an hour, when the section is opened. The profile knows how many there are.
  load: async ( { owner }, page = 1 ) => {
    const found = await AccountApi.get( `/users/${ encodeURIComponent( owner ) }/gists?per_page=100&page=${ page }`, owner );
    const items = found.map( ( gist ) => {
      const files = Object.values( gist.files ).map( ( file ) => ( { name: file.filename, url: file.raw_url, size: file.size,
        ext: file.language === 'Markdown' ? 'md' : Loaders.extOf( file.filename ) } ) );   // a gist's file often has no extension
      return { id: gist.id, title: ( gist.description || '' ).trim().slice( 0, 200 ) || files[ 0 ]?.name || gist.id, url: gist.html_url, updated: gist.updated_at, files };
    } );
    const seen = ( page - 1 ) * 100 + items.length;
    const known = Saved.read( `profile:${ owner }` )?.data.gists || 0;
    const isLast = items.length < 100;
    return { items, total: isLast ? seen : Math.max( seen, known ), maybeMore: ! isLast && known <= seen, none: 'No public gists.' };
  },

  sorts: [
    { label: 'Last update', compare: ( a, b ) => b.updated.localeCompare( a.updated ) },
    { label: 'Name', compare: ( a, b ) => a.title.localeCompare( b.title ) },
  ],

  fileNames: ( gist ) => gist.files.map( ( file ) => file.name ).join( ', ' ),
  text: ( gist ) => `${ gist.title } ${ Gists.fileNames( gist ) }`,

  draw: ( gists ) => `<ul>${ gists.map( ( gist ) => {
    const esc = Shell.escape;
    const names = Gists.fileNames( gist );
    return `<li class="item">
      <a class="item-name" data-gist="${ esc( gist.id ) }"${ gist.id === Preview.shown ? ' aria-current' : '' } href="${ esc( gist.url ) }">${ esc( gist.title ) }</a>
      <span class="facts">${ gist.files.length > 1 ? `${ gist.files.length } files · ` : '' }${ Repos.ago( gist.updated ) }</span>
      ${ names === gist.title ? '' : `<p>${ esc( names.length > 200 ? `${ names.slice( 0, 200 ) }…` : names ) }</p>` }
    </li>`;
  } ).join( '' ) }</ul>`,

  // ── One gist, in the right panel ──

  // Its files, for the loaders. They come from GitHub's raw site, which doesn't count against any limit.
  source: ( gist ) => {
    const read = async ( name ) => {
      const file = gist.files.find( ( each ) => each.name === name );
      const response = file && await GitHub.request( file.url );
      if ( ! response?.ok ) { throw new Error( `Not found: ${ name }` ); }
      return response;
    };
    return { name: 'gist', readText: async ( name ) => ( await read( name ) ).text(), readBlob: async ( name ) => ( await read( name ) ).blob() };
  },

  // The first file, with a button for each when there are more.
  show: async ( element, gist ) => {
    const buttons = gist.files.map( ( file, i ) => `<button type="button" data-file="${ i }">${ Shell.escape( file.name ) }</button>` );
    element.innerHTML = `<div class="narrow">${ buttons.length > 1 ? `<p role="group" aria-label="Files">${ buttons.join( ' ' ) }</p>` : '' }</div><div class="gist-file"></div>`;
    element.querySelector( '.narrow' ).addEventListener( 'click', ( event ) => {
      const { file } = event.target.dataset;
      if ( file ) { Gists.showFile( element, gist, Number( file ) ); }
    } );
    await Gists.showFile( element, gist, 0 );
  },

  showFile: async ( element, gist, index ) => {
    const isChosen = ( i ) => element.dataset.file === String( i );
    element.dataset.file = index;
    element.querySelectorAll( '[data-file]' ).forEach( ( button, i ) => button.setAttribute( 'aria-pressed', isChosen( i ) ) );
    const box = document.createElement( 'div' );   // drawn off the page, then put in, unless another file was chosen meanwhile
    const file = gist.files[ index ];
    try {
      if ( ! file ) { throw new Error( 'This gist has no files.' ); }
      await Loaders.render( { ...file, path: file.name, source: Gists.source( gist ) }, box );
    } catch ( error ) { box.innerHTML = `<p class="message">${ Shell.escape( error.message ) }</p>`; }
    if ( ! isChosen( index ) ) { return; }
    const message = box.querySelector( ':scope > .message' );
    if ( message ) { message.textContent = message.textContent.replace( 'Use ⬇ Download above.', 'Open it on GitHub.' ); }   // TooToo's words
    box.querySelectorAll( '.markdown-body a[href]' ).forEach( ( link ) => Readme.fixLink( link, box, Router.encodePath( file.name ), () => gist.url ) );
    element.querySelector( '.gist-file' ).replaceChildren( ...box.childNodes );
  },

};
