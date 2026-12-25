// issues.js: an Activity type: issues and pull requests, by the day of their last change and then by repo.
// The parts of a type are listed in SPEC.md §7.

const Issues = {

  name: 'issues',
  label: 'Issues + PRs',   // short, so the filter and the count fit on its line
  note: 'A person\'s are the ones they opened, in anyone\'s repos. An organization\'s are all those in its repos. GitHub gives the latest 1,000 at most.',

  // A search, so it doesn't count against the 60 an hour. Without advanced_search, GitHub finds nothing for
  // 'issues or pull requests' when there is a token.
  load: async ( { owner, accountType }, page = 1 ) => {
    const whose = await accountType() === 'Organization' ? 'org' : 'author';
    const found = await AccountApi.get( `/search/issues?q=${ whose }:${ owner }+(is:issue+OR+is:pull-request)&advanced_search=true&sort=updated&order=desc&per_page=100&page=${ page }`, owner );
    const items = found.items.map( ( issue ) => ( {
      repo: issue.repository_url.split( '/' ).slice( -2 ).join( '/' ), number: issue.number, url: issue.html_url,
      title: issue.title.slice( 0, 200 ), date: issue.updated_at, comments: issue.comments,
      kind: issue.pull_request ? 'Pull request' : 'Issue',
      state: issue.pull_request?.merged_at ? 'Merged' : issue.state === 'closed' ? 'Closed' : issue.draft ? 'Draft' : 'Open',
      by: Settings.same( issue.user?.login || '', owner ) ? '' : issue.user?.login || '',
    } ) );
    return { items, total: Math.min( found.total_count, 1000 ), none: 'No public issues or pull requests.' };   // a search stops at 1,000
  },

  narrows: [
    { label: 'Kind', of: ( issue ) => [ issue.kind ] },
    { label: 'State', of: ( issue ) => [ issue.state ] },
  ],

  text: ( issue ) => `${ issue.repo } #${ issue.number } ${ issue.title } ${ issue.kind } ${ issue.state } ${ issue.by }`,

  draw: ( issues ) => Commits.byDay( issues, ( repo, ofRepo ) => ofRepo.map( Issues.lineHtml ).join( '' ) ),

  // 'Fix the roof  Merged pull request #12 · someone · 3 comments'
  lineHtml: ( issue ) => {
    const esc = Shell.escape;
    const facts = [ `${ issue.state } ${ issue.kind.toLowerCase() } #${ issue.number }`, esc( issue.by ),
      issue.comments ? `${ issue.comments } comment${ issue.comments === 1 ? '' : 's' }` : '' ].filter( Boolean ).join( ' · ' );
    return `<li><a href="${ esc( issue.url ) }">${ esc( issue.title ) }</a> <span class="facts">${ facts }</span></li>`;
  },

};
