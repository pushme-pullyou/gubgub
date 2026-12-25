// repos.js: a Collections type: the account's repos. The parts of a type are listed in SPEC.md §7.

const Repos = {

  name: 'repos',
  label: 'Repos',
  inProfile: 'repos',

  // Repo search doesn't count against the 60 an hour, and with a token it includes private repos.
  // fork:true means "forks as well".
  load: async ( { owner }, page = 1 ) => {
    const query = `q=user:${ encodeURIComponent( owner ) }+fork:true&sort=updated&per_page=100&page=${ page }`;
    const found = await AccountApi.get( `/search/repositories?${ query }`, owner );
    const items = found.items.map( ( repo ) => ( {
      owner: repo.owner.login, type: repo.owner.type, avatar: repo.owner.avatar_url,
      name: repo.name, branch: repo.default_branch, about: repo.description || '', language: repo.language || '', topics: repo.topics || [],
      stars: repo.stargazers_count, pushed: repo.pushed_at || '', fork: repo.fork, archived: repo.archived, private: repo.private, empty: repo.size === 0,
    } ) );
    return { items, total: Math.min( found.total_count, 1000 ), none: 'No public repos.' };   // a search stops at 1,000
  },

  // ── The owner's settings apply to their own repos only ──

  hides: ( repo ) => Settings.isHome( repo.owner ) && Settings.position( SETTINGS.hiddenRepos, repo.name ) !== -1,
  isFeatured: ( repo ) => Settings.isHome( repo.owner ) && Settings.position( SETTINGS.featured, repo.name ) !== -1,

  // Featured repos first, in the owner's order, then the last pushed.
  rank: ( repo ) => ( Repos.isFeatured( repo ) ? Settings.position( SETTINGS.featured, repo.name ) : SETTINGS.featured.length ),

  sorts: [
    { label: 'Last push', compare: ( a, b ) => Repos.rank( a ) - Repos.rank( b ) || b.pushed.localeCompare( a.pushed ) },
    { label: 'Name', compare: ( a, b ) => a.name.localeCompare( b.name ) },
    { label: 'Stars', compare: ( a, b ) => b.stars - a.stars || a.name.localeCompare( b.name ) },
  ],

  // A copy saved before topics were kept has none.
  narrows: [
    { label: 'Languages', of: ( repo ) => [ repo.language ].filter( Boolean ) },
    { label: 'Topics', of: ( repo ) => repo.topics || [], tuckSingles: true },
  ],

  text: ( repo ) => `${ repo.name } ${ repo.about } ${ repo.language } ${ ( repo.topics || [] ).join( ' ' ) }`,

  // 'today', 'yesterday', '5 days ago', '3 months ago', '2 years ago'.
  ago: ( date, now ) => {
    if ( ! date ) { return 'never pushed'; }
    const days = List.daysAgo( date, now );
    if ( days < 2 ) { return days === 0 ? 'today' : 'yesterday'; }
    if ( days < 60 ) { return `${ days } days ago`; }
    return days < 730 ? `${ Math.floor( days / 30.4 ) } months ago` : `${ Math.floor( days / 365 ) } years ago`;
  },

  draw: ( repos ) => `<ul>${ repos.map( Repos.row ).join( '' ) }</ul>`,

  // The link names the branch, which saves a request when the repo opens. A plain click shows the README first (preview.js).
  row: ( repo ) => {
    const esc = Shell.escape;
    const marks = [ Repos.isFeatured( repo ) && 'featured', repo.private && '🔒 private', repo.fork && 'fork', repo.archived && 'archived' ].filter( Boolean );
    const facts = [ esc( repo.language ), repo.stars ? `★ ${ repo.stars.toLocaleString() }` : '',
      `<time datetime="${ esc( repo.pushed ) }" title="${ esc( repo.pushed ) }">${ Repos.ago( repo.pushed ) }</time>` ];
    const fullName = `${ repo.owner }/${ repo.name }`;
    return `<li class="item">
      <a class="item-name" data-repo="${ esc( fullName ) }"${ repo.private ? ' data-private' : '' }${ fullName === Preview.shown ? ' aria-current' : '' } href="${ esc( Shell.pageUrl( repo.owner, repo.name, repo.branch ) ) }">${ esc( repo.name ) }</a>
      ${ marks.map( ( mark ) => `<span class="mark">${ mark }</span>` ).join( ' ' ) }
      <span class="facts">${ facts.filter( Boolean ).join( ' · ' ) }</span>
      ${ repo.about ? `<p>${ esc( repo.about ) }</p>` : '' }
    </li>`;
  },

};
