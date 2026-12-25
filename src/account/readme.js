// readme.js: draws a repo's README on the Account page, for the welcome and the preview.

const Readme = {

  names: [ 'README.md', 'readme.md', 'README.rst' ],   // tried in this order

  // Reads one repo's files from GitHub's raw site, which doesn't count against any limit.
  // A private repo needs the token, so it goes through the API. TooToo's own source can't be used:
  // it reads the repo that is open, and here none is.
  source: ( owner, repo, isPrivate = false ) => {
    const rawUrl = ( path ) => `https://raw.githubusercontent.com/${ Router.encodePath( `${ owner }/${ repo }/HEAD/${ path }` ) }`;
    const apiUrl = ( path ) => `https://api.github.com/repos/${ Router.encodePath( `${ owner }/${ repo }/contents/${ path }` ) }`;
    const read = async ( path ) => {
      const response = await ( isPrivate
        ? GitHub.request( apiUrl( path ), { headers: { ...GitHub.headers(), Accept: 'application/vnd.github.raw+json' } } )
        : GitHub.request( rawUrl( path ) ) );
      if ( ! response.ok ) { throw new Error( `Not found: ${ path }` ); }
      return response;
    };
    const readBlob = async ( path ) => ( await read( path ) ).blob();
    return { name: 'github', readBlob, readText: async ( path ) => ( await read( path ) ).text(),
      fileUrl: async ( path ) => ( isPrivate ? URL.createObjectURL( await readBlob( path ) ) : rawUrl( path ) ) };
  },

  // Draws the README into the element. False when there is none.
  draw: async ( element, { owner, name, private: isPrivate, paths = Readme.names } ) => {
    const source = Readme.source( owner, name, isPrivate );
    for ( const path of paths ) {
      try {
        await ( path.endsWith( '.md' ) ? MarkdownLoader : TextLoader ).render( { path, name: path, source }, element );
        element.querySelectorAll( 'a[href]' ).forEach( ( link ) => Readme.fixLink( link, element, path, ( to, heading ) => Router.build( { owner, repo: name, branch: 'HEAD', path: Loaders.resolvePath( path, to ), heading }, Shell.pageUrl( owner, name, 'HEAD' ) ) ) );
        return true;
      } catch ( error ) { /* try the next name */ }
    }
    return false;
  },

  // A link to a file goes where addressOf( path, heading ) says. A link to a heading scrolls to it.
  fixLink: ( link, element, readme, addressOf ) => {
    const href = link.getAttribute( 'href' );
    if ( Loaders.isExternal( href ) ) { return; }
    const [ path, heading = '' ] = ( href.startsWith( `#${ readme }#` ) ? href.slice( readme.length + 1 ) : href ).split( '#' );
    if ( path ) {
      link.href = addressOf( path.split( '?' )[ 0 ], Router.decode( heading ) );
    } else {
      link.addEventListener( 'click', ( event ) => {
        event.preventDefault();
        element.querySelector( `#${ CSS.escape( Router.decode( heading ) ) }` )?.scrollIntoView();
      } );
    }
  },

};
