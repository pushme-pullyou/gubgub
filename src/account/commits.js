// commits.js: an Activity type: the account's latest 100 commits, by day and then by repo.
// The parts of a type are listed in SPEC.md §7.

const Commits = {

  name: 'commits',
  label: 'Commits',
  note: 'Not shown: commits outside a repo\'s default branch, and commits made with an email address GitHub can\'t match to an account.',

  // A person's commits are found by author, in anyone's repos. An organization's are found
  // by its repos, and GitHub insists on a date with that, so it is the last 30 days.
  query: ( owner, accountType ) => {
    if ( accountType !== 'Organization' ) { return `author:${ owner }`; }
    return `org:${ owner }+committer-date:>${ new Date( Saved.now() - 30 * 24 * 60 * Saved.minute ).toISOString().slice( 0, 10 ) }`;
  },

  load: async ( { owner, accountType } ) => {
    const kind = await accountType();
    const found = await AccountApi.get( `/search/commits?q=${ Commits.query( owner, kind ) }&sort=committer-date&order=desc&per_page=100`, owner );
    const items = found.items.map( ( { sha, commit, author, repository } ) => {
      const by = author ? author.login : commit.author.name;
      return { sha, repo: repository.full_name, private: repository.private, date: commit.committer.date,
        message: commit.message.split( '\n' )[ 0 ].slice( 0, 200 ), by: by.toLowerCase() === owner.toLowerCase() ? '' : by };
    } );
    // Older commits are for later, so these are all there is to load.
    return { items, total: items.length, none: kind === 'Organization' ? 'No public commits in the last 30 days.' : 'No public commits found.' };
  },

  text: ( commit ) => `${ commit.repo } ${ commit.message } ${ commit.by }`,

  // [ a, b, … ] → Map( key → [ items ] ), keeping the order they come in.
  groupBy: ( items, keyOf ) => {
    const groups = new Map();
    items.forEach( ( item ) => groups.set( keyOf( item ), [ ...( groups.get( keyOf( item ) ) || [] ), item ] ) );
    return groups;
  },

  dayLabel: ( date ) => {
    const days = List.daysAgo( date );
    const thisYear = new Date( date ).getFullYear() === new Date( Saved.now() ).getFullYear();
    const full = new Date( date ).toLocaleDateString( [], { weekday: 'long', month: 'long', day: 'numeric', ...( thisYear ? {} : { year: 'numeric' } ) } );
    return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : full;
  },

  draw: ( commits ) => Commits.byDay( commits, ( repo, ofRepo ) => Commits.foldRepeats( ofRepo ).map( ( group ) => Commits.lineHtml( repo, group ) ).join( '' ) ),

  // Anything with a date and a repo, by day and then by repo. linesHtml( repo, items ): the <li>s for one repo.
  byDay: ( items, linesHtml ) => [ ...Commits.groupBy( items, ( item ) => Commits.dayLabel( item.date ) ) ].map( ( [ day, ofDay ] ) => `
    <h3>${ Shell.escape( day ) }</h3>
    ${ [ ...Commits.groupBy( ofDay, ( item ) => item.repo ) ].map( ( [ repo, ofRepo ] ) => Commits.repoHtml( repo, ofRepo[ 0 ].private, linesHtml( repo, ofRepo ) ) ).join( '' ) }` ).join( '' ),

  // Commits in a row with the same message and person → one group: [ [ newest, …, oldest ], … ].
  foldRepeats: ( commits ) => commits.reduce( ( groups, commit ) => {
    const last = groups[ groups.length - 1 ];
    if ( last && last[ 0 ].message === commit.message && last[ 0 ].by === commit.by ) { last.push( commit ); } else { groups.push( [ commit ] ); }
    return groups;
  }, [] ),

  // One line for a group: the message links to its newest commit. '× 10 · 6:45 PM – 7:22 PM'
  lineHtml: ( fullName, group ) => {
    const esc = Shell.escape;
    const time = ( { date } ) => new Date( date ).toLocaleTimeString( [], { hour: 'numeric', minute: '2-digit' } );
    const newest = group[ 0 ];
    const times = [ ...new Set( [ time( group[ group.length - 1 ] ), time( newest ) ] ) ].join( ' – ' );
    const facts = [ group.length > 1 ? `× ${ group.length }` : '', esc( newest.by ), times ].filter( Boolean ).join( ' · ' );
    return `<li><a href="https://github.com/${ esc( Router.encodePath( fullName ) ) }/commit/${ esc( newest.sha ) }">${ esc( newest.message.trim() || '(no message)' ) }</a>
      <span class="facts">${ facts }</span></li>`;
  },

  // HEAD is the default branch, whatever its name: naming it saves a request when the repo opens.
  repoHtml: ( fullName, isPrivate, lines ) => {
    const esc = Shell.escape;
    const [ owner, repo ] = fullName.split( '/' );
    return `<div class="item">
      <a class="item-name" href="${ esc( Shell.pageUrl( owner, repo, 'HEAD' ) ) }">${ esc( fullName ) }</a>
      ${ isPrivate ? '<span class="mark">🔒 private</span>' : '' }
      <ul class="commits">${ lines }</ul>
    </div>`;
  },

};
