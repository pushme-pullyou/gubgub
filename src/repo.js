// repo.js: the Repo page: the header, the file tree, the open file and the footer.

// Adapted from TooToo's views/browser.js, without local folders and update notices.

const RepoView = {

  toTop: '<div class="to-top-holder"><button type="button" class="to-top" title="Back to top" aria-label="Back to top" hidden>↑</button></div>',

  // The class names are the ones the shared tree, content and styles expect.
  layout: () => `
    <header class="app-header"></header>
    <div class="app-body">
      <nav class="sidebar" aria-label="Files">
        <div class="repo-links"></div>
        <div class="sidebar-top">
          <input class="tree-filter" type="search" placeholder="Filter files  ( / )" aria-label="Filter files">
          <span class="tree-count"></span>
        </div>
        <div class="tree"></div>
        ${ RepoView.toTop }
      </nav>
      <div class="resizer" role="separator" aria-orientation="vertical" title="Drag to resize"></div>
      <main class="content">
        <section class="update-notice" hidden></section>
        <div class="file-view"></div>
        ${ RepoView.toTop }
      </main>
    </div>
    <footer class="app-footer"></footer>
    <section class="panel" role="dialog" aria-label="About and the GitHub token" hidden></section>`,

  // The panel's ↑ shows once the panel has scrolled a little, and a click goes back to the top.
  addToTop: ( panel ) => {
    const button = panel.querySelector( ':scope > .to-top-holder > .to-top' );
    panel.addEventListener( 'scroll', () => { button.hidden = panel.scrollTop < 200; } );
    button.addEventListener( 'click', () => panel.scrollTo( { top: 0, behavior: 'smooth' } ) );
  },

  // The repo comes from the address. The tests pass a mock source and repo.
  mount: async ( element, { source = GitHub, repo = Settings.pageFor() } = {} ) => {
    const find = ( selector ) => element.querySelector( selector );
    element.classList.add( 'browser-view' );
    element.innerHTML = RepoView.layout();
    RepoView.element = element;
    [ find( '.sidebar' ), find( '.content' ) ].forEach( RepoView.addToTop );
    state.source = source;
    state.tree = null;   // no files until the source lists them
    RepoView.unmounts = [
      Shell.mount( { header: find( '.app-header' ), footer: find( '.app-footer' ), panel: find( '.panel' ), notice: find( '.update-notice' ), where: find( '.repo-links' ) } ),
      Tree.mount( element ),
      Content.mount( find( '.file-view' ) ),
    ];
    Router.start( repo );
    await RepoView.loadTree();
  },

  unmount: () => {
    RepoView.unmounts.forEach( ( unmount ) => unmount() );
    RepoView.element.innerHTML = '';
    RepoView.element.classList.remove( 'browser-view', 'sidebar-hidden' );
  },

  // Lists the files, then opens the file in the address, or the README.
  loadTree: async () => {
    Content.showMessage( 'Loading files…' );
    try {
      state.tree = await state.source.listTree();
    } catch ( error ) {
      const wait = error.kind === 'rate-limit' ? ` ${ await AccountApi.hourlyWait() }` : '';
      Content.showMessage( error.message + wait );
      if ( error.needsToken ) { Shell.openPanel( 'token', error.message + wait ); }
      return;
    }
    Events.emit( 'tree-loaded', { tree: state.tree } );
    const { path, heading } = Router.current();
    await Content.open( path || Content.startPath(), heading );
  },

};
