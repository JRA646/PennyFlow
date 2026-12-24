import { Link } from 'react-router-dom'
export function PlaceholderPage({title}:{title:string}) {
 return <div className="page-content"><div className="page-heading"><div><p className="eyebrow">PENNYFLOW WORKSPACE</p><h1>{title}</h1><p className="page-description">This module is ready for the next implementation milestone.</p></div></div><section className="panel empty-module"><div className="empty-icon">✦</div><h2>{title} is coming next</h2><p>The navigation and application shell are connected. This module will use the existing PF_ database tables.</p><Link className="button button-secondary" to="/">Back to dashboard</Link></section></div>
}
