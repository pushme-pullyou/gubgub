// api.js: what the Account page asks GitHub (SPEC.md §5).
// Two limits apply without a token: 60 requests an hour, and a separate 10 searches a minute.

const AccountApi = {

  // Letters, digits, - and _ only, so a name can't add anything to a search.
  isName: ( name ) => /^[\w-]+$/.test( name ),

  messages: {
    'not-found': 'GitHub has no account called "{name}", or it can\'t be searched.',
    'search-limit': 'GitHub allows 10 searches a minute without a token, and they are used up. {wait}',
    'rate-limit': 'GitHub\'s limit of 60 requests an hour without a token is used up. {wait}',
    'token-limit': 'GitHub has had enough requests from this token for now. {wait}',
    'project-limit': 'Your token can\'t see projects, so GubGub asked without it, and that limit of 60 an hour is used up. {wait}',
    'bad-token': 'GitHub refused the saved token. Replace it or remove it.',
  },

  error: ( kind, blanks = {} ) => Object.assign(
    new Error( AccountApi.messages[ kind ].replace( /\{(\w+)\}/g, ( blank, key ) => blanks[ key ] || '' ).trim() ),
    { kind, wait: blanks.wait, needsToken: [ 'search-limit', 'rate-limit', 'bad-token' ].includes( kind ) } ),

  // 'Try again in 12 minutes.' reset: when the limit starts afresh, in seconds, as GitHub gives it.
  waitText: ( reset ) => {
    if ( ! reset ) { return 'Try again in a while.'; }
    const minutes = Math.max( 1, Math.ceil( ( reset * 1000 - Saved.now() ) / Saved.minute ) );
    return `Try again in ${ minutes } minute${ minutes === 1 ? '' : 's' }.`;
  },

  // withToken: false asks as a stranger would, even when a token is saved.
  get: async ( path, name, withToken = Boolean( GitHub.getToken() ) ) => {
    const headers = withToken ? GitHub.headers() : { Accept: 'application/vnd.github+json' };
    const response = await GitHub.request( `https://api.github.com${ path }`, { headers } );
    if ( response.ok ) { return response.json(); }
    if ( response.status === 401 ) { throw AccountApi.error( 'bad-token' ); }
    if ( response.status === 403 || response.status === 429 ) {
      const kind = withToken ? 'token-limit' : path.startsWith( '/search/' ) ? 'search-limit' : 'rate-limit';
      throw AccountApi.error( kind, { wait: AccountApi.waitText( Number( response.headers.get( 'x-ratelimit-reset' ) ) ) } );
    }
    // A search for an unknown account gives 422, not 404.
    if ( response.status === 404 || response.status === 422 ) { throw AccountApi.error( 'not-found', { name } ); }
    throw new Error( `GitHub error ${ response.status }` );
  },

  // A token without the 'project' permission gets 'not found' even for public projects, which anyone can see without one.
  projects: async ( name ) => {
    const path = `/users/${ encodeURIComponent( name ) }/projectsV2?per_page=100`;
    try { return await AccountApi.get( path, name ); } catch ( error ) {
      if ( error.kind !== 'not-found' || ! GitHub.getToken() ) { throw error; }
    }
    try { return await AccountApi.get( path, name, false ); } catch ( error ) {
      throw error.kind === 'rate-limit' ? AccountApi.error( 'project-limit', error ) : error;   // the same wait
    }
  },

  // When the hourly limit starts afresh, for the Repo page. Asking this is free.
  hourlyWait: async () => {
    try { return AccountApi.waitText( ( await AccountApi.get( '/rate_limit' ) ).resources.core.reset ); } catch ( error ) { return ''; }
  },

  // Only what the page shows, so the saved copies stay small.
  profile: async ( name ) => {
    const user = await AccountApi.get( `/users/${ encodeURIComponent( name ) }`, name );
    return { login: user.login, type: user.type, avatar: user.avatar_url, name: user.name, about: user.bio,
      website: user.blog, location: user.location, repos: user.public_repos, gists: user.public_gists, followers: user.followers };
  },

};
