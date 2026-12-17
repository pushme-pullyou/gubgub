// releases.js: GubGub's names for TooToo's update code (shared/core/update.js), which finds a newer
// release and builds the new file with this page's settings in it.

const Releases = {

  // Built from parts, so this file never holds a whole marker (assemble.ps1 checks for that).
  START: '<!-- GUBGUB-CONFIG-' + 'START',
  END: '<!-- GUBGUB-CONFIG-' + 'END -->',
  release: () => document.querySelector( 'meta[name="gubgub-release"]' )?.content || 'dev',

  // Its own place to remember the newest release. A GubGub that replaced a TooToo can keep the TooToo's storagePrefix,
  // and would otherwise offer the TooToo's newest release as its own.
  key: () => `${ CONFIG.storagePrefix }:gubgub-update`,

  // TooToo's words, with GubGub's name.
  rename: ( html ) => html.replace( /TooToo/g, 'GubGub' ).replace( /TOOTOO/g, 'GUBGUB' ),
  theirs: { noticeHtml: Update.noticeHtml, onClick: Update.onClick },
  noticeHtml: ( latest ) => Releases.rename( Releases.theirs.noticeHtml( latest ) ),
  onClick: async ( event ) => {
    const notice = event.currentTarget;
    await Releases.theirs.onClick( event );
    const status = notice.querySelector( '.update-status' );
    if ( status.textContent.includes( 'TOOTOO' ) ) { status.innerHTML = Releases.rename( status.innerHTML ); }
  },

};

[ 'START', 'END', 'release', 'key', 'noticeHtml', 'onClick' ].forEach( ( name ) => { Update[ name ] = Releases[ name ]; } );
